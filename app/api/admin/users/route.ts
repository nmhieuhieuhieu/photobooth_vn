import { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { requireAdmin } from '@/lib/auth/server-auth';
import { queryUsersSchema, createUserSchema } from '@/lib/validations/user.schema';
import { errorResponse, successResponse, logAudit, getRequestMeta, handleApiError } from '@/lib/api-utils';

const prisma = new PrismaClient();

export async function GET(req: Request) {
  try {
    const auth = await requireAdmin();
    if (!auth.authorized || !auth.user) return errorResponse("UNAUTHORIZED", auth.message || "Unauthorized", auth.status);

    const { searchParams } = new URL(req.url);
    const query = Object.fromEntries(searchParams);
    const parsed = queryUsersSchema.safeParse(query);

    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", "Tham số truy vấn không hợp lệ", 400);
    }

    const { page, pageSize, search, role, status, sortBy, sortOrder } = parsed.data;

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { email: { contains: search } }
      ];
    }
    if (role) where.role = role;
    if (status) where.status = status;

    const [
      filteredTotal,
      users,
      globalTotal,
      activeTotal,
      disabledTotal,
      adminTotal
    ] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { [sortBy]: sortOrder },
        skip: (page - 1) * pageSize,
        take: pageSize,
        select: {
          id: true, name: true, email: true, role: true, status: true,
          lastLoginAt: true, createdAt: true, updatedAt: true,
          mustChangePassword: true, passwordChangedAt: true
        }
      }),
      prisma.user.count(),
      prisma.user.count({ where: { status: 'ACTIVE' } }),
      prisma.user.count({ where: { status: 'DISABLED' } }),
      prisma.user.count({ where: { role: 'ADMIN' } })
    ]);

    return successResponse({
      data: users,
      meta: { total: filteredTotal, page, pageSize, totalPages: Math.ceil(filteredTotal / pageSize) },
      stats: {
        total: globalTotal,
        active: activeTotal,
        disabled: disabledTotal,
        admins: adminTotal
      }
    });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin();
    if (!auth.authorized || !auth.user) return errorResponse("UNAUTHORIZED", auth.message || "Unauthorized", auth.status);

    const body = await req.json();
    const parsed = createUserSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 400);
    }

    const { name, email, password, role, status } = parsed.data;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return errorResponse("EMAIL_ALREADY_EXISTS", "Email này đã được sử dụng.", 400);
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const { ipAddress, userAgent } = getRequestMeta(req);

    const newUser = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: { name, email, passwordHash: hashedPassword, role, status }
      });

      await logAudit(tx as unknown as Prisma.TransactionClient, {
        action: "USER_CREATED",
        targetId: user.id,
        targetEmail: user.email,
        actorId: auth.user!.id,
        actorEmail: auth.user!.email,
        ipAddress,
        userAgent,
        details: { role, status }
      });

      return user;
    });

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, ...safeUser } = newUser;
    return successResponse(safeUser, 201);
  } catch (error) {
    return handleApiError(error);
  }
}

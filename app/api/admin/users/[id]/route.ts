import { PrismaClient, Prisma } from '@prisma/client';
import { requireAdmin } from '@/lib/auth/server-auth';
import { updateUserSchema } from '@/lib/validations/user.schema';
import { errorResponse, successResponse, logAudit, getRequestMeta, checkLastAdminRule, handleApiError } from '@/lib/api-utils';

const prisma = new PrismaClient();

export async function GET(req: Request, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAdmin();
    if (!auth.authorized || !auth.user) return errorResponse("UNAUTHORIZED", auth.message || "Unauthorized", auth.status);

    const user = await prisma.user.findUnique({
      where: { id: params.id },
      select: {
        id: true, name: true, email: true, role: true, status: true,
        lastLoginAt: true, createdAt: true, updatedAt: true,
        mustChangePassword: true, passwordChangedAt: true
      }
    });

    if (!user) {
      return errorResponse("USER_NOT_FOUND", "Người dùng không tồn tại", 404);
    }

    return successResponse(user);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAdmin();
    if (!auth.authorized || !auth.user) return errorResponse("UNAUTHORIZED", auth.message || "Unauthorized", auth.status);

    const body = await req.json();
    const parsed = updateUserSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 400);
    }

    const { name, role, status } = parsed.data;

    const targetUser = await prisma.user.findUnique({ where: { id: params.id } });
    if (!targetUser) {
      return errorResponse("USER_NOT_FOUND", "Người dùng không tồn tại", 404);
    }

    if (auth.user.id === targetUser.id && (status === 'DISABLED' || (role && role !== 'ADMIN'))) {
      return errorResponse("SELF_ACTION_FORBIDDEN", "Không thể tự khóa hoặc hạ quyền chính mình", 403);
    }

    const { ipAddress, userAgent } = getRequestMeta(req);

    const updatedUser = await prisma.$transaction(async (tx) => {
      // Logic for last admin
      if (targetUser.role === 'ADMIN' && targetUser.status === 'ACTIVE' && (status === 'DISABLED' || (role && role !== 'ADMIN'))) {
        const activeAdmins = await tx.user.count({ where: { role: 'ADMIN', status: 'ACTIVE' } });
        checkLastAdminRule(activeAdmins, 1);
      }

      const user = await tx.user.update({
        where: { id: params.id },
        data: { name, role, status },
        select: {
          id: true, name: true, email: true, role: true, status: true,
          lastLoginAt: true, createdAt: true, updatedAt: true,
          mustChangePassword: true, passwordChangedAt: true
        }
      });

      const action = status && status !== targetUser.status 
        ? (status === 'ACTIVE' ? 'USER_ENABLED' : 'USER_DISABLED')
        : role && role !== targetUser.role 
        ? 'ROLE_CHANGED' 
        : 'USER_UPDATED';

      await logAudit(tx as unknown as Prisma.TransactionClient, {
        action,
        targetId: user.id,
        targetEmail: user.email,
        actorId: auth.user!.id,
        actorEmail: auth.user!.email,
        ipAddress,
        userAgent,
        details: { from: targetUser, to: parsed.data }
      });

      return user;
    });

    return successResponse(updatedUser);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(req: Request, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAdmin();
    if (!auth.authorized || !auth.user) return errorResponse("UNAUTHORIZED", auth.message || "Unauthorized", auth.status);

    const targetUser = await prisma.user.findUnique({ where: { id: params.id } });
    if (!targetUser) {
      return errorResponse("USER_NOT_FOUND", "Người dùng không tồn tại", 404);
    }

    if (auth.user.id === targetUser.id) {
      return errorResponse("SELF_ACTION_FORBIDDEN", "Không thể tự xóa chính mình", 403);
    }

    const { ipAddress, userAgent } = getRequestMeta(req);

    await prisma.$transaction(async (tx) => {
      if (targetUser.role === 'ADMIN' && targetUser.status === 'ACTIVE') {
        const activeAdmins = await tx.user.count({ where: { role: 'ADMIN', status: 'ACTIVE' } });
        checkLastAdminRule(activeAdmins, 1);
      }

      await tx.user.delete({ where: { id: params.id } });

      await logAudit(tx as unknown as Prisma.TransactionClient, {
        action: 'USER_DELETED',
        targetId: targetUser.id,
        targetEmail: targetUser.email,
        actorId: auth.user!.id,
        actorEmail: auth.user!.email,
        ipAddress,
        userAgent,
        details: { deletedUser: targetUser.email }
      });
    });

    return successResponse({ message: 'Đã xóa người dùng' });
  } catch (error) {
    return handleApiError(error);
  }
}

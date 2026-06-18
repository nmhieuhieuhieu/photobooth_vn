import { PrismaClient, Prisma } from '@prisma/client';
import { requireAdmin } from '@/lib/auth/server-auth';
import { bulkActionSchema } from '@/lib/validations/user.schema';
import { errorResponse, successResponse, logAudit, getRequestMeta, checkLastAdminRule, handleApiError } from '@/lib/api-utils';

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const auth = await requireAdmin();
    if (!auth.authorized || !auth.user) return errorResponse("UNAUTHORIZED", auth.message || "Unauthorized", auth.status);

    const body = await req.json();
    const parsed = bulkActionSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 400);
    }

    const { action, userIds, role } = parsed.data;

    // Deduplicate
    const uniqueIds = Array.from(new Set(userIds));

    if (uniqueIds.includes(auth.user.id)) {
      return errorResponse("SELF_ACTION_FORBIDDEN", "Không thể thực hiện hành động hàng loạt lên tài khoản của chính bạn.", 403);
    }

    const targets = await prisma.user.findMany({
      where: { id: { in: uniqueIds } },
    });

    if (targets.length !== uniqueIds.length) {
      return errorResponse("VALIDATION_ERROR", "Một số tài khoản không tồn tại.", 400);
    }

    const { ipAddress, userAgent } = getRequestMeta(req);

    await prisma.$transaction(async (tx) => {
      // Calculate how many active admins are affected
      let affectedActiveAdmins = 0;
      const activeAdminsInTargets = targets.filter(u => u.role === 'ADMIN' && u.status === 'ACTIVE');

      if (action === 'DISABLE' || action === 'DELETE' || (action === 'CHANGE_ROLE' && role !== 'ADMIN')) {
        affectedActiveAdmins = activeAdminsInTargets.length;
      }

      if (affectedActiveAdmins > 0) {
        const totalActiveAdmins = await tx.user.count({ where: { role: 'ADMIN', status: 'ACTIVE' } });
        checkLastAdminRule(totalActiveAdmins, affectedActiveAdmins);
      }

      // Execute action
      if (action === 'DELETE') {
        await tx.user.deleteMany({ where: { id: { in: uniqueIds } } });
      } else if (action === 'ACTIVATE') {
        await tx.user.updateMany({ where: { id: { in: uniqueIds } }, data: { status: 'ACTIVE' } });
      } else if (action === 'DISABLE') {
        await tx.user.updateMany({ where: { id: { in: uniqueIds } }, data: { status: 'DISABLED' } });
      } else if (action === 'CHANGE_ROLE' && role) {
        await tx.user.updateMany({ where: { id: { in: uniqueIds } }, data: { role } });
      }

      // Log audit
      await logAudit(tx as unknown as Prisma.TransactionClient, {
        action: 'BULK_ACTION',
        actorId: auth.user!.id,
        actorEmail: auth.user!.email,
        ipAddress,
        userAgent,
        details: { type: action, targetIds: uniqueIds, role }
      });
    });

    return successResponse({ message: `Thực hiện thành công trên ${uniqueIds.length} tài khoản` });
  } catch (error) {
    return handleApiError(error);
  }
}

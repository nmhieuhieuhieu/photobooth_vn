import { PrismaClient, Prisma } from '@prisma/client';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { requireAdmin } from '@/lib/auth/server-auth';
import { resetPasswordSchema } from '@/lib/validations/user.schema';
import { rateLimiter } from '@/lib/services/rate-limit';
import { errorResponse, successResponse, logAudit, getRequestMeta, handleApiError } from '@/lib/api-utils';

const prisma = new PrismaClient();

function generateSecurePassword(length = 16) {
  const upper = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const lower = "abcdefghijklmnopqrstuvwxyz";
  const num = "0123456789";
  const special = "!@#$%^&*()_+~`|}{[]:;?><,./-=";
  const all = upper + lower + num + special;
  
  let password = "";
  password += upper[crypto.randomInt(upper.length)];
  password += lower[crypto.randomInt(lower.length)];
  password += num[crypto.randomInt(num.length)];
  password += special[crypto.randomInt(special.length)];
  
  for (let i = 4; i < length; i++) {
    password += all[crypto.randomInt(all.length)];
  }
  
  // Shuffle password
  return password.split('').sort(() => 0.5 - Math.random()).join('');
}

export async function POST(req: Request, { params }: { params: { id: string } }) {
  try {
    const auth = await requireAdmin();
    if (!auth.authorized || !auth.user) return errorResponse("UNAUTHORIZED", auth.message || "Unauthorized", auth.status);

    const body = await req.json();
    const parsed = resetPasswordSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", parsed.error.issues[0].message, 400);
    }

    const { ipAddress, userAgent } = getRequestMeta(req);

    // Rate Limit: IP + actorId + targetUserId
    const limitKey = `reset_pwd:${ipAddress}:${auth.user.id}:${params.id}`;
    const isLimited = await rateLimiter.check(limitKey, 3, 15 * 60 * 1000); // Max 3 times per 15 min
    if (isLimited) {
      return errorResponse("RATE_LIMITED", "Bạn đã thử reset mật khẩu cho người dùng này quá nhiều lần. Vui lòng thử lại sau.", 429);
    }

    const targetUser = await prisma.user.findUnique({ where: { id: params.id } });
    if (!targetUser) {
      return errorResponse("USER_NOT_FOUND", "Người dùng không tồn tại", 404);
    }

    let rawPassword = "";
    if (parsed.data.mode === 'GENERATE_TEMPORARY_PASSWORD') {
      rawPassword = generateSecurePassword();
    }

    const passwordHash = await bcrypt.hash(rawPassword, 12);

    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: targetUser.id },
        data: { 
          passwordHash,
          mustChangePassword: true,
          passwordChangedAt: new Date()
        }
      });

      await logAudit(tx as unknown as Prisma.TransactionClient, {
        action: 'PASSWORD_RESET',
        targetId: targetUser.id,
        targetEmail: targetUser.email,
        actorId: auth.user!.id,
        actorEmail: auth.user!.email,
        ipAddress,
        userAgent,
        details: { mode: parsed.data.mode }
      });
    });

    return successResponse({ temporaryPassword: rawPassword }, 200, {
      'Cache-Control': 'no-store'
    });
  } catch (error) {
    return handleApiError(error);
  }
}

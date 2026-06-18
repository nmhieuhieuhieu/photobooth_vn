/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/dist/server/web/spec-extension/response";
import { PrismaClient } from "@prisma/client";
import { requireAuthenticatedUser } from "@/lib/auth/server-auth";
import bcrypt from "bcryptjs";
import { z } from "zod";

const prisma = new PrismaClient();

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Vui lòng nhập mật khẩu hiện tại"),
  newPassword: z.string()
    .min(12, "Mật khẩu mới phải có ít nhất 12 ký tự")
    .regex(/[A-Z]/, "Mật khẩu phải chứa ít nhất 1 chữ hoa")
    .regex(/[a-z]/, "Mật khẩu phải chứa ít nhất 1 chữ thường")
    .regex(/[0-9]/, "Mật khẩu phải chứa ít nhất 1 số")
    .regex(/[^A-Za-z0-9]/, "Mật khẩu phải chứa ít nhất 1 ký tự đặc biệt"),
});

export async function POST(req: Request) {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.authorized || !authResult.user) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }
    const user = authResult.user;
    const body = await req.json();

    const validatedData = changePasswordSchema.safeParse(body);
    if (!validatedData.success) {
      return NextResponse.json(
        { error: "PASSWORD_TOO_WEAK", details: validatedData.error.issues },
        { status: 400 }
      );
    }

    const { currentPassword, newPassword } = validatedData.data;

    // Read full user to get password hash
    const fullUser = await prisma.user.findUnique({
      where: { id: user.id },
    });

    if (!fullUser) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    const isCurrentPasswordValid = await bcrypt.compare(currentPassword, fullUser.passwordHash);
    if (!isCurrentPasswordValid) {
      return NextResponse.json({ error: "INVALID_CURRENT_PASSWORD" }, { status: 400 });
    }

    const isNewPasswordSame = await bcrypt.compare(newPassword, fullUser.passwordHash);
    if (isNewPasswordSame) {
      return NextResponse.json(
        { error: "Mật khẩu mới không được trùng với mật khẩu hiện tại" },
        { status: 400 }
      );
    }

    const newPasswordHash = await bcrypt.hash(newPassword, 12);

    // Get IP and UserAgent for AuditLog
    const ipAddress = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
    const userAgent = req.headers.get("user-agent") || "unknown";

    // Update password and create AuditLog in a transaction
    await prisma.$transaction([
      prisma.user.update({
        where: { id: user.id },
        data: {
          passwordHash: newPasswordHash,
          passwordChangedAt: new Date(),
          mustChangePassword: false,
        },
      }),
      prisma.auditLog.create({
        data: {
          action: "PASSWORD_CHANGED",
          actorId: user.id,
          actorEmail: user.email,
          targetId: user.id,
          targetEmail: user.email,
          ipAddress,
          userAgent,
        },
      }),
    ]);

    return NextResponse.json({ success: true, message: "Đổi mật khẩu thành công" });
  } catch (error: unknown) {
    if ((error as Error).message === "UNAUTHORIZED") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    if ((error as Error).message === "ACCOUNT_DISABLED") return NextResponse.json({ error: "ACCOUNT_DISABLED" }, { status: 403 });
    return NextResponse.json({ error: 'Dữ liệu không hợp lệ', details: (error as any).issues }, { status: 400 });
  }
}

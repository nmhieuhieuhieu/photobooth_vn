import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";

export function errorResponse(code: string, message: string, status = 400) {
  return NextResponse.json({
    success: false,
    error: {
      code,
      message,
    }
  }, { status });
}

export function successResponse(data: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json({
    success: true,
    data,
  }, { status, headers });
}

/**
 * Log audit events using the active Prisma transaction client or main client.
 */
export async function logAudit(
  tx: Prisma.TransactionClient,
  params: {
    action: string;
    targetId?: string | null;
    targetEmail?: string | null;
    actorId?: string | null;
    actorEmail?: string | null;
    ipAddress?: string | null;
    userAgent?: string | null;
    requestId?: string | null;
    details?: unknown;
  }
) {
  await tx.auditLog.create({
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    data: params as any
  });
}

/**
 * Checks if the number of active admins drops below 1 after applying a change.
 * Should be called inside a Prisma transaction.
 * @param tx Prisma transaction client
 * @param currentActiveAdmins Current total active admins before the change
 * @param affectedActiveAdmins Number of active admins affected (disabled, deleted, demoted)
 */
export function checkLastAdminRule(currentActiveAdmins: number, affectedActiveAdmins: number) {
  const remainingActiveAdmins = currentActiveAdmins - affectedActiveAdmins;
  if (remainingActiveAdmins < 1) {
    throw new Error("LAST_ADMIN_PROTECTED");
  }
}

/**
 * Gets the IP and UserAgent from standard Next.js Request headers.
 */
export function getRequestMeta(req: Request) {
  const ipAddress = req.headers.get("x-forwarded-for")?.split(",")[0] || "unknown";
  const userAgent = req.headers.get("user-agent") || "unknown";
  return { ipAddress, userAgent };
}

/**
 * Common Error Handler
 */
export const handleApiError = (error: unknown) => {
  console.error("API Error:", error);
  if (error instanceof Error) {
    if (error.message === "LAST_ADMIN_PROTECTED") {
      return errorResponse("LAST_ADMIN_PROTECTED", "Không thể vô hiệu hóa/xóa quản trị viên cuối cùng.", 403);
    }
    if (error.message === "SELF_ACTION_FORBIDDEN") {
      return errorResponse("SELF_ACTION_FORBIDDEN", "Không thể thực hiện hành động này lên chính bạn.", 403);
    }
    if (error.message === "EMAIL_ALREADY_EXISTS") {
      return errorResponse("EMAIL_ALREADY_EXISTS", "Email này đã được sử dụng.", 400);
    }
    if (error.message === "USER_NOT_FOUND") {
      return errorResponse("USER_NOT_FOUND", "Không tìm thấy người dùng.", 404);
    }
  }
  return errorResponse("INTERNAL_SERVER_ERROR", "Đã xảy ra lỗi hệ thống.", 500);
}

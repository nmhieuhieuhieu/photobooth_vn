/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/dist/server/web/spec-extension/response";
import { PrismaClient } from "@prisma/client";
import { requireAuthenticatedUser } from "@/lib/auth/server-auth";
import { AvatarStorageService, AVATAR_CONFIG } from "@/lib/services/avatar-storage";
import { fileTypeFromBuffer } from "file-type";

// Must use Node.js runtime for fs operations
export const runtime = "nodejs";

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.authorized || !authResult.user) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }
    const user = authResult.user;

    // Parse formData
    const formData = await req.formData();
    const file = formData.get("avatar") as File | null;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    // Check size limit (5MB)
    if (file.size > AVATAR_CONFIG.maxSizeMB * 1024 * 1024) {
      return NextResponse.json({ error: "FILE_TOO_LARGE" }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Verify magic bytes
    const typeInfo = await fileTypeFromBuffer(buffer);
    if (!typeInfo || !AVATAR_CONFIG.allowedMimeTypes.includes(typeInfo.mime)) {
      return NextResponse.json({ error: "INVALID_AVATAR" }, { status: 400 });
    }

    // Get current user to check for old avatar
    const currentUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { avatarUrl: true }
    });

    // Save new avatar
    const newAvatarUrl = await AvatarStorageService.saveAvatar(buffer);

    // Update database
    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl: newAvatarUrl },
      select: { avatarUrl: true }
    });

    // Delete old avatar if it's within our storage
    if (currentUser?.avatarUrl && currentUser.avatarUrl.startsWith("/uploads/avatars/")) {
      await AvatarStorageService.deleteAvatar(currentUser.avatarUrl);
    }

    return NextResponse.json({ success: true, avatarUrl: updatedUser.avatarUrl });
  } catch (error: unknown) {
    if ((error as Error).message === "UNAUTHORIZED") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    if ((error as Error).message === "ACCOUNT_DISABLED") return NextResponse.json({ error: "ACCOUNT_DISABLED" }, { status: 403 });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.authorized || !authResult.user) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }
    const user = authResult.user;

    // Get current user
    const currentUser = await prisma.user.findUnique({
      where: { id: user.id },
      select: { avatarUrl: true }
    });

    if (!currentUser?.avatarUrl) {
      return NextResponse.json({ error: "No avatar to delete" }, { status: 400 });
    }

    // Only delete local storage avatars, not external default URLs if any
    if (currentUser.avatarUrl.startsWith("/uploads/avatars/")) {
      await AvatarStorageService.deleteAvatar(currentUser.avatarUrl);
    }

    // Update DB
    await prisma.user.update({
      where: { id: user.id },
      data: { avatarUrl: null }
    });

    return NextResponse.json({ success: true });
  } catch (error: unknown) {
    if ((error as Error).message === "UNAUTHORIZED") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    if ((error as Error).message === "ACCOUNT_DISABLED") return NextResponse.json({ error: "ACCOUNT_DISABLED" }, { status: 403 });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

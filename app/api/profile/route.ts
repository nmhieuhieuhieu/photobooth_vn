/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from "next/dist/server/web/spec-extension/response";
import { PrismaClient } from "@prisma/client";
import { requireAuthenticatedUser } from "@/lib/auth/server-auth";
import { z } from "zod";

const prisma = new PrismaClient();

const profileUpdateSchema = z.object({
  name: z.string().min(2, "Tên phải có ít nhất 2 ký tự").max(100, "Tên không được vượt quá 100 ký tự").optional(),
  phone: z.string().max(20).nullable().optional(),
  dateOfBirth: z.string().datetime().nullable().optional()
    .refine((val) => {
      if (!val) return true;
      return new Date(val) <= new Date();
    }, "Ngày sinh không được ở trong tương lai"),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).nullable().optional(),
  address: z.string().max(255).nullable().optional(),
  bio: z.string().max(500).nullable().optional(),
});

export async function GET() {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.authorized || !authResult.user) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }
    const user = authResult.user;
    
    // Fetch fresh user profile, exclude passwordHash
    const profile = await prisma.user.findUnique({
      where: { id: user.id },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        status: true,
        phone: true,
        dateOfBirth: true,
        gender: true,
        address: true,
        bio: true,
        avatarUrl: true,
        createdAt: true,
        lastLoginAt: true,
        passwordChangedAt: true,
      }
    });

    if (!profile) {
      return NextResponse.json({ error: "User not found" }, { status: 404 });
    }

    return NextResponse.json(profile);
  } catch (error: unknown) {
    if ((error as Error).message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    }
    if ((error as Error).message === "ACCOUNT_DISABLED") {
      return NextResponse.json({ error: "ACCOUNT_DISABLED" }, { status: 403 });
    }
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  try {
    const authResult = await requireAuthenticatedUser();
    if (!authResult.authorized || !authResult.user) {
      return NextResponse.json({ error: authResult.message }, { status: authResult.status });
    }
    const user = authResult.user;
    const body = await req.json();

    const validatedData = profileUpdateSchema.safeParse(body);
    if (!validatedData.success) {
      return NextResponse.json({ error: 'Dữ liệu không hợp lệ', details: validatedData.error.issues }, { status: 400 });
    }

    const updateData = validatedData.data;

    // Filter out undefined fields but keep nulls
    const filteredUpdateData = Object.fromEntries(
      Object.entries(updateData).filter(([, v]) => v !== undefined)
    );

    const updatedUser = await prisma.user.update({
      where: { id: user.id },
      data: filteredUpdateData,
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        dateOfBirth: true,
        gender: true,
        address: true,
        bio: true,
        avatarUrl: true,
      }
    });

    return NextResponse.json(updatedUser);
  } catch (error: unknown) {
    if ((error as Error).message === "UNAUTHORIZED") return NextResponse.json({ error: "UNAUTHORIZED" }, { status: 401 });
    if ((error as Error).message === "ACCOUNT_DISABLED") return NextResponse.json({ error: "ACCOUNT_DISABLED" }, { status: 403 });
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}

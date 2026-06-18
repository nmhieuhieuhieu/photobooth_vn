import { NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

export async function POST(req: Request) {
  try {
    const { email, password, name } = await req.json();

    if (!email || !password || !name) {
      return NextResponse.json({ message: 'Vui lòng điền đầy đủ thông tin' }, { status: 400 });
    }

    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return NextResponse.json({ message: 'Email này đã được sử dụng' }, { status: 400 });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    // Hardcode CUSTOMER role and ACTIVE status, ignoring any client inputs
    const user = await prisma.user.create({
      data: {
        email,
        name,
        passwordHash,
        role: 'CUSTOMER',
        status: 'ACTIVE',
      },
    });

    return NextResponse.json(
      { message: 'Đăng ký thành công', user: { id: user.id, email: user.email, name: user.name } },
      { status: 201 }
    );
  } catch (error) {
    console.error('Registration error:', error);
    return NextResponse.json({ message: 'Đã xảy ra lỗi khi đăng ký' }, { status: 500 });
  }
}

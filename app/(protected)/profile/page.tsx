import { requireAuthenticatedUser } from "@/lib/auth/server-auth";
import { PrismaClient } from "@prisma/client";
import ProfileClient from "./profile-client";

const prisma = new PrismaClient();

export const metadata = {
  title: "Hồ sơ cá nhân",
};

export default async function ProfilePage() {
  const authResult = await requireAuthenticatedUser();
  if (!authResult.authorized || !authResult.user) return <div className="p-8 text-center text-red-500">Không tìm thấy dữ liệu hồ sơ.</div>;
  const user = authResult.user;
  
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

  if (!profile) return <div className="p-8 text-center text-red-500">Không tìm thấy dữ liệu hồ sơ.</div>;

  return <ProfileClient initialProfile={profile} />;
}

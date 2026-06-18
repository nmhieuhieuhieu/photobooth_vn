import { getServerSession } from "next-auth/next";
import { authOptions } from "./auth-options";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

export async function requireAdmin() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return { authorized: false, status: 401, message: "Unauthorized" };
  }

  // Fetch fresh from DB to check current role and status
  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user) {
    return { authorized: false, status: 401, message: "User not found" };
  }

  if (user.status !== "ACTIVE") {
    return { authorized: false, status: 403, message: "Account is disabled" };
  }

  if (user.role !== "ADMIN") {
    return { authorized: false, status: 403, message: "Forbidden: Admin access required" };
  }

  return { authorized: true, user };
}

export async function requireAuthenticatedUser() {
  const session = await getServerSession(authOptions);

  if (!session?.user?.email) {
    return { authorized: false, status: 401, message: "Unauthorized", user: null };
  }

  const user = await prisma.user.findUnique({
    where: { email: session.user.email },
  });

  if (!user) {
    return { authorized: false, status: 401, message: "User not found", user: null };
  }

  if (user.status !== "ACTIVE") {
    return { authorized: false, status: 403, message: "Account is disabled", user };
  }

  return { authorized: true, user };
}

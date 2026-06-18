import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth/auth-options";
import { redirect } from "next/navigation";
import { UsersPageClient } from "@/components/admin/users/users-page-client";
import { User } from "@/components/admin/users/columns";
import { prisma } from "@/lib/prisma";
import { Prisma, Role, Status } from "@prisma/client";

export const runtime = "nodejs";

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: { [key: string]: string | undefined };
}) {
  const session = await getServerSession(authOptions);

  if (!session?.user || session.user.role !== "ADMIN") {
    redirect("/login");
  }

  const page = parseInt(searchParams.page || "1");
  const pageSize = parseInt(searchParams.pageSize || "20");
  const search = searchParams.search || "";
  const role = searchParams.role as Role | "ALL" | undefined;
  const status = searchParams.status as Status | "ALL" | undefined;

  const where: Prisma.UserWhereInput = {};
  if (search) {
    where.OR = [
      { email: { contains: search } },
      { name: { contains: search } }
    ];
  }
  if (role && role !== "ALL") where.role = role;
  if (status && status !== "ALL") where.status = status;

  const [
    filteredTotal,
    users,
    globalTotal,
    activeTotal,
    disabledTotal,
    adminTotal
  ] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      select: {
        id: true, name: true, email: true, role: true, status: true,
        lastLoginAt: true, createdAt: true, updatedAt: true,
        mustChangePassword: true, passwordChangedAt: true
      }
    }),
    prisma.user.count(),
    prisma.user.count({ where: { status: 'ACTIVE' } }),
    prisma.user.count({ where: { status: 'DISABLED' } }),
    prisma.user.count({ where: { role: 'ADMIN' } })
  ]);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const initialData = users.map((u: any) => ({
    ...u,
    lastLoginAt: u.lastLoginAt ? u.lastLoginAt.toISOString() : null,
    createdAt: u.createdAt.toISOString(),
    updatedAt: u.updatedAt.toISOString(),
    passwordChangedAt: u.passwordChangedAt ? u.passwordChangedAt.toISOString() : null,
  })) as unknown as User[];

  return (
    <UsersPageClient 
      initialData={initialData}
      initialMeta={{ total: filteredTotal, page, pageSize, totalPages: Math.ceil(filteredTotal / pageSize) }}
      initialStats={{ total: globalTotal, active: activeTotal, disabled: disabledTotal, admins: adminTotal }}
    />
  );
}

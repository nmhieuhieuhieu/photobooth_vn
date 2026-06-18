import { requireAuthenticatedUser } from "@/lib/auth/server-auth";
import { redirect } from "next/navigation";

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await requireAuthenticatedUser();
  
  if (!auth.authorized) {
    if (auth.status === 403) {
      redirect("/login?error=AccountDisabled");
    }
    redirect("/login");
  }

  return <>{children}</>;
}

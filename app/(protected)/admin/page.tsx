import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth/auth-options";

export default async function AdminPage() {
  const session = await getServerSession(authOptions);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>
      <pre className="mt-4 p-4 bg-gray-100 rounded">
        {JSON.stringify(session, null, 2)}
      </pre>
    </div>
  );
}

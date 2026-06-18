import { Users, UserCheck, UserX, ShieldAlert } from "lucide-react";
import { cn } from "@/lib/utils";

interface UserStatsProps {
  stats: {
    total: number;
    active: number;
    disabled: number;
    admins: number;
  };
}

export function UserStats({ stats }: UserStatsProps) {
  const items = [
    { name: "Tổng người dùng", value: stats.total, icon: Users, color: "text-blue-600", bg: "bg-blue-50" },
    { name: "Đang hoạt động", value: stats.active, icon: UserCheck, color: "text-green-600", bg: "bg-green-50" },
    { name: "Vô hiệu hóa", value: stats.disabled, icon: UserX, color: "text-rose-600", bg: "bg-rose-50" },
    { name: "Quản trị viên", value: stats.admins, icon: ShieldAlert, color: "text-purple-600", bg: "bg-purple-50" },
  ];

  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4 mb-6">
      {items.map((item) => (
        <div key={item.name} className="relative overflow-hidden rounded-xl bg-white p-6 shadow-sm border border-gray-100 transition-all hover:shadow-md">
          <div className="flex items-center">
            <div className={cn("p-3 rounded-lg", item.bg)}>
              <item.icon className={cn("h-6 w-6", item.color)} aria-hidden="true" />
            </div>
            <div className="ml-5 w-0 flex-1">
              <dl>
                <dt className="truncate text-sm font-medium text-gray-500">{item.name}</dt>
                <dd>
                  <div className="text-2xl font-bold text-gray-900">{item.value.toLocaleString()}</div>
                </dd>
              </dl>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

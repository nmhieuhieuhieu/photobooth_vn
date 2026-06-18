"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Users, ShieldCheck, MonitorSmartphone, Image as ImageIcon, Film, ShoppingCart, BarChart3, Settings, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { signOut } from "next-auth/react";

const navigation = [
  { name: "Tổng quan", href: "/admin", icon: LayoutDashboard },
  { name: "Người dùng", href: "/admin/users", icon: Users },
  { name: "Vai trò & phân quyền", href: "/admin/roles", icon: ShieldCheck },
  { name: "Thiết bị", href: "/admin/devices", icon: MonitorSmartphone },
  { name: "Mẫu chụp ảnh", href: "/admin/templates", icon: ImageIcon },
  { name: "Dải ảnh", href: "/admin/strips", icon: Film },
  { name: "Đơn hàng", href: "/admin/orders", icon: ShoppingCart },
  { name: "Báo cáo", href: "/admin/reports", icon: BarChart3 },
  { name: "Cài đặt", href: "/admin/settings", icon: Settings },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <div className="hidden md:flex md:flex-shrink-0 z-10">
      <div className="flex flex-col w-64 border-r border-gray-200 bg-white shadow-sm">
        <div className="flex items-center justify-center h-16 border-b border-gray-100 px-4">
          <span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-600 to-pink-500">
            Photobooth
          </span>
        </div>
        <div className="flex flex-col flex-1 overflow-y-auto">
          <nav className="flex-1 px-3 py-4 space-y-1">
            {navigation.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/admin" && pathname.startsWith(`${item.href}`));
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={cn(
                    "group flex items-center px-3 py-2.5 text-sm font-medium rounded-lg transition-all duration-200",
                    isActive
                      ? "bg-gradient-to-r from-purple-50 to-pink-50 text-purple-700 shadow-sm"
                      : "text-gray-600 hover:bg-gray-50 hover:text-gray-900"
                  )}
                >
                  <item.icon
                    className={cn(
                      "mr-3 flex-shrink-0 h-5 w-5 transition-colors",
                      isActive ? "text-purple-600" : "text-gray-400 group-hover:text-gray-600"
                    )}
                    aria-hidden="true"
                  />
                  {item.name}
                </Link>
              );
            })}
          </nav>
          
          <div className="p-4 border-t border-gray-100">
            <button
              onClick={() => signOut({ callbackUrl: '/login' })}
              className="group flex w-full items-center px-3 py-2.5 text-sm font-medium text-gray-600 rounded-lg hover:bg-red-50 hover:text-red-600 transition-colors"
            >
              <LogOut className="mr-3 flex-shrink-0 h-5 w-5 text-gray-400 group-hover:text-red-500 transition-colors" />
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

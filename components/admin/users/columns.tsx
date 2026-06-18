"use client";

import { ColumnDef } from "@tanstack/react-table";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MoreHorizontal } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { format } from "date-fns";
import { vi } from "date-fns/locale";

// Type based on API response
export type User = {
  id: string;
  name: string | null;
  email: string;
  role: "ADMIN" | "STAFF" | "CUSTOMER";
  status: "ACTIVE" | "DISABLED";
  lastLoginAt: string | null;
  createdAt: string;
  mustChangePassword?: boolean;
};

interface ColumnsProps {
  onEdit: (user: User) => void;
  onGenerateTempPassword: (user: User) => void;
  onDelete: (user: User) => void;
}

export const getColumns = ({ onEdit, onGenerateTempPassword, onDelete }: ColumnsProps): ColumnDef<User>[] => [
  {
    id: "select",
    header: ({ table }) => (
      <Checkbox
        checked={table.getIsAllPageRowsSelected() || (table.getIsSomePageRowsSelected() && "indeterminate")}
        onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        aria-label="Chọn tất cả"
      />
    ),
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Chọn hàng"
      />
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: "name",
    header: "Người dùng",
    cell: ({ row }) => {
      const name = row.getValue("name") as string | null;
      const email = row.original.email;
      const firstChar = name ? name.charAt(0).toUpperCase() : email.charAt(0).toUpperCase();

      return (
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-semibold flex-shrink-0">
            {firstChar}
          </div>
          <div className="flex flex-col">
            <span className="font-medium text-gray-900">{name || "Chưa cập nhật"}</span>
            <span className="text-sm text-gray-500">{email}</span>
          </div>
        </div>
      );
    },
  },
  {
    accessorKey: "role",
    header: "Vai trò",
    cell: ({ row }) => {
      const role = row.getValue("role") as string;
      if (role === "ADMIN") return <Badge className="bg-purple-100 text-purple-800 hover:bg-purple-100 border-0 shadow-none font-medium">Quản trị viên</Badge>;
      if (role === "STAFF") return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100 border-0 shadow-none font-medium">Nhân viên</Badge>;
      return <Badge className="bg-gray-100 text-gray-800 hover:bg-gray-100 border-0 shadow-none font-medium">Khách hàng</Badge>;
    },
  },
  {
    accessorKey: "status",
    header: "Trạng thái",
    cell: ({ row }) => {
      const status = row.getValue("status") as string;
      if (status === "ACTIVE") return <Badge className="bg-green-100 text-green-800 hover:bg-green-100 border-0 shadow-none font-medium">Đang hoạt động</Badge>;
      return <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-100 border-0 shadow-none font-medium">Vô hiệu hóa</Badge>;
    },
  },
  {
    accessorKey: "lastLoginAt",
    header: "Đăng nhập cuối",
    cell: ({ row }) => {
      const dateStr = row.getValue("lastLoginAt") as string | null;
      if (!dateStr) return <span className="text-gray-400">Chưa từng đăng nhập</span>;
      return <span className="text-gray-600">{format(new Date(dateStr), "dd/MM/yyyy HH:mm", { locale: vi })}</span>;
    },
  },
  {
    accessorKey: "createdAt",
    header: "Ngày tạo",
    cell: ({ row }) => {
      const dateStr = row.getValue("createdAt") as string;
      return <span className="text-gray-600">{format(new Date(dateStr), "dd/MM/yyyy", { locale: vi })}</span>;
    },
  },
  {
    id: "actions",
    cell: ({ row }) => {
      const user = row.original;

      return (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0">
              <span className="sr-only">Mở menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel>Thao tác</DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onEdit(user)}>Chỉnh sửa thông tin</DropdownMenuItem>
            <DropdownMenuItem onClick={() => onGenerateTempPassword(user)}>Sinh mật khẩu tạm thời</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => onDelete(user)} className="text-rose-600 focus:text-rose-700">
              Xóa tài khoản
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      );
    },
  },
];

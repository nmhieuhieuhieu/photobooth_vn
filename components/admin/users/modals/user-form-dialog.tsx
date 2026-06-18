"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { User } from "../columns";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import { useEffect } from "react";

const formSchema = z.object({
  name: z.string().min(1, "Vui lòng nhập tên").max(255),
  email: z.string().email("Email không hợp lệ").max(255),
  role: z.enum(["ADMIN", "STAFF", "CUSTOMER"]),
  status: z.enum(["ACTIVE", "DISABLED"]),
});

export type UserFormValues = z.infer<typeof formSchema>;

interface UserFormDialogProps {
  user: User | null;
  isOpen: boolean;
  isSaving: boolean;
  onClose: () => void;
  onSave: (data: UserFormValues) => void;
}

export function UserFormDialog({ user, isOpen, isSaving, onClose, onSave }: UserFormDialogProps) {
  const isEditing = !!user;

  const { register, handleSubmit, setValue, formState: { errors }, reset } = useForm<UserFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      name: "",
      email: "",
      role: "CUSTOMER",
      status: "ACTIVE",
    }
  });

  useEffect(() => {
    if (user && isOpen) {
      setValue("name", user.name || "");
      setValue("email", user.email);
      setValue("role", user.role);
      setValue("status", user.status);
    } else if (!user && isOpen) {
      reset({ name: "", email: "", role: "CUSTOMER", status: "ACTIVE" });
    }
  }, [user, isOpen, setValue, reset]);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isSaving && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{isEditing ? "Chỉnh sửa người dùng" : "Thêm người dùng mới"}</DialogTitle>
          <DialogDescription>
            {isEditing ? "Cập nhật thông tin chi tiết của người dùng." : "Tạo một tài khoản người dùng mới."}
          </DialogDescription>
        </DialogHeader>

        <form id="user-form" onSubmit={handleSubmit(onSave)} className="space-y-4 py-4">
          <div className="space-y-2">
            <Label htmlFor="name">Họ và tên</Label>
            <Input id="name" placeholder="Nguyễn Văn A" {...register("name")} disabled={isSaving} />
            {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" placeholder="example@gmail.com" {...register("email")} disabled={isSaving || isEditing} className={isEditing ? "bg-gray-100" : ""} />
            {errors.email && <p className="text-sm text-red-500">{errors.email.message}</p>}
          </div>

          <div className="space-y-2">
            <Label>Vai trò</Label>
            <Select 
              disabled={isSaving} 
              defaultValue={user?.role || "CUSTOMER"} 
              onValueChange={(val) => setValue("role", val as "ADMIN" | "STAFF" | "CUSTOMER")}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn vai trò" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="CUSTOMER">Khách hàng</SelectItem>
                <SelectItem value="STAFF">Nhân viên</SelectItem>
                <SelectItem value="ADMIN">Quản trị viên</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Trạng thái</Label>
            <Select 
              disabled={isSaving} 
              defaultValue={user?.status || "ACTIVE"} 
              onValueChange={(val) => setValue("status", val as "ACTIVE" | "DISABLED")}
            >
              <SelectTrigger>
                <SelectValue placeholder="Chọn trạng thái" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ACTIVE">Hoạt động</SelectItem>
                <SelectItem value="DISABLED">Vô hiệu hóa</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </form>

        <DialogFooter className="sm:justify-end mt-2">
          <Button type="button" variant="outline" onClick={onClose} disabled={isSaving}>
            Hủy
          </Button>
          <Button 
            type="submit" 
            form="user-form"
            disabled={isSaving}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {isSaving ? "Đang lưu..." : "Lưu thay đổi"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

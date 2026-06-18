"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { User } from "../columns";
import { useState } from "react";

interface BulkActionDialogProps {
  users: User[];
  isOpen: boolean;
  isProcessing: boolean;
  onClose: () => void;
  onConfirm: (action: string, value: string) => void;
}

export function BulkActionDialog({ users, isOpen, isProcessing, onClose, onConfirm }: BulkActionDialogProps) {
  const [action, setAction] = useState<string>("STATUS");
  const [value, setValue] = useState<string>("ACTIVE");

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isProcessing && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Thao tác hàng loạt</DialogTitle>
          <DialogDescription>
            Bạn đang chọn <strong className="text-purple-600">{users.length}</strong> tài khoản để thực hiện thao tác.
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4 py-4">
          <div className="space-y-2">
            <Label>Loại thao tác</Label>
            <Select disabled={isProcessing} value={action} onValueChange={(val) => { setAction(val); setValue(val === "STATUS" ? "ACTIVE" : "CUSTOMER"); }}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="STATUS">Thay đổi trạng thái</SelectItem>
                <SelectItem value="ROLE">Thay đổi vai trò</SelectItem>
                <SelectItem value="DELETE">Xóa tài khoản</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {action === "STATUS" && (
            <div className="space-y-2">
              <Label>Trạng thái mới</Label>
              <Select disabled={isProcessing} value={value} onValueChange={setValue}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ACTIVE">Hoạt động</SelectItem>
                  <SelectItem value="DISABLED">Vô hiệu hóa</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {action === "ROLE" && (
            <div className="space-y-2">
              <Label>Vai trò mới</Label>
              <Select disabled={isProcessing} value={value} onValueChange={setValue}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="CUSTOMER">Khách hàng</SelectItem>
                  <SelectItem value="STAFF">Nhân viên</SelectItem>
                  <SelectItem value="ADMIN">Quản trị viên</SelectItem>
                </SelectContent>
              </Select>
            </div>
          )}

          {action === "DELETE" && (
            <div className="rounded-md bg-rose-50 p-3 border border-rose-100">
              <p className="text-sm text-rose-800">
                <strong>Cảnh báo:</strong> Thao tác xóa không thể hoàn tác. Các quản trị viên cuối cùng (nếu có trong danh sách) sẽ không bị xóa.
              </p>
            </div>
          )}
        </div>

        <DialogFooter className="sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose} disabled={isProcessing}>
            Hủy
          </Button>
          <Button 
            type="button" 
            variant={action === "DELETE" ? "destructive" : "default"}
            onClick={() => onConfirm(action, value)} 
            disabled={isProcessing}
            className={action !== "DELETE" ? "bg-purple-600 hover:bg-purple-700 text-white" : "bg-rose-600 hover:bg-rose-700"}
          >
            {isProcessing ? "Đang xử lý..." : "Xác nhận thực hiện"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

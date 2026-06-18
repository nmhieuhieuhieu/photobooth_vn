"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { User } from "../columns";

interface ResetPasswordDialogProps {
  user: User | null;
  isOpen: boolean;
  isResetting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function ResetPasswordDialog({ user, isOpen, isResetting, onClose, onConfirm }: ResetPasswordDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isResetting && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Xác nhận Reset Mật khẩu</DialogTitle>
          <DialogDescription>
            Bạn có chắc chắn muốn đặt lại mật khẩu cho tài khoản <strong className="text-gray-900">{user?.email}</strong>?
            Hệ thống sẽ gửi email chứa link hoặc mật khẩu tạm tùy theo cấu hình.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-end mt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={isResetting}>
            Hủy
          </Button>
          <Button 
            type="button" 
            onClick={onConfirm} 
            disabled={isResetting}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {isResetting ? "Đang xử lý..." : "Xác nhận Reset"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

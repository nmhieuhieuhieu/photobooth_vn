"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { User } from "../columns";

interface DeleteUserDialogProps {
  user: User | null;
  isOpen: boolean;
  isDeleting: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteUserDialog({ user, isOpen, isDeleting, onClose, onConfirm }: DeleteUserDialogProps) {
  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && !isDeleting && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="text-rose-600">Xóa tài khoản</DialogTitle>
          <DialogDescription>
            Bạn có chắc chắn muốn xóa tài khoản <strong className="text-gray-900">{user?.email}</strong>?
            Hành động này không thể hoàn tác và tất cả dữ liệu liên quan sẽ bị xóa.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="sm:justify-end mt-4">
          <Button type="button" variant="outline" onClick={onClose} disabled={isDeleting}>
            Hủy
          </Button>
          <Button 
            type="button" 
            variant="destructive" 
            onClick={onConfirm} 
            disabled={isDeleting}
            className="bg-rose-600 hover:bg-rose-700"
          >
            {isDeleting ? "Đang xóa..." : "Xác nhận xóa"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

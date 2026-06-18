"use client";

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Copy, CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { User } from "../columns";

interface TemporaryPasswordDialogProps {
  user: User | null;
  temporaryPassword?: string;
  onClose: () => void;
}

export function TemporaryPasswordDialog({ user, temporaryPassword, onClose }: TemporaryPasswordDialogProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (temporaryPassword) {
      await navigator.clipboard.writeText(temporaryPassword);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Dialog open={!!temporaryPassword && !!user} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Mật khẩu tạm thời</DialogTitle>
          <DialogDescription>
            Đã sinh mật khẩu tạm thời cho người dùng <strong className="text-gray-800">{user?.email}</strong>.
            Vui lòng sao chép và gửi cho người dùng. Mật khẩu này sẽ không được hiển thị lại!
          </DialogDescription>
        </DialogHeader>
        <div className="flex items-center space-x-2 my-4">
          <div className="grid flex-1 gap-2">
            <Input
              readOnly
              value={temporaryPassword || ""}
              className="font-mono text-center text-lg bg-gray-50 border-purple-200 text-purple-700 font-semibold"
            />
          </div>
          <Button type="button" onClick={handleCopy} className="px-3 bg-purple-600 hover:bg-purple-700 text-white border-0 shadow-sm">
            {copied ? <CheckCircle2 className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? "Đã chép" : "Sao chép"}
          </Button>
        </div>
        <DialogFooter className="sm:justify-end">
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

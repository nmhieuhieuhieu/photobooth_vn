/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useState, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Camera, LogOut, Loader2, Trash2 } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { signOut, useSession } from 'next-auth/react';

export default function ProfileSummaryCard({ profile, onProfileUpdate }: { profile: any, onProfileUpdate: any }) {
  const { toast } = useToast();
  const { update } = useSession();
  const [isUploading, setIsUploading] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const roleText = {
    ADMIN: "Quản trị viên",
    STAFF: "Nhân viên",
    CUSTOMER: "Khách hàng"
  };

  const statusText = {
    ACTIVE: "Đang hoạt động",
    DISABLED: "Vô hiệu hóa"
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      toast({ variant: "destructive", title: "Lỗi", description: "Kích thước ảnh tối đa là 5MB." });
      return;
    }

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      toast({ variant: "destructive", title: "Lỗi", description: "Chỉ chấp nhận JPG, PNG, WebP." });
      return;
    }

    try {
      setIsUploading(true);
      const formData = new FormData();
      formData.append("avatar", file);

      const res = await fetch("/api/profile/avatar", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể tải ảnh lên");

      onProfileUpdate({ ...profile, avatarUrl: data.avatarUrl });
      await update({ avatarUrl: data.avatarUrl }); // Update session for header

      toast({ title: "Thành công", description: "Đã cập nhật ảnh đại diện." });
    } catch (error: unknown) {
      toast({ variant: "destructive", title: "Lỗi", description: (error as Error).message });
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDeleteAvatar = async () => {
    try {
      setIsUploading(true);
      const res = await fetch("/api/profile/avatar", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Không thể xóa ảnh");

      onProfileUpdate({ ...profile, avatarUrl: null });
      await update({ avatarUrl: null });

      toast({ title: "Thành công", description: "Đã xóa ảnh đại diện." });
    } catch (error: unknown) {
      toast({ variant: "destructive", title: "Lỗi", description: (error as Error).message });
    } finally {
      setIsUploading(false);
    }
  };

  const handleLogout = async () => {
    if (confirm("Bạn có chắc chắn muốn đăng xuất?")) {
      setIsLoggingOut(true);
      await signOut({ callbackUrl: "/login" });
    }
  };

  return (
    <Card className="rounded-2xl border-fuchsia-100 shadow-sm overflow-hidden">
      <div className="h-24 bg-gradient-to-r from-fuchsia-600 via-purple-600 to-pink-600"></div>
      <CardContent className="px-6 pb-6 pt-0 text-center relative">
        <div className="relative inline-block -mt-12 mb-4 group">
          <Avatar className="h-24 w-24 border-4 border-white shadow-md mx-auto">
            <AvatarImage src={profile.avatarUrl || ''} alt={profile.name} className="object-cover" />
            <AvatarFallback className="bg-gradient-to-br from-fuchsia-100 to-pink-100 text-fuchsia-700 text-2xl font-bold">
              {profile.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          
          <div className="absolute inset-0 bg-black/40 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
            <button 
              onClick={() => fileInputRef.current?.click()} 
              disabled={isUploading}
              className="p-2 bg-white/20 hover:bg-white/40 rounded-full text-white backdrop-blur-sm transition-colors"
              title="Đổi ảnh đại diện"
            >
              {isUploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Camera className="h-4 w-4" />}
            </button>
            {profile.avatarUrl && (
              <button 
                onClick={handleDeleteAvatar} 
                disabled={isUploading}
                className="p-2 bg-white/20 hover:bg-white/40 rounded-full text-white backdrop-blur-sm transition-colors"
                title="Xóa ảnh đại diện"
              >
                <Trash2 className="h-4 w-4 text-red-200 hover:text-red-300" />
              </button>
            )}
          </div>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleFileChange} 
            accept="image/jpeg, image/png, image/webp" 
            className="hidden" 
          />
        </div>

        <h2 className="text-xl font-bold text-slate-900">{profile.name}</h2>
        <p className="text-sm text-slate-500 mb-4">{profile.email}</p>

        <div className="flex flex-wrap gap-2 justify-center mb-6">
          <Badge variant={profile.role === 'ADMIN' ? 'default' : 'secondary'} className={profile.role === 'ADMIN' ? 'bg-fuchsia-600 hover:bg-fuchsia-700' : ''}>
            {roleText[profile.role as keyof typeof roleText]}
          </Badge>
          <Badge variant={profile.status === 'ACTIVE' ? 'outline' : 'destructive'} className={profile.status === 'ACTIVE' ? 'border-green-500 text-green-700 bg-green-50' : ''}>
            {statusText[profile.status as keyof typeof statusText]}
          </Badge>
        </div>

        <div className="text-sm text-slate-500 mb-6 text-left bg-slate-50 rounded-lg p-3">
          <div className="flex justify-between mb-1">
            <span>Ngày tham gia:</span>
            <span className="font-medium text-slate-700">
              {new Date(profile.createdAt).toLocaleDateString('vi-VN')}
            </span>
          </div>
        </div>

        <Button 
          variant="outline" 
          className="w-full text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700" 
          onClick={handleLogout}
          disabled={isLoggingOut}
        >
          {isLoggingOut ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogOut className="mr-2 h-4 w-4" />}
          Đăng xuất
        </Button>
      </CardContent>
    </Card>
  );
}

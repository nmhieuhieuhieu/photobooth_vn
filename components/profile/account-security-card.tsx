/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LogOut } from 'lucide-react';
import { signOut } from 'next-auth/react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export default function AccountSecurityCard({ profile }: { profile: any }) {
  const roleText = {
    ADMIN: "Quản trị viên",
    STAFF: "Nhân viên",
    CUSTOMER: "Khách hàng"
  };

  const statusText = {
    ACTIVE: "Đang hoạt động",
    DISABLED: "Vô hiệu hóa"
  };

  return (
    <Card className="rounded-2xl border-fuchsia-100 shadow-sm">
      <CardHeader>
        <CardTitle>Bảo mật tài khoản</CardTitle>
        <CardDescription>Thông tin hệ thống và các cài đặt bảo mật cho tài khoản của bạn.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-slate-50 p-6 rounded-xl border border-slate-100">
          <div>
            <h4 className="text-sm font-medium text-slate-500 mb-1">Email đăng nhập</h4>
            <p className="text-base font-medium text-slate-900">{profile.email}</p>
          </div>
          <div>
            <h4 className="text-sm font-medium text-slate-500 mb-1">Vai trò hệ thống</h4>
            <Badge variant="outline" className="text-sm border-fuchsia-200 text-fuchsia-700 bg-fuchsia-50">
              {roleText[profile.role as keyof typeof roleText]}
            </Badge>
          </div>
          <div>
            <h4 className="text-sm font-medium text-slate-500 mb-1">Trạng thái</h4>
            <Badge variant={profile.status === 'ACTIVE' ? 'outline' : 'destructive'} className={profile.status === 'ACTIVE' ? 'text-sm border-green-200 text-green-700 bg-green-50' : 'text-sm'}>
              {statusText[profile.status as keyof typeof statusText]}
            </Badge>
          </div>
          <div>
            <h4 className="text-sm font-medium text-slate-500 mb-1">Lần đăng nhập cuối</h4>
            <p className="text-base text-slate-900">
              {profile.lastLoginAt ? new Date(profile.lastLoginAt).toLocaleString('vi-VN') : 'Chưa ghi nhận'}
            </p>
          </div>
          <div>
            <h4 className="text-sm font-medium text-slate-500 mb-1">Đổi mật khẩu lần cuối</h4>
            <p className="text-base text-slate-900">
              {profile.passwordChangedAt ? new Date(profile.passwordChangedAt).toLocaleString('vi-VN') : 'Chưa ghi nhận'}
            </p>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-lg font-medium text-slate-900 mb-2">Đăng xuất khỏi thiết bị này</h3>
          <p className="text-sm text-slate-500 mb-4">Bạn sẽ bị yêu cầu đăng nhập lại ở lần truy cập tiếp theo.</p>
          <Button 
            variant="outline" 
            className="text-red-600 border-red-200 hover:bg-red-50 hover:text-red-700" 
            onClick={() => signOut({ callbackUrl: "/login" })}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Đăng xuất khỏi tài khoản
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}

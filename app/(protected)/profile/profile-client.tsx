/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';
import { useState } from 'react';
import ProfileSummaryCard from '@/components/profile/profile-summary-card';
import PersonalInformationForm from '@/components/profile/personal-information-form';
import ChangePasswordForm from '@/components/profile/change-password-form';
import AccountSecurityCard from '@/components/profile/account-security-card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function ProfileClient({ initialProfile }: { initialProfile: any }) {
  const [profile, setProfile] = useState(initialProfile);

  return (
    <div className="container mx-auto max-w-6xl py-8 px-4 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link href="/" className="inline-flex items-center text-sm font-medium text-slate-500 hover:text-fuchsia-600 transition-colors">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Quay lại màn hình chính
        </Link>
      </div>
      <h1 className="text-3xl font-bold tracking-tight text-slate-900 mb-8">Hồ sơ cá nhân</h1>
      <div className="flex flex-col lg:flex-row gap-8">
        <div className="w-full lg:w-1/3">
          <ProfileSummaryCard profile={profile} onProfileUpdate={setProfile} />
        </div>
        <div className="w-full lg:w-2/3">
          <Tabs defaultValue="personal" className="w-full">
            <TabsList className="w-full grid grid-cols-3 mb-6 p-1 bg-fuchsia-50/50 rounded-xl">
              <TabsTrigger value="personal" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-fuchsia-700 data-[state=active]:shadow-sm">Thông tin cá nhân</TabsTrigger>
              <TabsTrigger value="password" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-fuchsia-700 data-[state=active]:shadow-sm">Đổi mật khẩu</TabsTrigger>
              <TabsTrigger value="security" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-fuchsia-700 data-[state=active]:shadow-sm">Bảo mật tài khoản</TabsTrigger>
            </TabsList>
            <TabsContent value="personal" className="focus-visible:outline-none focus-visible:ring-0">
              <PersonalInformationForm profile={profile} onProfileUpdate={setProfile} />
            </TabsContent>
            <TabsContent value="password" className="focus-visible:outline-none focus-visible:ring-0">
              <ChangePasswordForm />
            </TabsContent>
            <TabsContent value="security" className="focus-visible:outline-none focus-visible:ring-0">
              <AccountSecurityCard profile={profile} />
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}

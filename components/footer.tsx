'use client';

import { Heart, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

export default function Footer() {
  const pathname = usePathname();
  const isAuthPage = pathname === '/login' || pathname === '/register';

  if (isAuthPage) return null;

  return (
    <div className='w-full px-4 sm:px-6 lg:px-8 pb-6 mt-auto flex justify-center'>
      <footer className='w-full max-w-[1180px] bg-[#fcfaff] rounded-3xl border border-purple-100 shadow-[0_2px_10px_-3px_rgba(168,85,247,0.1)] px-6 py-5 md:px-8 md:py-6'>
        {/* Top Row */}
        <div className='flex flex-col md:flex-row items-center justify-between gap-4 md:gap-0'>
          
          {/* Left - Logo */}
          <div className='flex items-center gap-2'>
            <Sparkles className='h-6 w-6 text-purple-600' />
            <span className='text-lg font-bold text-slate-900 tracking-tight'>Photobooth</span>
          </div>

          {/* Center - Made with love */}
          <div className='flex items-center gap-1.5 text-sm font-medium text-slate-600'>
            <span>Made with</span>
            <Heart className='h-4 w-4 text-red-500 fill-current' />
            <span>by</span>
            <Link href='https://github.com/nmhieuhieuhieu' target='_blank' rel='noopener noreferrer' className='text-purple-600 hover:text-purple-700 hover:underline underline-offset-4 transition-colors'>
              Nguyen Minh Hieu
            </Link>
          </div>

          {/* Right - Copyright */}
          <div className='text-sm text-slate-600 font-medium'>
            &copy; 2026 Photo Booth. All rights reserved.
          </div>
        </div>

        {/* Separator */}
        <hr className='my-5 border-t border-purple-100/60' />

        {/* Bottom Row */}
        <div className='flex flex-col md:flex-row items-center justify-between gap-4 md:gap-0'>
          {/* Left */}
          <p className='text-sm text-slate-500 font-medium'>
            Create amazing memories with friends and family
          </p>

          {/* Right - Links */}
          <div className='flex items-center gap-3 text-sm font-medium text-slate-500'>
            <Link href='/privacy' className='hover:text-purple-600 hover:underline underline-offset-4 transition-colors'>
              Chính sách bảo mật
            </Link>
            <span className='text-purple-300'>•</span>
            <Link href='/terms' className='hover:text-purple-600 hover:underline underline-offset-4 transition-colors'>
              Điều khoản dịch vụ
            </Link>
            <span className='text-purple-300'>•</span>
            <Link href='/support' className='hover:text-purple-600 hover:underline underline-offset-4 transition-colors'>
              Trung tâm hỗ trợ
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

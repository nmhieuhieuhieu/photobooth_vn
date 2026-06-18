'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Camera, HelpCircle, ImageIcon, Film, Save } from 'lucide-react';
import LanguageSelector from './language-selector';
import { Button } from './ui/button';
import UserMenu from './user-menu';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export default function Header() {
  const pathname = usePathname();
  const isTemplateEditor =
    pathname?.includes('/templates/new') || (pathname?.includes('/templates/') && pathname?.includes('/edit'));
  const isAuthPage = pathname === '/login' || pathname === '/register';

  if (isAuthPage) return null;

  return (
    <header className='sticky top-0 z-50 border-b border-fuchsia-100/80 bg-white/85 text-gray-800 backdrop-blur-xl'>
      <div className='mx-auto max-w-[1180px] px-4 sm:px-6 lg:px-8'>
        <div className='flex h-16 items-center justify-between gap-3'>
          <Link href='/' className='flex shrink-0 items-center gap-3 transition-opacity hover:opacity-90'>
            <div className='flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-fuchsia-600 via-purple-600 to-pink-600 shadow-[0_10px_24px_rgba(192,38,211,0.28)]'>
              <Camera className='h-5 w-5 text-white' />
            </div>
            <div className='min-w-0'>
              <div className='truncate text-lg font-semibold tracking-[-0.02em] text-slate-900 sm:text-xl'>
                Photobooth
              </div>
            </div>
          </Link>

          <nav className='hidden min-w-0 flex-1 items-center justify-center md:flex'>
            <div className='flex items-center gap-1 rounded-full border border-fuchsia-100 bg-fuchsia-50/70 p-1'>
              <Link href='/'>
                <Button
                  variant='ghost'
                  className='rounded-full px-4 text-sm font-medium text-slate-600 hover:bg-white hover:text-fuchsia-700'>
                  <Camera className='mr-2 h-4 w-4' />
                  Máy ảnh
                </Button>
              </Link>
              <Link href='/'>
                <Button
                  variant='ghost'
                  className='rounded-full px-4 text-sm font-medium text-slate-600 hover:bg-white hover:text-fuchsia-700'>
                  <ImageIcon className='mr-2 h-4 w-4' />
                  Thư viện
                </Button>
              </Link>
              <Link href='/templates'>
                <Button 
                  className='rounded-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-pink-600 px-4 text-sm font-medium text-white shadow-[0_10px_24px_rgba(192,38,211,0.22)] hover:from-fuchsia-700 hover:via-purple-700 hover:to-pink-700'>
                  <ImageIcon className='mr-2 h-4 w-4' />
                  Tạo mẫu
                </Button>
              </Link>
            </div>
          </nav>

          <div className='flex shrink-0 items-center gap-2'>
            <div className='hidden sm:block'>
              <LanguageSelector />
            </div>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  variant='outline'
                  size='sm'
                  className='rounded-full border-fuchsia-200 bg-white text-slate-700 hover:bg-fuchsia-50 hover:text-fuchsia-700'>
                  <HelpCircle className='h-4 w-4 sm:mr-2' />
                  <span className='hidden sm:inline'>Trợ giúp</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-48">
                <DropdownMenuItem asChild>
                  <Link href='/support' className="cursor-pointer w-full">Trung tâm hỗ trợ</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href='/privacy' className="cursor-pointer w-full">Chính sách bảo mật</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href='/terms' className="cursor-pointer w-full">Điều khoản dịch vụ</Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {isTemplateEditor && (
              <Button
                form='template-form'
                type='submit'
                className='rounded-full bg-gradient-to-r from-fuchsia-600 via-purple-600 to-pink-600 px-5 text-white shadow-[0_10px_24px_rgba(192,38,211,0.22)] hover:from-fuchsia-700 hover:via-purple-700 hover:to-pink-700'>
                <Save className='mr-2 h-4 w-4' />
                Lưu mẫu
              </Button>
            )}

            <UserMenu />
          </div>
        </div>
      </div>
    </header>
  );
}

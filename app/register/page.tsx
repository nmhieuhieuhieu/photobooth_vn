import RegisterForm from '@/components/auth/register-form';
import { requireAuthenticatedUser } from '@/lib/auth/server-auth';
import { redirect } from 'next/navigation';

export default async function RegisterPage() {
  const auth = await requireAuthenticatedUser();
  if (auth.authorized) {
    redirect('/');
  }

  return (
    <div className='w-full flex justify-center p-4 sm:p-8 bg-gradient-to-br from-pink-50 via-purple-50 to-indigo-50 min-h-[calc(100vh-80px)]'>
      <div className='w-full max-w-6xl grid grid-cols-1 md:grid-cols-2 gap-8 items-center'>
        
        {/* Left Side: Hero */}
        <div className='hidden md:flex flex-col items-start justify-center pr-8'>
          <h1 className='text-4xl lg:text-5xl font-bold bg-gradient-to-r from-pink-600 via-purple-600 to-indigo-600 bg-clip-text text-transparent mb-6 leading-tight'>
            LƯU GIỮ KHOẢNH KHẮC,<br/>ĐẸP THEO CÁCH RIÊNG
          </h1>
          <p className='text-gray-600 text-lg mb-8 max-w-md'>
            Tạo tài khoản để lưu ảnh, sử dụng các mẫu photobooth độc đáo và trải nghiệm tất cả tính năng tuyệt vời từ Photobooth+.
          </p>
          
          <div className='grid grid-cols-2 gap-4 w-full mb-8'>
            <div className='bg-white/80 backdrop-blur-sm p-4 rounded-2xl shadow-sm border border-gray-100 flex items-start space-x-3'>
              <div className='bg-blue-100 p-2 rounded-lg text-blue-600 font-bold'>⚡</div>
              <div>
                <h3 className='font-semibold text-blue-600 text-sm'>Nhanh chóng</h3>
                <p className='text-xs text-gray-500'>Chụp & tạo trong vài giây</p>
              </div>
            </div>
            <div className='bg-white/80 backdrop-blur-sm p-4 rounded-2xl shadow-sm border border-gray-100 flex items-start space-x-3'>
              <div className='bg-orange-100 p-2 rounded-lg text-orange-500 font-bold'>✨</div>
              <div>
                <h3 className='font-semibold text-orange-500 text-sm'>Dễ sử dụng</h3>
                <p className='text-xs text-gray-500'>Giao diện thân thiện</p>
              </div>
            </div>
            <div className='bg-white/80 backdrop-blur-sm p-4 rounded-2xl shadow-sm border border-gray-100 flex items-start space-x-3'>
              <div className='bg-pink-100 p-2 rounded-lg text-pink-500 font-bold'>❤️</div>
              <div>
                <h3 className='font-semibold text-pink-500 text-sm'>Ảnh chất lượng cao</h3>
                <p className='text-xs text-gray-500'>Rõ nét & sống động</p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Form */}
        <div className='flex justify-center md:justify-end w-full'>
          <RegisterForm />
        </div>
      </div>
    </div>
  );
}

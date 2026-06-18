'use client';

import { Globe, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useLanguage } from '@/hooks/use-language';
import { getSupportedLanguages, getLanguageName } from '@/lib/i18n';

export default function LanguageSelector() {
  const { language, setLanguage } = useLanguage();
  const supportedLanguages = getSupportedLanguages();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant='ghost'
          size='sm'
          className='gap-2 rounded-full border border-fuchsia-100 bg-white px-3 text-slate-700 hover:border-fuchsia-200 hover:bg-fuchsia-50 hover:text-fuchsia-700'>
          <Globe className='h-4 w-4 text-fuchsia-500' />
          <span className='hidden font-medium sm:inline'>{getLanguageName(language)}</span>
          <ChevronDown className='h-3 w-3 text-slate-400' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='rounded-2xl border-fuchsia-100 p-1'>
        {supportedLanguages.map((lang) => (
          <DropdownMenuItem
            key={lang}
            onClick={() => setLanguage(lang)}
            className={`rounded-xl ${language === lang ? 'bg-fuchsia-50 text-fuchsia-700' : ''}`}>
            {getLanguageName(lang)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

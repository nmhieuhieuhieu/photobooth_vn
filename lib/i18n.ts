// Import modular translations
import { vi, type Translations } from './translations';

// Export the Translations type for use in other files
export type { Translations };

// Aggregate all translations in a single object
export const translations: Record<string, Translations> = {
  vi,
};

export function getSystemLanguage(): string {
  return 'vi';
}

export function getSupportedLanguages() {
  return Object.keys(translations);
}

export function getLanguageName(code: string): string {
  const names: Record<string, string> = {
    vi: 'Tiếng Việt',
  };
  return names[code] || code;
}

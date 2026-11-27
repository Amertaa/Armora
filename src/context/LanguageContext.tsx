import { createContext, use, type ReactNode } from 'react';
import { useLanguage, type Language } from '../hooks/useLanguage';

type LanguageValue = {
  language: Language;
  changeLanguage: (next: Language) => void;
};

const LanguageContext = createContext<LanguageValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const value = useLanguage();
  return <LanguageContext value={value}>{children}</LanguageContext>;
}

export function useLanguageContext() {
  const value = use(LanguageContext);
  if (!value)
    throw new Error('useLanguageContext must be used inside LanguageProvider');
  return value;
}

import { useLanguageContext } from '../context/LanguageContext';
import { shopTranslations } from '../data/shopTranslations';
import { translations } from '../data/translations';

/** Current language plus the landing copy and the shop/account copy. */
export function useCopy() {
  const { language, changeLanguage } = useLanguageContext();
  return {
    language,
    changeLanguage,
    copy: translations[language],
    t: shopTranslations[language],
  };
}

/** Replaces {key} placeholders, e.g. fill('Stok {count}', { count: 3 }). */
export function fill(text: string, values: Record<string, string | number>) {
  return text.replace(/\{(\w+)\}/g, (match, key: string) =>
    key in values ? String(values[key]) : match,
  );
}

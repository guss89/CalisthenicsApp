import { useTranslation } from 'react-i18next';
import type { Language } from './index';

// Idioma activo tipado para Intl (importes y fechas).
export function useLanguage(): Language {
  const { i18n } = useTranslation();
  return i18n.resolvedLanguage === 'en' ? 'en' : 'es';
}

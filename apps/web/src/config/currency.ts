import type { Language } from '../i18n';

// Monedas aprobadas: pesos (MXN) y dólares (USD).
export const CURRENCIES = ['MXN', 'USD'] as const;
export type Currency = (typeof CURRENCIES)[number];

export const DEFAULT_CURRENCY: Currency = 'MXN';

const LOCALE_BY_LANGUAGE: Record<Language, string> = {
  es: 'es-MX',
  en: 'en-US',
};

// Formato de importes según la moneda y el idioma activo.
export function formatCurrency(amount: number, currency: Currency, language: Language): string {
  return new Intl.NumberFormat(LOCALE_BY_LANGUAGE[language], { style: 'currency', currency }).format(amount);
}

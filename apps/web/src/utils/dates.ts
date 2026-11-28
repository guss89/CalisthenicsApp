import type { Language } from '../i18n';

// Fechas como texto ISO (YYYY-MM-DD) en la hora local, sin desfase por zona horaria.

export function parseIso(iso: string): Date {
  const [year, month, day] = iso.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function toIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

export function todayIso(): string {
  return toIso(new Date());
}

export function addDays(iso: string, days: number): string {
  const date = parseIso(iso);
  date.setDate(date.getDate() + days);
  return toIso(date);
}

// Días desde `from` hasta `to` (negativo si `to` ya pasó).
export function daysBetween(from: string, to: string): number {
  return Math.round((parseIso(to).getTime() - parseIso(from).getTime()) / 86_400_000);
}

// Fin de membresía, igual que la API: inicio + duración - 1 (inclusivo).
export function membershipEndDate(startIso: string, durationDays: number): string {
  return addDays(startIso, durationDays - 1);
}

export function ageOn(birthIso: string, onIso: string = todayIso()): number {
  const birth = parseIso(birthIso);
  const on = parseIso(onIso);
  let age = on.getFullYear() - birth.getFullYear();
  const beforeBirthday =
    on.getMonth() < birth.getMonth() || (on.getMonth() === birth.getMonth() && on.getDate() < birth.getDate());
  if (beforeBirthday) {
    age -= 1;
  }
  return age;
}

const LOCALE_BY_LANGUAGE: Record<Language, string> = { es: 'es-MX', en: 'en-US' };

export function formatDate(iso: string, language: Language): string {
  return new Intl.DateTimeFormat(LOCALE_BY_LANGUAGE[language], { dateStyle: 'medium' }).format(parseIso(iso));
}

import { SegmentedControl } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { LANGUAGES, type Language } from '../i18n';

const labels: Record<Language, string> = { es: 'ES', en: 'EN' };

export function LanguageSwitcher() {
  const { t, i18n } = useTranslation();

  return (
    <SegmentedControl
      size="xs"
      aria-label={t('common.language')}
      value={i18n.resolvedLanguage ?? i18n.language}
      onChange={(value) => void i18n.changeLanguage(value)}
      data={LANGUAGES.map((lng) => ({ value: lng, label: labels[lng] }))}
    />
  );
}

import { Stack, Text, Title } from '@mantine/core';
import type { Role } from '@calisthenics/shared';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../auth/useAuth';

export function HomePage() {
  const { session } = useAuth();
  const { t } = useTranslation();

  return (
    <Stack>
      <Title order={2}>{t('home.welcome')}</Title>
      {session && (
        <Text c="dimmed">{t('home.loggedInAs', { role: t(`roles.${session.role as Role}`) })}</Text>
      )}
    </Stack>
  );
}

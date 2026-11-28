import { Button, Stack, Text, Title } from '@mantine/core';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';

// Pantalla de acceso denegado: sustituye a una redirección silenciosa o a una página en blanco.
export function Forbidden() {
  const { t } = useTranslation();

  return (
    <Stack align="flex-start" py="xl">
      <Title order={2}>{t('errors.forbiddenTitle')}</Title>
      <Text c="dimmed">{t('errors.forbidden')}</Text>
      <Button component={Link} to="/" variant="light">
        {t('errors.backHome')}
      </Button>
    </Stack>
  );
}

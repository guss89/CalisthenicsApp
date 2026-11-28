import { Alert, Button, Group, Loader, Stack, Text } from '@mantine/core';
import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { colorTokens } from '../../theme';

interface DataStateProps {
  // Datos todavía no cargados.
  loading: boolean;
  // Mensaje de error de carga; null si no hay error.
  error: string | null;
  // Datos cargados pero sin elementos.
  isEmpty: boolean;
  emptyMessage: string;
  emptyAction?: ReactNode;
  onRetry?: () => void;
  // Contenido que se muestra solo cuando hay datos.
  children: ReactNode;
}

// Muestra carga, error con reintento, vacío o el contenido, en ese orden.
export function DataState({ loading, error, isEmpty, emptyMessage, emptyAction, onRetry, children }: DataStateProps) {
  const { t } = useTranslation();

  if (error !== null) {
    return (
      <Alert color={colorTokens.danger}>
        <Stack gap="xs" align="flex-start">
          <Text>{error}</Text>
          {onRetry && (
            <Button size="xs" variant="light" onClick={onRetry}>
              {t('common.retry')}
            </Button>
          )}
        </Stack>
      </Alert>
    );
  }

  if (loading) {
    return (
      <Group justify="center" py="xl">
        <Loader />
      </Group>
    );
  }

  if (isEmpty) {
    return (
      <Stack align="flex-start">
        <Text c="dimmed">{emptyMessage}</Text>
        {emptyAction}
      </Stack>
    );
  }

  return <>{children}</>;
}

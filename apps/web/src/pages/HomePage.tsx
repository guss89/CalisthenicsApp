import { Anchor, Box, Stack, Text, Title, Paper, SimpleGrid } from '@mantine/core';
import { brandGradient } from '../theme';
import type { Role } from '@calisthenics/shared';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { getClients } from '../api/clients';
import { evaluationsApi } from '../api/evaluations';
import { errorMessage } from '../api/http';
import { getUsers } from '../api/users';
import { useAuth } from '../auth/useAuth';
import { DataState } from '../components/common/DataState';
import { useLoad } from '../hooks/useLoad';
import { todayIso } from '../utils/dates';
import { coachReview } from '../utils/evaluations';
import { fullName } from '../utils/names';

export function HomePage() {
  const { session } = useAuth();
  const { t } = useTranslation();

  return (
    <Stack>
      {/* Cabecera de marca: degradado de tema (texto blanco/curses.0 cumplen contraste sobre él). */}
      <Box
        className="curses-enter curses-shimmer"
        p="xl"
        style={{ background: brandGradient, borderRadius: 'var(--mantine-radius-lg)' }}
      >
        <Title order={2} c="white">{t('home.welcome')}</Title>
        {session && (
          <Text c="curses.0">{t('home.loggedInAs', { role: t(`roles.${session.role as Role}`) })}</Text>
        )}
      </Box>

      {/* Solo ADMIN: la API devuelve a COACH solo sus propias evaluaciones, así que el resumen no sería fiable. */}
      {session?.role === 'ADMIN' && <CoachReview />}
    </Stack>
  );
}

// Resumen para revisar (docs/diseno-frontend/06 §6.3). Calculado en cliente.
function CoachReview() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const token = session?.token ?? '';
  const isAdmin = session?.role === 'ADMIN';

  const load = useCallback(async () => {
    const [clients, evaluations, users] = await Promise.all([
      getClients(token),
      evaluationsApi.list(token),
      // Solo ADMIN puede listar usuarios; sin ellos se muestra el id.
      isAdmin ? getUsers(token).catch(() => null) : Promise.resolve(null),
    ]);
    return { clients, evaluations, users };
  }, [token, isAdmin]);
  const { data, error, loading, reload } = useLoad(load);

  if (!data) {
    return (
      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('evaluations.loadError')) : null}
        onRetry={reload}
        isEmpty={false}
        emptyMessage=""
      >
        {null}
      </DataState>
    );
  }

  const userIds = data.clients.map((c) => c.userId);
  const review = coachReview(userIds, data.evaluations, todayIso());
  const label = (userId: number) => {
    const user = data.users?.find((u) => u.id === userId);
    return user ? fullName(user) : t('clients.userFallback', { id: userId });
  };

  return (
    <Paper withBorder p="md" className="curses-card">
      <Stack gap="sm">
        <Title order={4}>{t('evaluations.reviewTitle')}</Title>
        <SimpleGrid cols={{ base: 1, sm: 2 }}>
          <Stack gap={4}>
            <Text fw={500}>{t('evaluations.reviewRecent', { count: review.recent.length })}</Text>
            {review.recent.length === 0 ? (
              <Text size="sm" c="dimmed">
                {t('evaluations.reviewNone')}
              </Text>
            ) : (
              review.recent.map((id) => <Text key={id} size="sm">{label(id)}</Text>)
            )}
          </Stack>
          <Stack gap={4}>
            <Text fw={500}>{t('evaluations.reviewStale', { count: review.stale.length })}</Text>
            {review.stale.length === 0 ? (
              <Text size="sm" c="dimmed">
                {t('evaluations.reviewNone')}
              </Text>
            ) : (
              review.stale.map((id) => (
                <Anchor key={id} size="sm" component={Link} to={`/clientes/${data.clients.find((c) => c.userId === id)?.id ?? ''}`}>
                  {label(id)}
                </Anchor>
              ))
            )}
          </Stack>
        </SimpleGrid>
      </Stack>
    </Paper>
  );
}

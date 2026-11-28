import { Alert, Badge, Group, Paper, Stack, Text, Title } from '@mantine/core';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { exercisesApi } from '../api/catalogs';
import { errorMessage } from '../api/http';
import { clientRoutinesApi, routineExercisesApi, routinesApi } from '../api/routines';
import { useAuth } from '../auth/useAuth';
import { DataState } from '../components/common/DataState';
import { useLanguage } from '../i18n/useLanguage';
import { useLoad } from '../hooks/useLoad';
import { colorTokens } from '../theme';
import { formatDate } from '../utils/dates';

// Vista del cliente: solo lectura. Filtra por su userId porque la API no tiene filtro en client-routine.
export function MyRoutinePage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const language = useLanguage();
  const token = session?.token ?? '';
  const userId = session?.userId ?? 0;

  const load = useCallback(async () => {
    const [clientRoutines, routines, routineExercises, exercises] = await Promise.all([
      clientRoutinesApi.list(token),
      routinesApi.list(token),
      routineExercisesApi.list(token),
      exercisesApi.list(token),
    ]);
    return { clientRoutines, routines, routineExercises, exercises };
  }, [token]);
  const { data, error, loading, reload } = useLoad(load);

  // Asignación activa más reciente del cliente.
  const mine = (data?.clientRoutines ?? [])
    .filter((r) => r.userId === userId && r.active)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const current = mine[0] ?? null;
  const routine = current ? data?.routines.find((r) => r.id === current.routineId) ?? null : null;
  // Orden provisional: id ascendente. La API no tiene campo de orden.
  const exercises = current
    ? (data?.routineExercises ?? []).filter((re) => re.routineId === current.routineId).sort((a, b) => a.id - b.id)
    : [];
  const exerciseName = (exerciseId: number) => data?.exercises.find((e) => e.id === exerciseId)?.name ?? '—';

  return (
    <Stack>
      <Title order={2}>{t('myRoutine.title')}</Title>

      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('myRoutine.loadError')) : null}
        onRetry={reload}
        isEmpty={false}
        emptyMessage=""
      >
        {data && current === null && <Alert>{t('myRoutine.noRoutine')}</Alert>}

        {data && current && (
          <Stack>
            <Paper withBorder p="lg">
              <Stack gap="xs">
                <Group justify="space-between" wrap="wrap">
                  <Text fw={600} size="lg">
                    {routine?.name ?? '—'}
                  </Text>
                  <Badge color={colorTokens.success} variant="light">
                    {t('clientRoutines.active')}
                  </Badge>
                </Group>
                <Text size="sm" c="dimmed">
                  {t('myRoutine.validity', {
                    start: formatDate(current.startDate, language),
                    end: current.endDate ? formatDate(current.endDate, language) : t('clientRoutines.openEnded'),
                  })}
                </Text>
                {current.observations && <Text size="sm">{current.observations}</Text>}
              </Stack>
            </Paper>

            {exercises.length === 0 ? (
              <Text c="dimmed">{t('myRoutine.noExercises')}</Text>
            ) : (
              <Stack gap="sm">
                {exercises.map((row, index) => (
                  <Paper key={row.id} withBorder p="md" style={{ minHeight: 44 }}>
                    <Stack gap={4}>
                      <Text fw={500}>
                        {index + 1}. {exerciseName(row.exerciseId)}
                      </Text>
                      <Text size="sm">{t('myRoutine.summary', { sets: row.sets, reps: row.reps, rest: row.restSeconds })}</Text>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            )}
          </Stack>
        )}
      </DataState>
    </Stack>
  );
}

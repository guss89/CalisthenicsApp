import { Paper, SimpleGrid, Stack, Text, Title } from '@mantine/core';
import type { Exercise, Evaluation } from '@calisthenics/shared';
import { useCallback, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { evaluationsApi } from '../api/evaluations';
import { errorMessage } from '../api/http';
import { exercisesApi } from '../api/catalogs';
import { useAuth } from '../auth/useAuth';
import { DataState } from '../components/common/DataState';
import { EvaluationsPanel } from '../components/evaluations/EvaluationsPanel';
import { useLanguage } from '../i18n/useLanguage';
import { useLoad } from '../hooks/useLoad';
import { formatDate, todayIso } from '../utils/dates';
import { progressSummary } from '../utils/evaluations';

// CLIENT: la API devuelve solo sus evaluaciones. Solo lectura.
export function MyProgressPage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const token = session?.token ?? '';
  const userId = session?.userId ?? 0;

  const load = useCallback(async () => {
    const [evaluations, exercises] = await Promise.all([evaluationsApi.list(token), exercisesApi.list(token)]);
    return { evaluations, exercises };
  }, [token]);
  const { data, error, loading, reload } = useLoad(load);

  return (
    <Stack>
      <Title order={2}>{t('progress.title')}</Title>

      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('evaluations.loadError')) : null}
        onRetry={reload}
        isEmpty={false}
        emptyMessage=""
      >
        {data && (
          <ProgressContent
            evaluations={data.evaluations.filter((e) => e.userId === userId)}
            exercises={data.exercises}
            token={token}
            userId={userId}
            onChanged={reload}
          />
        )}
      </DataState>
    </Stack>
  );
}

interface ProgressContentProps {
  evaluations: Evaluation[];
  exercises: Exercise[] | null;
  token: string;
  userId: number;
  onChanged: () => void;
}

function ProgressContent({ evaluations, exercises, token, userId, onChanged }: ProgressContentProps) {
  const { t } = useTranslation();
  const language = useLanguage();
  const catalog = exercises ?? [];
  const summary = progressSummary(evaluations, catalog, todayIso());
  const exerciseName = (id: number) => catalog.find((e) => e.id === id)?.name ?? '—';
  const unitOf = (metric: 'weight' | 'reps') => t(metric === 'weight' ? 'evaluations.unitWeight' : 'evaluations.unitReps');

  return (
    <Stack>
      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        <SummaryCard label={t('progress.lastRecord')}>
          {summary.lastRecord ? (
            <>
              <Text fw={600} size="lg">
                {summary.lastRecord.value} {unitOf(summary.lastRecord.metric)}
              </Text>
              <Text size="sm" c="dimmed">
                {exerciseName(summary.lastRecord.exerciseId)} · {formatDate(summary.lastRecord.date, language)}
              </Text>
            </>
          ) : (
            <Text c="dimmed">—</Text>
          )}
        </SummaryCard>

        <SummaryCard label={t('progress.mostEvolved')}>
          {summary.mostEvolved ? (
            <>
              <Text fw={600} size="lg">
                {exerciseName(summary.mostEvolved.exerciseId)}
              </Text>
              <Text size="sm" c="dimmed">
                {t('progress.growth', { percent: summary.mostEvolved.percent.toFixed(1) })}
              </Text>
            </>
          ) : (
            <Text c="dimmed">{t('progress.notEnough')}</Text>
          )}
        </SummaryCard>

        <SummaryCard label={t('progress.recentCount')}>
          <Text fw={600} size="lg">
            {summary.recentCount}
          </Text>
        </SummaryCard>
      </SimpleGrid>

      <EvaluationsPanel
        token={token}
        userId={userId}
        evaluations={evaluations}
        exercises={exercises}
        canCreate={false}
        onChanged={onChanged}
        onRetry={onChanged}
      />
    </Stack>
  );
}

function SummaryCard({ label, children }: { label: string; children: ReactNode }) {
  return (
    <Paper withBorder p="md">
      <Stack gap={4}>
        <Text size="sm" c="dimmed">
          {label}
        </Text>
        {children}
      </Stack>
    </Paper>
  );
}

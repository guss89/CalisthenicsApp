import { Alert, Button, Group, Select, Stack, Text } from '@mantine/core';
import type { Evaluation, Exercise } from '@calisthenics/shared';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { colorTokens } from '../../theme';
import { metricOf, seriesFor } from '../../utils/evaluations';
import { EvaluationChart } from './EvaluationChart';
import { EvaluationFormModal } from './EvaluationFormModal';
import { EvaluationTable } from './EvaluationTable';

interface EvaluationsPanelProps {
  token: string;
  userId: number;
  // null = la carga falló.
  evaluations: Evaluation[] | null;
  // null = la carga del catálogo falló: no se puede registrar sin ejercicios.
  exercises: Exercise[] | null;
  // Solo ADMIN puede registrar (SecurityConfig). En "Mi progreso" es false.
  canCreate: boolean;
  onChanged: () => void;
  onRetry: () => void;
}

// Progreso de un cliente: selector de ejercicio, gráfica e historial.
export function EvaluationsPanel({ token, userId, evaluations, exercises, canCreate, onChanged, onRetry }: EvaluationsPanelProps) {
  const { t } = useTranslation();
  const [chosen, setChosen] = useState<string | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const list = useMemo(() => evaluations ?? [], [evaluations]);
  const exerciseIds = useMemo(() => [...new Set(list.map((e) => e.exerciseId))], [list]);

  if (evaluations === null) {
    return (
      <Alert color={colorTokens.warning}>
        <Stack gap="xs" align="flex-start">
          <Text>{t('evaluations.loadError')}</Text>
          <Button size="xs" variant="light" onClick={onRetry}>
            {t('common.retry')}
          </Button>
        </Stack>
      </Alert>
    );
  }

  const catalog = exercises ?? [];
  const modal = formOpen && (
    <EvaluationFormModal
      token={token}
      userId={userId}
      exercises={catalog}
      presetExerciseId={chosen !== null && exerciseIds.includes(Number(chosen)) ? Number(chosen) : undefined}
      onClose={() => setFormOpen(false)}
      onSaved={() => {
        setFormOpen(false);
        onChanged();
      }}
    />
  );

  const newButton = canCreate && (
    <Button onClick={() => setFormOpen(true)} disabled={exercises === null}>
      {t('evaluations.newEvaluation')}
    </Button>
  );

  if (list.length === 0) {
    return (
      <Stack align="flex-start">
        <Text c="dimmed">{t(canCreate ? 'evaluations.empty' : 'evaluations.emptyReadOnly')}</Text>
        {newButton}
        {modal}
      </Stack>
    );
  }

  // Sin elección válida, se muestra el primer ejercicio con marcas.
  const selectedId = chosen !== null && exerciseIds.includes(Number(chosen)) ? chosen : String(exerciseIds[0]);
  const exercise = catalog.find((e) => String(e.id) === selectedId);
  const metric = metricOf(exercise);
  const unit = t(metric === 'weight' ? 'evaluations.unitWeight' : 'evaluations.unitReps');
  // La gráfica usa la métrica del ejercicio; la tabla muestra todas las marcas del ejercicio.
  const points = seriesFor(list, Number(selectedId), metric);
  const recordIds = new Set(points.filter((p) => p.record).map((p) => p.id));
  const rows = list
    .filter((e) => e.exerciseId === Number(selectedId))
    .sort((a, b) => b.registerDate.localeCompare(a.registerDate) || b.id - a.id);
  const chartTitle = t('evaluations.chartLabel', { exercise: exercise?.name ?? '—', unit });

  return (
    <Stack>
      <Group justify="space-between" align="flex-end" wrap="wrap">
        <Select
          label={t('evaluations.exercise')}
          searchable
          allowDeselect={false}
          data={exerciseIds.map((id) => ({ value: String(id), label: catalog.find((e) => e.id === id)?.name ?? `#${id}` }))}
          value={selectedId}
          onChange={setChosen}
          w={320}
          maw="100%"
        />
        {newButton}
      </Group>

      <EvaluationChart title={chartTitle} unit={unit} points={points} />
      <EvaluationTable rows={rows} recordIds={recordIds} />
      {modal}
    </Stack>
  );
}

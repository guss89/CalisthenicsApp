import { Alert, Anchor, Badge, Button, Group, Modal, NumberInput, Select, Stack, Text, Title } from '@mantine/core';
import type { RoutineExercise, RoutineExerciseRequest } from '@calisthenics/shared';
import { useCallback, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { bodyRegionsApi, exercisesApi, typeRoutinesApi } from '../api/catalogs';
import { errorMessage } from '../api/http';
import { routineExercisesApi, routinesApi } from '../api/routines';
import { useAuth } from '../auth/useAuth';
import { ConfirmDeleteModal } from '../components/common/ConfirmDeleteModal';
import { DataState } from '../components/common/DataState';
import { ResponsiveList } from '../components/common/ResponsiveList';
import { useLoad } from '../hooks/useLoad';
import { colorTokens } from '../theme';

// Paleta de regiones: color fijo por id, con los tokens de la paleta aprobada (docs/diseno-frontend/01).
const REGION_COLORS = [colorTokens.primary, colorTokens.accent, colorTokens.warning, colorTokens.danger, colorTokens.neutral, colorTokens.success];

export function RoutineDetailPage() {
  const { id } = useParams();
  const routineId = Number(id);
  const { session } = useAuth();
  const { t } = useTranslation();
  const token = session?.token ?? '';

  const load = useCallback(async () => {
    const [routines, regions, exercises, routineExercises, types] = await Promise.all([
      routinesApi.list(token),
      bodyRegionsApi.list(token),
      exercisesApi.list(token),
      routineExercisesApi.list(token),
      typeRoutinesApi.list(token),
    ]);
    return { routines, regions, exercises, routineExercises, types };
  }, [token]);
  const { data, error, loading, reload } = useLoad(load);

  const [addOpen, setAddOpen] = useState(false);
  const [toDelete, setToDelete] = useState<RoutineExercise | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const routine = data?.routines.find((r) => r.id === routineId) ?? null;

  if (data !== null && routine === null) {
    return (
      <Stack>
        <Alert color={colorTokens.warning}>{t('routines.notFound')}</Alert>
        <Anchor component={Link} to="/rutinas" size="sm">
          {t('routines.back')}
        </Anchor>
      </Stack>
    );
  }

  // Orden provisional: id ascendente. La API no tiene campo de orden.
  const rows = (data?.routineExercises ?? []).filter((re) => re.routineId === routineId).sort((a, b) => a.id - b.id);
  const exerciseName = (exerciseId: number) => data?.exercises.find((e) => e.id === exerciseId)?.name ?? '—';
  const region = (regionId: number) => data?.regions.find((r) => r.id === regionId);

  async function handleDelete() {
    if (!toDelete) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      await routineExercisesApi.remove(token, toDelete.id);
      setToDelete(null);
      reload();
    } catch (err) {
      setToDelete(null);
      setActionError(errorMessage(err, t('routines.rowDeleteError')));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Stack>
      <Anchor component={Link} to="/rutinas" size="sm">
        {t('routines.back')}
      </Anchor>

      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('routines.loadError')) : null}
        onRetry={reload}
        isEmpty={false}
        emptyMessage=""
      >
        {routine && data && (
          <Stack>
            <Group justify="space-between" wrap="wrap">
              <Stack gap={2}>
                <Title order={2}>{routine.name}</Title>
                <Text c="dimmed">{data.types.find((type) => type.id === routine.typeRoutineId)?.name ?? '—'}</Text>
              </Stack>
              <Button onClick={() => setAddOpen(true)}>{t('routines.addExercise')}</Button>
            </Group>

            <Text size="sm" c="dimmed">
              {t('routines.reorderPending')}
            </Text>

            {actionError && <Alert color={colorTokens.danger}>{actionError}</Alert>}

            {rows.length === 0 ? (
              <Text c="dimmed">{t('routines.noExercises')}</Text>
            ) : (
              <ResponsiveList
                items={rows}
                getKey={(row) => row.id}
                columns={[
                  { key: 'order', header: t('routines.colOrder'), cell: (row) => rows.indexOf(row) + 1 },
                  { key: 'exercise', header: t('routines.colExercise'), cell: (row) => exerciseName(row.exerciseId) },
                  {
                    key: 'region',
                    header: t('routines.colRegion'),
                    cell: (row) => {
                      const r = region(row.bodyRegionId);
                      return r ? <Badge color={REGION_COLORS[r.id % REGION_COLORS.length]} variant="light">{r.name}</Badge> : '—';
                    },
                  },
                  { key: 'sets', header: t('routines.colSets'), align: 'right', cell: (row) => row.sets },
                  { key: 'reps', header: t('routines.colReps'), align: 'right', cell: (row) => row.reps },
                  { key: 'rest', header: t('routines.colRest'), align: 'right', cell: (row) => t('routines.restValue', { seconds: row.restSeconds }) },
                  {
                    key: 'actions',
                    header: t('common.delete'),
                    cell: (row) => (
                      <Button size="xs" variant="light" color={colorTokens.danger} onClick={() => setToDelete(row)}>
                        {t('common.delete')}
                      </Button>
                    ),
                  },
                ]}
                card={(row) => (
                  <Stack gap="xs">
                    <Text fw={500}>
                      {rows.indexOf(row) + 1}. {exerciseName(row.exerciseId)}
                    </Text>
                    <Text size="sm">
                      {t('routines.summary', { sets: row.sets, reps: row.reps, rest: row.restSeconds })}
                    </Text>
                    <Button size="xs" variant="light" color={colorTokens.danger} onClick={() => setToDelete(row)}>
                      {t('common.delete')}
                    </Button>
                  </Stack>
                )}
              />
            )}

            {addOpen && (
              <AddExerciseModal
                routineId={routineId}
                exercises={data.exercises.map((e) => ({ value: String(e.id), label: e.name }))}
                regions={data.regions.map((r) => ({ value: String(r.id), label: r.name }))}
                save={(body) => routineExercisesApi.create(token, body).then(() => undefined)}
                onClose={() => setAddOpen(false)}
                onSaved={() => {
                  setAddOpen(false);
                  reload();
                }}
              />
            )}

            <ConfirmDeleteModal
              opened={toDelete !== null}
              title={t('routines.rowDeleteTitle')}
              message={toDelete ? t('routines.rowDeleteConfirm', { name: exerciseName(toDelete.exerciseId) }) : ''}
              loading={deleting}
              onConfirm={handleDelete}
              onClose={() => setToDelete(null)}
            />
          </Stack>
        )}
      </DataState>
    </Stack>
  );
}

function AddExerciseModal(props: {
  routineId: number;
  exercises: { value: string; label: string }[];
  regions: { value: string; label: string }[];
  save: (body: RoutineExerciseRequest) => Promise<void>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { routineId, exercises, regions, save, onClose, onSaved } = props;
  const { t } = useTranslation();
  const [exerciseId, setExerciseId] = useState<string | null>(null);
  const [regionId, setRegionId] = useState<string | null>(null);
  const [sets, setSets] = useState<number | string>(3);
  const [reps, setReps] = useState<number | string>(10);
  const [rest, setRest] = useState<number | string>(90);
  const [errors, setErrors] = useState<Partial<Record<'exercise' | 'region' | 'sets' | 'reps' | 'rest', string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Los números no pueden ser negativos ni decimales: la API los acepta sin validar.
  const valid = (value: number | string) => typeof value === 'number' && Number.isInteger(value) && value >= 0;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: typeof errors = {};
    if (!exerciseId) {
      next.exercise = t('routines.exerciseRequired');
    }
    if (!regionId) {
      next.region = t('routines.regionRequired');
    }
    if (!valid(sets)) {
      next.sets = t('routines.integerRange');
    }
    if (!valid(reps)) {
      next.reps = t('routines.integerRange');
    }
    if (!valid(rest)) {
      next.rest = t('routines.integerRange');
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !exerciseId || !regionId || typeof sets !== 'number' || typeof reps !== 'number' || typeof rest !== 'number') {
      return;
    }
    setSubmitError(null);
    setSubmitting(true);
    try {
      await save({
        routineId,
        exerciseId: Number(exerciseId),
        bodyRegionId: Number(regionId),
        sets,
        reps,
        restSeconds: rest,
      });
      onSaved();
    } catch (err) {
      setSubmitError(errorMessage(err, t('routines.rowSaveError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={t('routines.addExercise')} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          {submitError && <Alert color={colorTokens.danger}>{submitError}</Alert>}
          <Select label={t('routines.colExercise')} required searchable data={exercises} value={exerciseId} onChange={setExerciseId} error={errors.exercise} />
          <Select label={t('routines.colRegion')} required searchable data={regions} value={regionId} onChange={setRegionId} error={errors.region} />
          <NumberInput label={t('routines.colSets')} min={0} allowDecimal={false} value={sets} onChange={setSets} error={errors.sets} />
          <NumberInput label={t('routines.colReps')} min={0} allowDecimal={false} value={reps} onChange={setReps} error={errors.reps} />
          <NumberInput label={t('routines.restLabel')} min={0} allowDecimal={false} value={rest} onChange={setRest} error={errors.rest} />
          <Group justify="flex-end">
            <Button variant="default" onClick={onClose} disabled={submitting}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={submitting}>
              {t('common.save')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

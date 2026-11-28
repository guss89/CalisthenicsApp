import { Alert, Anchor, Button, Group, Modal, Select, Stack, TextInput, Title, Tooltip, Text } from '@mantine/core';
import type { Routine, RoutineRequest } from '@calisthenics/shared';
import { useCallback, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { typeRoutinesApi } from '../api/catalogs';
import { errorMessage } from '../api/http';
import { clientRoutinesApi, routineExercisesApi, routinesApi } from '../api/routines';
import { useAuth } from '../auth/useAuth';
import { ConfirmDeleteModal } from '../components/common/ConfirmDeleteModal';
import { DataState } from '../components/common/DataState';
import { ResponsiveList } from '../components/common/ResponsiveList';
import { useLoad } from '../hooks/useLoad';
import { colorTokens } from '../theme';

// ADMIN y COACH crean y editan rutinas (docs/diseno-frontend/02 §COACH).
export function RoutinesPage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const token = session?.token ?? '';

  const load = useCallback(async () => {
    const [routines, types, clientRoutines, routineExercises] = await Promise.all([
      routinesApi.list(token),
      typeRoutinesApi.list(token),
      clientRoutinesApi.list(token),
      routineExercisesApi.list(token),
    ]);
    return { routines, types, clientRoutines, routineExercises };
  }, [token]);
  const { data, error, loading, reload } = useLoad(load);

  const [modal, setModal] = useState<{ routine: Routine | null } | null>(null);
  const [toDelete, setToDelete] = useState<Routine | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const typeName = (id: number) => data?.types.find((type) => type.id === id)?.name ?? '—';
  // Una rutina con asignaciones o ejercicios no se puede borrar: se bloquea antes de llamar a la API.
  const exerciseCount = (routine: Routine) =>
    data?.routineExercises.filter((re) => re.routineId === routine.id).length ?? 0;
  const dependents = (routine: Routine) =>
    (data?.clientRoutines.filter((c) => c.routineId === routine.id).length ?? 0) +
    (data?.routineExercises.filter((re) => re.routineId === routine.id).length ?? 0);

  async function handleDelete() {
    if (!toDelete) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      await routinesApi.remove(token, toDelete.id);
      setToDelete(null);
      reload();
    } catch (err) {
      // Se cierra el modal para que el motivo del error sea visible en la página.
      setToDelete(null);
      setActionError(errorMessage(err, t('routines.deleteError')));
    } finally {
      setDeleting(false);
    }
  }

  function actionsFor(routine: Routine) {
    const count = dependents(routine);
    const blocked = count > 0;
    return (
      <Group gap="xs">
        <Anchor component={Link} to={`/rutinas/${routine.id}`} size="sm">
          {t('routines.open')}
        </Anchor>
        <Button size="xs" variant="light" onClick={() => setModal({ routine })}>
          {t('common.edit')}
        </Button>
        <Tooltip label={t('routines.blockedBy', { count })} disabled={!blocked} multiline w={240} withArrow>
          <span>
            <Button size="xs" variant="light" color={colorTokens.danger} disabled={blocked} onClick={() => setToDelete(routine)}>
              {t('common.delete')}
            </Button>
          </span>
        </Tooltip>
      </Group>
    );
  }

  return (
    <Stack>
      <Group justify="space-between" wrap="wrap">
        <Title order={2}>{t('routines.title')}</Title>
        <Button onClick={() => setModal({ routine: null })} disabled={!data}>
          {t('routines.newRoutine')}
        </Button>
      </Group>

      {actionError && <Alert color={colorTokens.danger}>{actionError}</Alert>}

      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('routines.loadError')) : null}
        onRetry={reload}
        isEmpty={data !== null && data.routines.length === 0}
        emptyMessage={t('routines.empty')}
        emptyAction={<Button onClick={() => setModal({ routine: null })}>{t('routines.newRoutine')}</Button>}
      >
        {data && (
          <ResponsiveList
            items={data.routines}
            getKey={(routine) => routine.id}
            columns={[
              { key: 'name', header: t('routines.colName'), cell: (r) => r.name },
              { key: 'type', header: t('routines.colType'), cell: (r) => typeName(r.typeRoutineId) },
              { key: 'exercises', header: t('routines.colExercises'), align: 'right', cell: exerciseCount },
              { key: 'actions', header: t('routines.colActions'), cell: actionsFor },
            ]}
            card={(r) => (
              <Stack gap="xs">
                <Text fw={500}>{r.name}</Text>
                <Text size="sm" c="dimmed">
                  {typeName(r.typeRoutineId)} · {t('routines.exerciseCount', { count: exerciseCount(r) })}
                </Text>
                {actionsFor(r)}
              </Stack>
            )}
          />
        )}
      </DataState>

      {modal && data && (
        <RoutineFormModal
          routine={modal.routine}
          types={data.types.map((type) => ({ value: String(type.id), label: type.name }))}
          save={async (body) => {
            if (modal.routine) {
              await routinesApi.update(token, modal.routine.id, body);
            } else {
              await routinesApi.create(token, body);
            }
          }}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            reload();
          }}
        />
      )}

      <ConfirmDeleteModal
        opened={toDelete !== null}
        title={t('routines.deleteTitle')}
        message={toDelete ? t('routines.deleteConfirm', { name: toDelete.name }) : ''}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </Stack>
  );
}

function RoutineFormModal(props: {
  routine: Routine | null;
  types: { value: string; label: string }[];
  save: (body: RoutineRequest) => Promise<void>;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { routine, types, save, onClose, onSaved } = props;
  const { t } = useTranslation();
  const [name, setName] = useState(routine?.name ?? '');
  const [typeId, setTypeId] = useState<string | null>(routine ? String(routine.typeRoutineId) : null);
  const [errors, setErrors] = useState<{ name?: string; type?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: { name?: string; type?: string } = {};
    if (name.trim() === '') {
      next.name = t('routines.nameRequired');
    }
    if (!typeId) {
      next.type = t('routines.typeRequired');
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !typeId) {
      return;
    }
    setSubmitError(null);
    setSubmitting(true);
    try {
      await save({ name: name.trim(), typeRoutineId: Number(typeId) });
      onSaved();
    } catch (err) {
      setSubmitError(errorMessage(err, t('routines.saveError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={routine ? t('routines.titleEdit') : t('routines.titleNew')} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          {submitError && <Alert color={colorTokens.danger}>{submitError}</Alert>}
          <TextInput label={t('routines.name')} required value={name} onChange={(e) => setName(e.currentTarget.value)} error={errors.name} />
          <Select label={t('routines.type')} required searchable data={types} value={typeId} onChange={setTypeId} error={errors.type} />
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

import { Alert, Badge, Button, Group, Select, Stack, Tabs, Text, Title, Tooltip } from '@mantine/core';
import type {
  BodyRegion,
  Exercise,
  ExerciseCategory,
  ExerciseRequest,
  NameRequest,
  RoutineExercise,
  Routine,
  TypeRoutine,
} from '@calisthenics/shared';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { bodyRegionsApi, exerciseCategoriesApi, exercisesApi, typeRoutinesApi } from '../api/catalogs';
import { errorMessage } from '../api/http';
import { routineExercisesApi, routinesApi } from '../api/routines';
import { useAuth } from '../auth/useAuth';
import { ConfirmDeleteModal } from '../components/common/ConfirmDeleteModal';
import { DataState } from '../components/common/DataState';
import { ResponsiveList } from '../components/common/ResponsiveList';
import { ExerciseFormModal } from '../components/catalogs/ExerciseFormModal';
import { NameFormModal } from '../components/catalogs/NameFormModal';
import { useLoad } from '../hooks/useLoad';
import { colorTokens } from '../theme';

interface NamedItem {
  id: number;
  name: string;
}

interface NameApi<T> {
  create: (token: string, body: NameRequest) => Promise<T>;
  update: (token: string, id: number, body: NameRequest) => Promise<T>;
  remove: (token: string, id: number) => Promise<void>;
}

// Una pestaña de catálogo de solo nombre (regiones, categorías, tipos de rutina).
function NamePanel<T extends NamedItem>(props: {
  token: string;
  canEdit: boolean;
  items: T[];
  // Cuántos elementos dependen de este (ejercicios por categoría, rutinas por tipo, etc.).
  usage: (item: T) => number;
  titles: { create: string; edit: string };
  api: NameApi<T>;
  onChanged: () => void;
}) {
  const { token, canEdit, items, usage, titles, api, onChanged } = props;
  const { t } = useTranslation();
  const [modal, setModal] = useState<{ item: T | null } | null>(null);
  const [toDelete, setToDelete] = useState<T | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  async function handleDelete() {
    if (!toDelete) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      await api.remove(token, toDelete.id);
      setToDelete(null);
      onChanged();
    } catch (err) {
      setToDelete(null);
      setActionError(errorMessage(err, t('catalogs.deleteError')));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Stack>
      <Group justify="space-between">
        <Text size="sm" c="dimmed">
          {t('catalogs.count', { count: items.length })}
        </Text>
        {canEdit && <Button onClick={() => setModal({ item: null })}>{t('catalogs.newItem')}</Button>}
      </Group>

      {actionError && <Alert color={colorTokens.danger}>{actionError}</Alert>}

      {items.length === 0 ? (
        <Text c="dimmed">{t('catalogs.empty')}</Text>
      ) : (
        <ResponsiveList
          items={items}
          getKey={(item) => item.id}
          columns={[
            { key: 'name', header: t('catalogs.colName'), cell: (item) => item.name },
            // Solo ADMIN ve la columna de acciones: COACH solo consulta.
            ...(canEdit ? [{ key: 'actions', header: t('catalogs.colActions'), cell: actionsFor }] : []),
          ]}
          card={(item) => (
            <Stack gap="xs">
              <Text fw={500}>{item.name}</Text>
              {canEdit && actionsFor(item)}
            </Stack>
          )}
        />
      )}

      {modal && (
        <NameFormModal
          title={modal.item ? titles.edit : titles.create}
          label={t('catalogs.colName')}
          initialName={modal.item?.name ?? null}
          save={async (name) => {
            if (modal.item) {
              await api.update(token, modal.item.id, { name });
            } else {
              await api.create(token, { name });
            }
          }}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            onChanged();
          }}
        />
      )}

      <ConfirmDeleteModal
        opened={toDelete !== null}
        title={t('catalogs.deleteTitle')}
        message={toDelete ? t('catalogs.deleteConfirm', { name: toDelete.name }) : ''}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </Stack>
  );

  function actionsFor(item: T) {
    const dependents = usage(item);
    const blocked = dependents > 0;
    return (
      <Group gap="xs">
        <Button size="xs" variant="light" onClick={() => setModal({ item })}>
          {t('common.edit')}
        </Button>
        <Tooltip label={t('catalogs.blockedBy', { count: dependents })} disabled={!blocked} multiline w={240} withArrow>
          <span>
            <Button
              size="xs"
              variant="light"
              color={colorTokens.danger}
              disabled={blocked}
              onClick={() => setToDelete(item)}
            >
              {t('common.delete')}
            </Button>
          </span>
        </Tooltip>
      </Group>
    );
  }
}

export function CatalogsPage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const token = session?.token ?? '';
  // Decisión por defecto (docs/diseno-frontend/05 §5.1): ADMIN edita, COACH solo consulta.
  const canEdit = session?.role === 'ADMIN';

  const load = useCallback(async () => {
    const [regions, categories, exercises, types, routines, routineExercises] = await Promise.all([
      bodyRegionsApi.list(token),
      exerciseCategoriesApi.list(token),
      exercisesApi.list(token),
      typeRoutinesApi.list(token),
      routinesApi.list(token),
      routineExercisesApi.list(token),
    ]);
    return { regions, categories, exercises, types, routines, routineExercises };
  }, [token]);
  const { data, error, loading, reload } = useLoad(load);
  const [tab, setTab] = useState<string | null>('regions');
  const [exerciseCategory, setExerciseCategory] = useState<string | null>(null);

  return (
    <Stack>
      <Title order={2}>{t('catalogs.title')}</Title>
      {!canEdit && <Text size="sm" c="dimmed">{t('catalogs.readOnly')}</Text>}

      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('catalogs.loadError')) : null}
        onRetry={reload}
        isEmpty={false}
        emptyMessage=""
      >
        {data && (
          <Tabs value={tab} onChange={setTab}>
            <Tabs.List>
              <Tabs.Tab value="regions">{t('catalogs.tabRegions')}</Tabs.Tab>
              <Tabs.Tab value="categories">{t('catalogs.tabCategories')}</Tabs.Tab>
              <Tabs.Tab value="exercises">{t('catalogs.tabExercises')}</Tabs.Tab>
              <Tabs.Tab value="types">{t('catalogs.tabTypes')}</Tabs.Tab>
            </Tabs.List>

            <Tabs.Panel value="regions" pt="md">
              <NamePanel<BodyRegion>
                token={token}
                canEdit={canEdit}
                items={data.regions}
                usage={(region) => data.routineExercises.filter((re: RoutineExercise) => re.bodyRegionId === region.id).length}
                titles={{ create: t('catalogs.newRegion'), edit: t('catalogs.editRegion') }}
                api={bodyRegionsApi}
                onChanged={reload}
              />
            </Tabs.Panel>

            <Tabs.Panel value="categories" pt="md">
              <NamePanel<ExerciseCategory>
                token={token}
                canEdit={canEdit}
                items={data.categories}
                usage={(category) => data.exercises.filter((e: Exercise) => e.exerciseCategoryId === category.id).length}
                titles={{ create: t('catalogs.newCategory'), edit: t('catalogs.editCategory') }}
                api={exerciseCategoriesApi}
                onChanged={reload}
              />
            </Tabs.Panel>

            <Tabs.Panel value="exercises" pt="md">
              <ExercisesPanel
                token={token}
                canEdit={canEdit}
                exercises={data.exercises}
                categories={data.categories}
                routineExercises={data.routineExercises}
                category={exerciseCategory}
                setCategory={setExerciseCategory}
                onChanged={reload}
              />
            </Tabs.Panel>

            <Tabs.Panel value="types" pt="md">
              <NamePanel<TypeRoutine>
                token={token}
                canEdit={canEdit}
                items={data.types}
                usage={(type) => data.routines.filter((r: Routine) => r.typeRoutineId === type.id).length}
                titles={{ create: t('catalogs.newType'), edit: t('catalogs.editType') }}
                api={typeRoutinesApi}
                onChanged={reload}
              />
            </Tabs.Panel>
          </Tabs>
        )}
      </DataState>
    </Stack>
  );
}

function ExercisesPanel(props: {
  token: string;
  canEdit: boolean;
  exercises: Exercise[];
  categories: ExerciseCategory[];
  routineExercises: RoutineExercise[];
  category: string | null;
  setCategory: (value: string | null) => void;
  onChanged: () => void;
}) {
  const { token, canEdit, exercises, categories, routineExercises, category, setCategory, onChanged } = props;
  const { t } = useTranslation();
  const [modal, setModal] = useState<{ exercise: Exercise | null } | null>(null);
  const [toDelete, setToDelete] = useState<Exercise | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const categoryName = (id: number) => categories.find((c) => c.id === id)?.name ?? '—';
  const visible = category ? exercises.filter((e) => String(e.exerciseCategoryId) === category) : exercises;
  const usage = (exercise: Exercise) => routineExercises.filter((re) => re.exerciseId === exercise.id).length;

  async function handleDelete() {
    if (!toDelete) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      await exercisesApi.remove(token, toDelete.id);
      setToDelete(null);
      onChanged();
    } catch (err) {
      setToDelete(null);
      setActionError(errorMessage(err, t('catalogs.deleteError')));
    } finally {
      setDeleting(false);
    }
  }

  function actionsFor(exercise: Exercise) {
    const dependents = usage(exercise);
    const blocked = dependents > 0;
    return (
      <Group gap="xs">
        <Button size="xs" variant="light" onClick={() => setModal({ exercise })}>
          {t('common.edit')}
        </Button>
        <Tooltip label={t('catalogs.blockedBy', { count: dependents })} disabled={!blocked} multiline w={240} withArrow>
          <span>
            <Button size="xs" variant="light" color={colorTokens.danger} disabled={blocked} onClick={() => setToDelete(exercise)}>
              {t('common.delete')}
            </Button>
          </span>
        </Tooltip>
      </Group>
    );
  }

  return (
    <Stack>
      <Group justify="space-between" align="flex-end" wrap="wrap">
        <Select
          label={t('catalogs.filterCategory')}
          clearable
          searchable
          data={categories.map((c) => ({ value: String(c.id), label: c.name }))}
          value={category}
          onChange={setCategory}
          style={{ minWidth: 220 }}
        />
        {canEdit && <Button onClick={() => setModal({ exercise: null })}>{t('catalogs.newExercise')}</Button>}
      </Group>

      {actionError && <Alert color={colorTokens.danger}>{actionError}</Alert>}

      {visible.length === 0 ? (
        <Text c="dimmed">{t('catalogs.exercisesEmpty')}</Text>
      ) : (
        <ResponsiveList
          items={visible}
          getKey={(exercise) => exercise.id}
          columns={[
            { key: 'name', header: t('catalogs.colName'), cell: (e) => e.name },
            { key: 'category', header: t('catalogs.colCategory'), cell: (e) => <Badge variant="light">{categoryName(e.exerciseCategoryId)}</Badge> },
            { key: 'weighted', header: t('catalogs.colWeighted'), cell: (e) => (e.isWeighted ? t('catalogs.weightedYes') : t('catalogs.weightedNo')) },
            {
              key: 'description',
              header: t('catalogs.colDescription'),
              cell: (e) => (
                <Text size="sm" lineClamp={2} maw={320}>
                  {e.description ?? '—'}
                </Text>
              ),
            },
            // Solo ADMIN ve la columna de acciones: COACH solo consulta.
            ...(canEdit ? [{ key: 'actions', header: t('catalogs.colActions'), cell: actionsFor }] : []),
          ]}
          card={(e) => (
            <Stack gap="xs">
              <Text fw={500}>{e.name}</Text>
              <Badge variant="light">{categoryName(e.exerciseCategoryId)}</Badge>
              <Text size="sm">{e.isWeighted ? t('catalogs.weightedYes') : t('catalogs.weightedNo')}</Text>
              {canEdit && actionsFor(e)}
            </Stack>
          )}
        />
      )}

      {modal && (
        <ExerciseFormModal
          categories={categories}
          exercise={modal.exercise}
          save={async (body: ExerciseRequest) => {
            if (modal.exercise) {
              await exercisesApi.update(token, modal.exercise.id, body);
            } else {
              await exercisesApi.create(token, body);
            }
          }}
          onClose={() => setModal(null)}
          onSaved={() => {
            setModal(null);
            onChanged();
          }}
        />
      )}

      <ConfirmDeleteModal
        opened={toDelete !== null}
        title={t('catalogs.deleteTitle')}
        message={toDelete ? t('catalogs.deleteConfirm', { name: toDelete.name }) : ''}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </Stack>
  );
}

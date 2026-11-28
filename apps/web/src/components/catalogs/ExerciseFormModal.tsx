import { Alert, Button, Group, Modal, Select, Stack, Switch, Textarea, TextInput } from '@mantine/core';
import type { Exercise, ExerciseCategory, ExerciseRequest } from '@calisthenics/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '../../api/http';
import { colorTokens } from '../../theme';

interface ExerciseFormModalProps {
  categories: ExerciseCategory[];
  exercise: Exercise | null;
  save: (body: ExerciseRequest) => Promise<void>;
  onClose: () => void;
  onSaved: () => void;
}

export function ExerciseFormModal({ categories, exercise, save, onClose, onSaved }: ExerciseFormModalProps) {
  const { t } = useTranslation();
  const [name, setName] = useState(exercise?.name ?? '');
  const [description, setDescription] = useState(exercise?.description ?? '');
  const [weighted, setWeighted] = useState(exercise?.isWeighted ?? false);
  const [categoryId, setCategoryId] = useState<string | null>(exercise ? String(exercise.exerciseCategoryId) : null);
  const [errors, setErrors] = useState<{ name?: string; category?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const categoryOptions = categories.map((category) => ({ value: String(category.id), label: category.name }));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: { name?: string; category?: string } = {};
    if (name.trim() === '') {
      next.name = t('catalogs.nameRequired');
    }
    if (!categoryId) {
      next.category = t('catalogs.categoryRequired');
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !categoryId) {
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    try {
      await save({
        name: name.trim(),
        description: description.trim() || null,
        weighted,
        exerciseCategoryId: Number(categoryId),
      });
      onSaved();
    } catch (err) {
      setSubmitError(errorMessage(err, t('catalogs.saveError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={exercise ? t('catalogs.exerciseEdit') : t('catalogs.exerciseNew')} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          {submitError && <Alert color={colorTokens.danger}>{submitError}</Alert>}
          <TextInput
            label={t('catalogs.colName')}
            required
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            error={errors.name}
          />
          <Select
            label={t('catalogs.colCategory')}
            required
            searchable
            data={categoryOptions}
            value={categoryId}
            onChange={setCategoryId}
            error={errors.category}
          />
          <Textarea
            label={t('catalogs.colDescription')}
            value={description}
            onChange={(event) => setDescription(event.currentTarget.value)}
          />
          <Switch
            label={t('catalogs.weightedLabel')}
            checked={weighted}
            onChange={(event) => setWeighted(event.currentTarget.checked)}
          />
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

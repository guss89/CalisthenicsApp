import { Alert, Button, Group, Modal, NumberInput, Select, Stack, Textarea } from '@mantine/core';
import type { Exercise, EvaluationRequest } from '@calisthenics/shared';
import { DateInput } from '@mantine/dates';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { evaluationsApi } from '../../api/evaluations';
import { errorMessage } from '../../api/http';
import { colorTokens } from '../../theme';
import { todayIso } from '../../utils/dates';

// Columna maxWeight DECIMAL(6,2) en la base de datos.
const MAX_WEIGHT = 9999.99;

type NumericInput = number | string;
type FormErrors = Partial<Record<'exercise' | 'date' | 'reps' | 'weight', string>>;

interface EvaluationFormModalProps {
  token: string;
  userId: number;
  exercises: Exercise[];
  presetExerciseId?: number;
  onClose: () => void;
  onSaved: () => void;
}

// Solo ADMIN puede crear evaluaciones (SecurityConfig); la pantalla oculta el botón a los demás roles.
export function EvaluationFormModal({ token, userId, exercises, presetExerciseId, onClose, onSaved }: EvaluationFormModalProps) {
  const { t } = useTranslation();
  const [exerciseId, setExerciseId] = useState<string | null>(presetExerciseId !== undefined ? String(presetExerciseId) : null);
  const [registerDate, setRegisterDate] = useState<string | null>(todayIso());
  const [maxReps, setMaxReps] = useState<NumericInput>('');
  const [maxWeight, setMaxWeight] = useState<NumericInput>('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const toNumberOrNull = (value: NumericInput): number | null => (value === '' ? null : Number(value));

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reps = toNumberOrNull(maxReps);
    const weight = toNumberOrNull(maxWeight);
    const next: FormErrors = {};
    if (!exerciseId) {
      next.exercise = t('evaluations.exerciseRequired');
    }
    if (!registerDate) {
      next.date = t('evaluations.dateRequired');
    }
    // Al menos una marca; la otra puede quedar vacía.
    if (reps === null && weight === null) {
      next.reps = t('evaluations.valueRequired');
    } else if (reps !== null && (!Number.isInteger(reps) || reps < 0)) {
      next.reps = t('evaluations.repsInvalid');
    }
    if (weight !== null && (weight < 0 || weight > MAX_WEIGHT)) {
      next.weight = t('evaluations.weightInvalid', { max: MAX_WEIGHT });
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !exerciseId || !registerDate) {
      return;
    }

    const body: EvaluationRequest = {
      userId,
      exerciseId: Number(exerciseId),
      registerDate,
      maxReps: reps,
      maxWeight: weight,
      notes: notes.trim() === '' ? null : notes.trim(),
    };
    setSubmitError(null);
    setSubmitting(true);
    try {
      await evaluationsApi.create(token, body);
      onSaved();
    } catch (error) {
      setSubmitError(errorMessage(error, t('evaluations.saveError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal
      opened
      onClose={onClose}
      title={t('evaluations.newEvaluation')}
      centered
      closeOnEscape={!submitting}
      withCloseButton={!submitting}
    >
      <form onSubmit={handleSubmit}>
        <Stack>
          {submitError && <Alert color={colorTokens.danger}>{submitError}</Alert>}
          <Select
            label={t('evaluations.exercise')}
            required
            searchable
            data={exercises.map((e) => ({ value: String(e.id), label: e.name }))}
            value={exerciseId}
            onChange={setExerciseId}
            error={errors.exercise}
          />
          <DateInput
            label={t('evaluations.colDate')}
            required
            valueFormat="YYYY-MM-DD"
            maxDate={todayIso()}
            value={registerDate}
            onChange={setRegisterDate}
            error={errors.date}
          />
          <NumberInput
            label={t('evaluations.maxReps')}
            min={0}
            allowDecimal={false}
            value={maxReps}
            onChange={setMaxReps}
            error={errors.reps}
          />
          <NumberInput
            label={t('evaluations.maxWeight')}
            min={0}
            max={MAX_WEIGHT}
            decimalScale={2}
            value={maxWeight}
            onChange={setMaxWeight}
            error={errors.weight}
          />
          <Textarea label={t('evaluations.notes')} value={notes} onChange={(e) => setNotes(e.currentTarget.value)} autosize minRows={2} />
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

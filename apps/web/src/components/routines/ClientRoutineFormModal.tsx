import { Alert, Button, Group, Modal, Select, Stack, Switch, Textarea } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import type { ClientRoutineRequest } from '@calisthenics/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { errorMessage } from '../../api/http';
import { colorTokens } from '../../theme';
import { todayIso } from '../../utils/dates';

interface ClientRoutineFormModalProps {
  userId: number;
  routines: { value: string; label: string }[];
  // Si el cliente ya tiene una asignación activa: se avisa, pero la API no lo impide.
  hasActive: boolean;
  save: (body: ClientRoutineRequest) => Promise<void>;
  onClose: () => void;
  onSaved: () => void;
}

export function ClientRoutineFormModal({ userId, routines, hasActive, save, onClose, onSaved }: ClientRoutineFormModalProps) {
  const { t } = useTranslation();
  const [routineId, setRoutineId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(todayIso());
  const [endDate, setEndDate] = useState('');
  const [observations, setObservations] = useState('');
  const [active, setActive] = useState(true);
  const [errors, setErrors] = useState<{ routine?: string; start?: string; end?: string }>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const next: { routine?: string; start?: string; end?: string } = {};
    if (!routineId) {
      next.routine = t('clientRoutines.routineRequired');
    }
    if (!startDate) {
      next.start = t('clientRoutines.startRequired');
    }
    // La API no valida el orden de fechas: se valida aquí.
    if (endDate && startDate && endDate <= startDate) {
      next.end = t('clientRoutines.endAfterStart');
    }
    setErrors(next);
    if (Object.keys(next).length > 0 || !routineId) {
      return;
    }

    setSubmitError(null);
    setSubmitting(true);
    try {
      await save({
        userId,
        routineId: Number(routineId),
        startDate,
        endDate: endDate || null,
        observations: observations.trim() || null,
        active,
      });
      onSaved();
    } catch (err) {
      setSubmitError(errorMessage(err, t('clientRoutines.saveError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={t('clientRoutines.assignTitle')} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          {hasActive && <Alert color={colorTokens.warning}>{t('clientRoutines.activeWarning')}</Alert>}
          {submitError && <Alert color={colorTokens.danger}>{submitError}</Alert>}

          <Select
            label={t('clientRoutines.routine')}
            required
            searchable
            data={routines}
            value={routineId}
            onChange={setRoutineId}
            error={errors.routine}
          />
          <DateInput
            label={t('clientRoutines.startDate')}
            valueFormat="YYYY-MM-DD"
            required
            value={startDate || null}
            onChange={(value) => setStartDate(value ?? '')}
            error={errors.start}
          />
          <DateInput
            label={t('clientRoutines.endDate')}
            description={t('clientRoutines.endOptional')}
            valueFormat="YYYY-MM-DD"
            value={endDate || null}
            onChange={(value) => setEndDate(value ?? '')}
            error={errors.end}
          />
          <Textarea
            label={t('clientRoutines.observations')}
            value={observations}
            onChange={(event) => setObservations(event.currentTarget.value)}
          />
          <Switch label={t('clientRoutines.activeLabel')} checked={active} onChange={(event) => setActive(event.currentTarget.checked)} />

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

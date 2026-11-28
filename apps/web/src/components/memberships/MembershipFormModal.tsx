import { Alert, Button, Group, Modal, Select, Stack, Stepper, Text } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import type { ClientMembership, MembershipPlan } from '@calisthenics/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { createMembership } from '../../api/clientMemberships';
import { errorMessage } from '../../api/http';
import { useLanguage } from '../../i18n/useLanguage';
import { DEFAULT_CURRENCY, formatCurrency } from '../../config/currency';
import { formatDate, membershipEndDate, todayIso } from '../../utils/dates';
import { colorTokens } from '../../theme';

export interface SelectOption {
  value: string;
  label: string;
}

interface MembershipFormModalProps {
  token: string;
  // Valor = userId del cliente.
  clientOptions: SelectOption[];
  plans: MembershipPlan[];
  // Membresías ya cargadas: sirven para avisar antes de enviar si el cliente tiene una ACTIVE.
  memberships?: ClientMembership[];
  // Si se indica, el cliente viene fijado (alta desde el detalle del cliente).
  presetUserId?: number;
  onClose: () => void;
  onSaved: () => void;
}

// Alta en dos pasos: cliente y plan, luego fecha de inicio y confirmación con la fecha de fin calculada.
export function MembershipFormModal({
  token,
  clientOptions,
  plans,
  memberships = [],
  presetUserId,
  onClose,
  onSaved,
}: MembershipFormModalProps) {
  const { t } = useTranslation();
  const language = useLanguage();

  const [step, setStep] = useState(0);
  const [userId, setUserId] = useState<string | null>(presetUserId !== undefined ? String(presetUserId) : null);
  const [planId, setPlanId] = useState<string | null>(null);
  const [startDate, setStartDate] = useState(todayIso());
  const [dateError, setDateError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const plan = plans.find((candidate) => String(candidate.id) === planId) ?? null;
  const endDate = plan && startDate ? membershipEndDate(startDate, plan.durationDays) : null;
  // La API rechaza una segunda membresía ACTIVE (400). Se avisa antes de llegar a enviar.
  const hasActive =
    userId !== null && memberships.some((m) => String(m.userId) === userId && m.status === 'ACTIVE');

  const planOptions: SelectOption[] = plans.map((candidate) => ({
    value: String(candidate.id),
    label: t('plans.optionLabel', {
      name: candidate.name,
      price: formatCurrency(candidate.price, DEFAULT_CURRENCY, language),
      days: candidate.durationDays,
    }),
  }));

  function goToDates() {
    setStep(1);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    // Protección extra: el envío solo es válido en el paso de fechas y sin membresía ACTIVE previa.
    if (step !== 1 || hasActive) {
      return;
    }
    if (!startDate) {
      setDateError(t('memberships.startRequired'));
      return;
    }
    if (!userId || !planId) {
      return;
    }

    setSubmitting(true);
    try {
      await createMembership(token, {
        userId: Number(userId),
        membershipPlanId: Number(planId),
        startDate,
      });
      onSaved();
    } catch (error) {
      // La API responde 400 si el cliente ya tiene una membresía ACTIVE: se muestra su mensaje.
      setSubmitError(errorMessage(error, t('memberships.saveError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={t('memberships.titleNew')} centered size="lg">
      <form onSubmit={handleSubmit}>
        <Stack>
          <Stepper active={step} allowNextStepsSelect={false} size="sm">
            <Stepper.Step label={t('memberships.stepClientPlan')} />
            <Stepper.Step label={t('memberships.stepDates')} />
          </Stepper>

          {submitError && <Alert color={colorTokens.danger}>{submitError}</Alert>}

          {step === 0 && (
            <Stack>
              {hasActive && <Alert color={colorTokens.warning}>{t('memberships.alreadyActive')}</Alert>}
              <Select
                label={t('memberships.client')}
                required
                searchable
                disabled={presetUserId !== undefined}
                data={clientOptions}
                value={userId}
                onChange={setUserId}
              />
              <Select
                label={t('memberships.plan')}
                required
                searchable
                data={planOptions}
                value={planId}
                onChange={setPlanId}
              />
            </Stack>
          )}

          {step === 1 && (
            <Stack>
              <DateInput
                label={t('memberships.startDate')}
                valueFormat="YYYY-MM-DD"
                required
                value={startDate || null}
                onChange={(value) => {
                  setStartDate(value ?? '');
                  setDateError(null);
                }}
                error={dateError}
              />
              {endDate && (
                <Text size="sm">
                  {t('memberships.endComputed', { date: formatDate(endDate, language) })}
                </Text>
              )}
            </Stack>
          )}

          <Group justify="space-between">
            <Button variant="default" onClick={onClose} disabled={submitting}>
              {t('common.cancel')}
            </Button>
            <Group>
              {step === 1 && (
                <Button variant="default" onClick={() => setStep(0)} disabled={submitting}>
                  {t('memberships.back')}
                </Button>
              )}
              {step === 0 && (
                <Button onClick={goToDates} disabled={!userId || !planId || hasActive}>
                  {t('memberships.next')}
                </Button>
              )}
              {step === 1 && (
                <Button type="submit" loading={submitting}>
                  {t('memberships.confirm')}
                </Button>
              )}
            </Group>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

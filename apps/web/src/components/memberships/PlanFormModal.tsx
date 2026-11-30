import { Alert, Button, Group, Modal, NumberInput, Select, Stack, Text, TextInput } from '@mantine/core';
import type { MembershipPlan, MembershipPlanRequest } from '@calisthenics/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { createPlan, updatePlan } from '../../api/membershipPlans';
import { errorMessage } from '../../api/http';
import { CURRENCIES, DEFAULT_CURRENCY, type Currency } from '../../config/currency';
import { colorTokens } from '../../theme';

// Reglas de la API (MembershipPlanRequest): name ≤ 100; price con @Digits(6, 2); durationDays > 0.
const MAX_NAME_LENGTH = 100;
const MAX_PRICE = 999999.99;
const DAYS_PER_MONTH = 30;

type PlanFormErrors = Partial<Record<'name' | 'price' | 'days', string>>;

interface PlanFormModalProps {
  token: string;
  plan: MembershipPlan | null;
  onClose: () => void;
  onSaved: () => void;
}

export function PlanFormModal({ token, plan, onClose, onSaved }: PlanFormModalProps) {
  const { t } = useTranslation();
  const isEdit = plan !== null;

  const [name, setName] = useState(plan?.name ?? '');
  const [price, setPrice] = useState<number | string>(plan?.price ?? '');
  const [days, setDays] = useState<number | string>(plan?.durationDays ?? '');
  const [currency, setCurrency] = useState<Currency>(plan?.currency ?? DEFAULT_CURRENCY);
  const [errors, setErrors] = useState<PlanFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const priceValue = typeof price === 'number' ? price : null;
  const daysValue = typeof days === 'number' ? days : null;

  function validate(): boolean {
    const next: PlanFormErrors = {};
    if (name.trim() === '' || name.trim().length > MAX_NAME_LENGTH) {
      next.name = t('plans.nameRange', { max: MAX_NAME_LENGTH });
    }
    if (priceValue === null || priceValue <= 0 || priceValue > MAX_PRICE) {
      next.price = t('plans.priceRange', { max: MAX_PRICE });
    }
    if (daysValue === null || !Number.isInteger(daysValue) || daysValue < 1) {
      next.days = t('plans.daysRange');
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    if (!validate() || priceValue === null || daysValue === null) {
      return;
    }

    const body: MembershipPlanRequest = { name: name.trim(), price: priceValue, durationDays: daysValue, currency };
    setSubmitting(true);
    try {
      if (plan) {
        await updatePlan(token, plan.id, body);
      } else {
        await createPlan(token, body);
      }
      onSaved();
    } catch (error) {
      setSubmitError(errorMessage(error, t('plans.saveError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={isEdit ? t('plans.titleEdit') : t('plans.titleNew')} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          {submitError && <Alert color={colorTokens.danger}>{submitError}</Alert>}

          <TextInput
            label={t('plans.name')}
            required
            maxLength={MAX_NAME_LENGTH}
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            error={errors.name}
          />

          <Select
            label={t('plans.currency')}
            required
            allowDeselect={false}
            data={CURRENCIES.map((value) => ({ value, label: value }))}
            value={currency}
            onChange={(value) => value && setCurrency(value as Currency)}
          />

          <NumberInput
            label={t('plans.price')}
            prefix="$ "
            required
            min={0}
            max={MAX_PRICE}
            decimalScale={2}
            value={price}
            onChange={setPrice}
            error={errors.price}
          />

          <NumberInput
            label={t('plans.durationDays')}
            required
            min={1}
            allowDecimal={false}
            value={days}
            onChange={setDays}
            error={errors.days}
          />
          {daysValue !== null && daysValue >= 1 && (
            <Text size="sm" c="dimmed">
              {t('plans.durationHint', { days: daysValue, months: Number((daysValue / DAYS_PER_MONTH).toFixed(1)) })}
            </Text>
          )}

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

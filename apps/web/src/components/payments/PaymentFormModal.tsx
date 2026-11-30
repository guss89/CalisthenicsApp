import { Alert, Button, Group, Modal, NumberInput, Select, Stack, Text, Textarea, TextInput } from '@mantine/core';
import type { ClientMembership, ClientPaymentRequest, PaymentStatus } from '@calisthenics/shared';
import { useMemo, useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { DateInput } from '@mantine/dates';
import { createPayment } from '../../api/clientPayments';
import { errorMessage } from '../../api/http';
import { todayIso } from '../../utils/dates';
import { colorTokens } from '../../theme';
import { CURRENCIES, DEFAULT_CURRENCY, type Currency } from '../../config/currency';
import type { SelectOption } from '../memberships/MembershipFormModal';

interface PaymentFormModalProps {
  token: string;
  // Valor = userId del cliente.
  clientOptions: SelectOption[];
  memberships: ClientMembership[];
  // Texto de cada membresía en el selector (plan y fechas).
  membershipLabelOf: (membership: ClientMembership) => string;
  // Moneda del plan de la membresía: el pago debe usar la misma (la API lo valida).
  currencyOfMembership: (membership: ClientMembership) => Currency;
  // Si se indica, el cliente viene fijado (alta desde el detalle del cliente).
  presetUserId?: number;
  onClose: () => void;
  onSaved: () => void;
}

const PAYMENT_STATUSES: PaymentStatus[] = ['PAID', 'PENDING'];

export function PaymentFormModal({
  token,
  clientOptions,
  memberships,
  membershipLabelOf,
  currencyOfMembership,
  presetUserId,
  onClose,
  onSaved,
}: PaymentFormModalProps) {
  const { t } = useTranslation();

  const [userId, setUserId] = useState<string | null>(presetUserId !== undefined ? String(presetUserId) : null);
  const [membershipId, setMembershipId] = useState<string | null>(null);
  const [amount, setAmount] = useState<number | string>('');
  const [currency, setCurrency] = useState<Currency>(DEFAULT_CURRENCY);
  const [paymentDate, setPaymentDate] = useState(todayIso());
  const [method, setMethod] = useState('');
  const [status, setStatus] = useState<PaymentStatus>('PAID');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Partial<Record<'client' | 'membership' | 'amount' | 'date', string>>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Solo se ofrecen las membresías del cliente elegido (requisito de la API).
  const membershipOptions = useMemo(
    () =>
      memberships
        .filter((membership) => String(membership.userId) === userId)
        .map((membership) => ({ value: String(membership.id), label: membershipLabelOf(membership) })),
    [memberships, userId, membershipLabelOf],
  );

  const statusOptions = PAYMENT_STATUSES.map((value) => ({ value, label: t(`payments.statuses.${value}`) }));

  function chooseMembership(value: string | null) {
    setMembershipId(value);
    const membership = memberships.find((candidate) => String(candidate.id) === value);
    if (membership) {
      setCurrency(currencyOfMembership(membership));
    }
  }

  function chooseClient(value: string | null) {
    setUserId(value);
    setMembershipId(null);
  }

  function validate(): boolean {
    const next: typeof errors = {};
    const amountValue = typeof amount === 'number' ? amount : null;
    if (!userId) {
      next.client = t('payments.clientRequired');
    }
    if (!membershipId) {
      next.membership = t('payments.membershipRequired');
    }
    if (amountValue === null || amountValue <= 0) {
      next.amount = t('payments.amountRange');
    }
    if (!paymentDate) {
      next.date = t('payments.dateRequired');
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    if (!validate() || !userId || !membershipId || typeof amount !== 'number') {
      return;
    }

    const body: ClientPaymentRequest = {
      userId: Number(userId),
      clientMembershipId: Number(membershipId),
      amount,
      currency,
      paymentDate,
      paymentMethod: method.trim() || null,
      status,
      reference: reference.trim() || null,
      notes: notes.trim() || null,
    };

    setSubmitting(true);
    try {
      await createPayment(token, body);
      onSaved();
    } catch (error) {
      setSubmitError(errorMessage(error, t('payments.saveError')));
    } finally {
      setSubmitting(false);
    }
  }

  const clientHasMemberships = userId !== null && membershipOptions.length > 0;

  return (
    <Modal opened onClose={onClose} title={t('payments.titleNew')} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          {submitError && <Alert color={colorTokens.danger}>{submitError}</Alert>}

          <Select
            label={t('payments.client')}
            required
            searchable
            disabled={presetUserId !== undefined}
            data={clientOptions}
            value={userId}
            onChange={chooseClient}
            error={errors.client}
          />

          <Select
            label={t('payments.membership')}
            description={t('payments.membershipDescription')}
            required
            disabled={userId === null}
            data={membershipOptions}
            value={membershipId}
            onChange={chooseMembership}
            error={errors.membership}
          />
          {userId !== null && !clientHasMemberships && <Text size="sm" c="dimmed">{t('payments.noMemberships')}</Text>}

          <Select
            label={t('payments.currency')}
            description={t('payments.currencySameAsPlan')}
            disabled
            data={CURRENCIES.map((value) => ({ value, label: value }))}
            value={currency}
          />

          <NumberInput
            label={t('payments.amount')}
            prefix="$ "
            required
            min={0.01}
            decimalScale={2}
            value={amount}
            onChange={setAmount}
            error={errors.amount}
          />

          <DateInput
            label={t('payments.date')}
            valueFormat="YYYY-MM-DD"
            required
            value={paymentDate || null}
            onChange={(value) => setPaymentDate(value ?? '')}
            error={errors.date}
          />

          <Select
            label={t('payments.status')}
            data={statusOptions}
            value={status}
            onChange={(value) => value && setStatus(value as PaymentStatus)}
          />

          <TextInput label={t('payments.method')} value={method} onChange={(event) => setMethod(event.currentTarget.value)} />
          <TextInput label={t('payments.reference')} value={reference} onChange={(event) => setReference(event.currentTarget.value)} />
          <Textarea label={t('payments.notes')} value={notes} onChange={(event) => setNotes(event.currentTarget.value)} />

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

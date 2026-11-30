import { Alert, Button, Group, Modal, NumberInput, Select, Stack, Text, TextInput } from '@mantine/core';
import type { ClientProfile, ClientProfileRequest, UserResponse } from '@calisthenics/shared';
import { useState, type FormEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { DateInput } from '@mantine/dates';
import { createClient, updateClient } from '../../api/clients';
import { ApiError, errorMessage } from '../../api/http';
import { colorTokens } from '../../theme';
import { todayIso } from '../../utils/dates';
import { fullName } from '../../utils/names';

interface ClientFormModalProps {
  token: string;
  // null = alta de un cliente nuevo; un cliente = edición.
  client: ClientProfile | null;
  // Usuarios disponibles (solo ADMIN puede listarlos). null = no disponible.
  users: UserResponse[] | null;
  // Ids de usuarios que ya tienen perfil de cliente.
  takenUserIds: Set<number>;
  // Nombre a mostrar en edición (el perfil solo trae el userId).
  clientLabel: string;
  onClose: () => void;
  onSaved: () => void;
}

// BigDecimal(5,2) en la base de datos y @Digits(integer=3, fraction=2) en la API: máximo 999.99.
const MAX_MEASURE = 999.99;

type NumericInput = number | string;

function toNumberOrNull(value: NumericInput): number | null {
  return value === '' || value === undefined ? null : Number(value);
}

function validMeasure(value: number | null): boolean {
  return value === null || (value > 0 && value <= MAX_MEASURE);
}


type FormErrors = Partial<Record<'userId' | 'birthDate' | 'weight' | 'height', string>>;

export function ClientFormModal({
  token,
  client,
  users,
  takenUserIds,
  clientLabel,
  onClose,
  onSaved,
}: ClientFormModalProps) {
  const { t } = useTranslation();
  const isEdit = client !== null;

  const [userId, setUserId] = useState<string | null>(null);
  const [birthDate, setBirthDate] = useState(client?.birthDate ?? '');
  const [weight, setWeight] = useState<NumericInput>(client?.initialWeight ?? '');
  const [height, setHeight] = useState<NumericInput>(client?.initialHeight ?? '');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Solo se pueden asignar usuarios con rol CLIENT que todavía no tengan perfil.
  const candidates = (users ?? []).filter((user) => user.role === 'CLIENT' && !takenUserIds.has(user.id));
  const candidateOptions = candidates.map((user) => ({
    value: String(user.id),
    label: `${fullName(user)} (${user.email})`,
  }));

  const canCreate = users !== null && candidates.length > 0;

  function validate(): boolean {
    const next: FormErrors = {};
    if (!isEdit && !userId) {
      next.userId = t('clients.userRequired');
    }
    if (birthDate && birthDate >= todayIso()) {
      next.birthDate = t('clients.birthDateFuture');
    }
    if (!validMeasure(toNumberOrNull(weight))) {
      next.weight = t('clients.weightRange', { max: MAX_MEASURE });
    }
    if (!validMeasure(toNumberOrNull(height))) {
      next.height = t('clients.heightRange', { max: MAX_MEASURE });
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);
    if (!validate()) {
      return;
    }

    const body: ClientProfileRequest = {
      userId: client ? client.userId : Number(userId),
      birthDate: birthDate || null,
      initialWeight: toNumberOrNull(weight),
      initialHeight: toNumberOrNull(height),
    };

    setSubmitting(true);
    try {
      if (client) {
        await updateClient(token, client.id, body);
      } else {
        await createClient(token, body);
      }
      onSaved();
    } catch (error) {
      // 409: el usuario ya tiene perfil de cliente.
      const duplicate = error instanceof ApiError && error.status === 409;
      setSubmitError(duplicate ? t('clients.alreadyHasProfile') : errorMessage(error, t('clients.saveError')));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Modal opened onClose={onClose} title={isEdit ? t('clients.titleEdit') : t('clients.titleNew')} centered>
      <form onSubmit={handleSubmit}>
        <Stack>
          {submitError && <Alert color={colorTokens.danger}>{submitError}</Alert>}

          {isEdit ? (
            <TextInput label={t('clients.clientLabel')} value={clientLabel} readOnly />
          ) : users === null ? (
            <Alert color={colorTokens.warning}>{t('clients.onlyAdminAssigns')}</Alert>
          ) : candidates.length === 0 ? (
            <Text c="dimmed">{t('clients.noCandidates')}</Text>
          ) : (
            <Select
              label={t('clients.userLabel')}
              description={t('clients.userDescription')}
              required
              searchable
              data={candidateOptions}
              value={userId}
              onChange={setUserId}
              error={errors.userId}
            />
          )}

          <DateInput
            label={t('clients.birthDate')}
            valueFormat="YYYY-MM-DD"
            maxDate={todayIso()}
            value={birthDate || null}
            onChange={(value) => setBirthDate(value ?? '')}
            error={errors.birthDate}
          />

          <NumberInput
            label={t('clients.weight')}
            min={0}
            max={MAX_MEASURE}
            decimalScale={2}
            value={weight}
            onChange={setWeight}
            error={errors.weight}
          />
          <NumberInput
            label={t('clients.height')}
            min={0}
            max={MAX_MEASURE}
            decimalScale={2}
            value={height}
            onChange={setHeight}
            error={errors.height}
          />

          <Group justify="flex-end">
            <Button variant="default" onClick={onClose} disabled={submitting}>
              {t('common.cancel')}
            </Button>
            <Button type="submit" loading={submitting} disabled={!isEdit && !canCreate}>
              {t('common.save')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

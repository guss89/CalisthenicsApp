import { Alert, Button, Group, Stack, Text, Title, Tooltip } from '@mantine/core';
import type { MembershipPlan } from '@calisthenics/shared';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getMemberships } from '../api/clientMemberships';
import { deletePlan, getPlans } from '../api/membershipPlans';
import { errorMessage } from '../api/http';
import { useAuth } from '../auth/useAuth';
import { ConfirmDeleteModal } from '../components/common/ConfirmDeleteModal';
import { DataState } from '../components/common/DataState';
import { ResponsiveList } from '../components/common/ResponsiveList';
import { PlanFormModal } from '../components/memberships/PlanFormModal';
import { DEFAULT_CURRENCY, formatCurrency } from '../config/currency';
import { useLanguage } from '../i18n/useLanguage';
import { useLoad } from '../hooks/useLoad';
import { colorTokens } from '../theme';

// null = cerrado, 'new' = alta, un plan = edición.
type FormState = MembershipPlan | 'new' | null;

export function PlansPage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const language = useLanguage();
  const token = session?.token ?? '';

  const load = useCallback(async () => {
    const [plans, memberships] = await Promise.all([getPlans(token), getMemberships(token)]);
    return { plans, memberships };
  }, [token]);
  const { data, error, loading, reload } = useLoad(load);

  const [form, setForm] = useState<FormState>(null);
  const [toDelete, setToDelete] = useState<MembershipPlan | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  // Membresías por plan: sirve para bloquear el borrado antes de llamar a la API.
  const membersByPlan = new Map<number, number>();
  for (const membership of data?.memberships ?? []) {
    membersByPlan.set(membership.membershipPlanId, (membersByPlan.get(membership.membershipPlanId) ?? 0) + 1);
  }

  async function handleDelete() {
    if (!toDelete) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      await deletePlan(token, toDelete.id);
      setToDelete(null);
      reload();
    } catch (err) {
      setActionError(errorMessage(err, t('plans.deleteError')));
    } finally {
      setDeleting(false);
    }
  }

  const plans = data?.plans ?? [];

  function actions(plan: MembershipPlan) {
    const blocked = (membersByPlan.get(plan.id) ?? 0) > 0;
    return (
      <Group gap="xs">
        <Button size="xs" variant="light" onClick={() => setForm(plan)}>
          {t('common.edit')}
        </Button>
        <Tooltip label={t('plans.deleteBlocked')} disabled={!blocked} multiline w={220} withArrow>
          <span>
            <Button size="xs" variant="light" color={colorTokens.danger} disabled={blocked} onClick={() => setToDelete(plan)}>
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
        <Title order={2}>{t('plans.title')}</Title>
        <Button onClick={() => setForm('new')}>{t('plans.newPlan')}</Button>
      </Group>

      <Text size="sm" c="dimmed">
        {t('plans.currencyPending')}
      </Text>

      {actionError && <Alert color={colorTokens.danger}>{actionError}</Alert>}

      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('plans.loadError')) : null}
        onRetry={reload}
        isEmpty={data !== null && plans.length === 0}
        emptyMessage={t('plans.empty')}
        emptyAction={<Button onClick={() => setForm('new')}>{t('plans.newPlan')}</Button>}
      >
        <ResponsiveList
          items={plans}
          getKey={(plan) => plan.id}
          columns={[
            { key: 'name', header: t('plans.name'), cell: (plan) => plan.name },
            { key: 'price', header: t('plans.price'), align: 'right', cell: (plan) => formatCurrency(plan.price, DEFAULT_CURRENCY, language) },
            { key: 'days', header: t('plans.durationDays'), align: 'right', cell: (plan) => t('plans.durationValue', { days: plan.durationDays }) },
            { key: 'members', header: t('plans.members'), align: 'right', cell: (plan) => membersByPlan.get(plan.id) ?? 0 },
            { key: 'actions', header: t('plans.colActions'), cell: actions },
          ]}
          card={(plan) => (
            <Stack gap="xs">
              <Text fw={500}>{plan.name}</Text>
              <Text size="sm">{formatCurrency(plan.price, DEFAULT_CURRENCY, language)}</Text>
              <Text size="sm" c="dimmed">
                {t('plans.durationValue', { days: plan.durationDays })} · {t('plans.members')}: {membersByPlan.get(plan.id) ?? 0}
              </Text>
              {actions(plan)}
            </Stack>
          )}
        />
      </DataState>

      {form && (
        <PlanFormModal
          key={form === 'new' ? 'new' : `edit-${form.id}`}
          token={token}
          plan={form === 'new' ? null : form}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
          }}
        />
      )}

      <ConfirmDeleteModal
        opened={toDelete !== null}
        title={t('plans.deleteTitle')}
        message={toDelete ? t('plans.deleteConfirm', { name: toDelete.name }) : ''}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </Stack>
  );
}

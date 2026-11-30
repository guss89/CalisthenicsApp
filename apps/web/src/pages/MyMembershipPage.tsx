import { Alert, Group, Paper, Stack, Text, Title } from '@mantine/core';
import type { ClientMembership } from '@calisthenics/shared';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { getMemberships } from '../api/clientMemberships';
import { errorMessage } from '../api/http';
import { getPayments } from '../api/clientPayments';
import { getPlans } from '../api/membershipPlans';
import { useAuth } from '../auth/useAuth';
import { DataState } from '../components/common/DataState';
import { MembershipStatusBadge, PaymentStatusBadge } from '../components/common/StatusBadges';
import { ResponsiveList } from '../components/common/ResponsiveList';
import { DEFAULT_CURRENCY, formatCurrency } from '../config/currency';
import { useLanguage } from '../i18n/useLanguage';
import { useLoad } from '../hooks/useLoad';
import { colorTokens } from '../theme';
import { daysBetween, formatDate, todayIso } from '../utils/dates';

// Membresía propia del cliente: solo lectura. La API no tiene compra en línea.
export function MyMembershipPage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const language = useLanguage();
  const token = session?.token ?? '';
  const userId = session?.userId ?? 0;

  const load = useCallback(async () => {
    const [memberships, plans, payments] = await Promise.all([
      getMemberships(token, userId),
      getPlans(token),
      getPayments(token, userId),
    ]);
    // Más reciente primero.
    const sorted = [...memberships].sort((a, b) => b.startDate.localeCompare(a.startDate));
    return { memberships: sorted, plans, payments };
  }, [token, userId]);
  const { data, error, loading, reload } = useLoad(load);

  const today = todayIso();
  const current: ClientMembership | undefined =
    data?.memberships.find((m) => m.status === 'ACTIVE') ?? data?.memberships[0];
  const planName = data?.plans.find((plan) => plan.id === current?.membershipPlanId)?.name ?? '—';
  const overdue = current !== undefined && current.status === 'ACTIVE' && current.endDate < today;

  return (
    <Stack>
      <Title order={2}>{t('myMembership.title')}</Title>

      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('myMembership.loadError')) : null}
        onRetry={reload}
        isEmpty={false}
        emptyMessage=""
      >
        {current === undefined ? (
          <Alert>{t('myMembership.noMembership')}</Alert>
        ) : (
          <Paper withBorder p="lg">
            <Stack gap="xs">
              <Group justify="space-between" wrap="wrap">
                <Text fw={600} size="lg">
                  {planName}
                </Text>
                <MembershipStatusBadge status={current.status} />
              </Group>
              <Text size="sm">
                {t('myMembership.period', {
                  start: formatDate(current.startDate, language),
                  end: formatDate(current.endDate, language),
                })}
              </Text>
              {current.status === 'ACTIVE' && !overdue && (
                <Text size="sm">{t('myMembership.daysLeft', { count: daysBetween(today, current.endDate) })}</Text>
              )}
              {overdue && (
                <Text size="sm" c={colorTokens.danger}>
                  {t('memberships.overdue')}
                </Text>
              )}
            </Stack>
          </Paper>
        )}

        <Title order={3} mt="md">
          {t('myMembership.payments')}
        </Title>
        {(data?.payments.length ?? 0) === 0 ? (
          <Text c="dimmed">{t('myMembership.noPayments')}</Text>
        ) : (
          <ResponsiveList
            items={[...(data?.payments ?? [])].sort((a, b) => b.paymentDate.localeCompare(a.paymentDate))}
            getKey={(payment) => payment.id}
            columns={[
              { key: 'date', header: t('payments.colDate'), cell: (p) => formatDate(p.paymentDate, language) },
              { key: 'amount', header: t('payments.colAmount'), align: 'right', cell: (p) => formatCurrency(p.amount, p.currency ?? DEFAULT_CURRENCY, language) },
              { key: 'method', header: t('payments.colMethod'), cell: (p) => p.paymentMethod ?? '—' },
              { key: 'status', header: t('payments.colStatus'), cell: (p) => <PaymentStatusBadge status={p.status} /> },
            ]}
            card={(p) => (
              <Stack gap="xs">
                <Group justify="space-between" wrap="nowrap">
                  <Text fw={500}>{formatCurrency(p.amount, p.currency ?? DEFAULT_CURRENCY, language)}</Text>
                  <PaymentStatusBadge status={p.status} />
                </Group>
                <Text size="sm" c="dimmed">
                  {formatDate(p.paymentDate, language)} · {p.paymentMethod ?? '—'}
                </Text>
              </Stack>
            )}
          />
        )}
      </DataState>
    </Stack>
  );
}

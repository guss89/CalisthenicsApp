import { Alert, Button, Group, Paper, Select, Stack, Text, Title } from '@mantine/core';
import type { ClientPayment } from '@calisthenics/shared';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getMemberships } from '../api/clientMemberships';
import { getClients } from '../api/clients';
import { deletePayment, getPayments } from '../api/clientPayments';
import { errorMessage } from '../api/http';
import { getPlans } from '../api/membershipPlans';
import { getUsers } from '../api/users';
import { useAuth } from '../auth/useAuth';
import { ConfirmDeleteModal } from '../components/common/ConfirmDeleteModal';
import { DataState } from '../components/common/DataState';
import { ResponsiveList } from '../components/common/ResponsiveList';
import { PaymentStatusBadge } from '../components/common/StatusBadges';
import { PaymentFormModal } from '../components/payments/PaymentFormModal';
import { DEFAULT_CURRENCY, formatCurrency } from '../config/currency';
import { useLanguage } from '../i18n/useLanguage';
import { useLoad } from '../hooks/useLoad';
import { formatDate } from '../utils/dates';
import { colorTokens } from '../theme';
import { fullName } from '../utils/names';

const ALL = 'ALL';

export function PaymentsPage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const language = useLanguage();
  const token = session?.token ?? '';

  const load = useCallback(async () => {
    const [payments, memberships, plans, clients, users] = await Promise.all([
      getPayments(token),
      getMemberships(token),
      getPlans(token),
      getClients(token),
      getUsers(token).catch(() => null),
    ]);
    return { payments, memberships, plans, clients, users };
  }, [token]);
  const { data, error, loading, reload } = useLoad(load);

  const [clientFilter, setClientFilter] = useState<string>(ALL);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<ClientPayment | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const usersById = useMemo(() => new Map((data?.users ?? []).map((user) => [user.id, user])), [data?.users]);
  const planById = useMemo(() => new Map((data?.plans ?? []).map((plan) => [plan.id, plan])), [data?.plans]);
  const membershipById = useMemo(
    () => new Map((data?.memberships ?? []).map((membership) => [membership.id, membership])),
    [data?.memberships],
  );

  function clientLabel(userId: number): string {
    const user = usersById.get(userId);
    return user ? fullName(user) : t('clients.userFallback', { id: userId });
  }

  function membershipLabel(membershipId: number): string {
    const membership = membershipById.get(membershipId);
    if (!membership) {
      return '—';
    }
    const planName = planById.get(membership.membershipPlanId)?.name ?? '—';
    return `${planName} · ${formatDate(membership.startDate, language)} – ${formatDate(membership.endDate, language)}`;
  }

  const clientOptions = (data?.clients ?? []).map((client) => ({
    value: String(client.userId),
    label: clientLabel(client.userId),
  }));

  const visible = (data?.payments ?? []).filter(
    (payment) => clientFilter === ALL || String(payment.userId) === clientFilter,
  );

  // Totales del listado visible (la API no tiene resumen).
  const totalPaid = visible.filter((p) => p.status === 'PAID').reduce((sum, p) => sum + p.amount, 0);
  const totalPending = visible.filter((p) => p.status === 'PENDING').reduce((sum, p) => sum + p.amount, 0);

  async function handleDelete() {
    if (!toDelete) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      await deletePayment(token, toDelete.id);
      setToDelete(null);
      reload();
    } catch (err) {
      setActionError(errorMessage(err, t('payments.deleteError')));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Stack>
      <Group justify="space-between" wrap="wrap">
        <Title order={2}>{t('payments.title')}</Title>
        <Button onClick={() => setFormOpen(true)}>{t('payments.newPayment')}</Button>
      </Group>

      {actionError && <Alert color={colorTokens.danger}>{actionError}</Alert>}

      <Group grow>
        <Paper withBorder p="md">
          <Text size="sm" c="dimmed">
            {t('payments.totalPaid')}
          </Text>
          <Text fw={600} size="lg">
            {formatCurrency(totalPaid, DEFAULT_CURRENCY, language)}
          </Text>
        </Paper>
        <Paper withBorder p="md">
          <Text size="sm" c="dimmed">
            {t('payments.totalPending')}
          </Text>
          <Text fw={600} size="lg">
            {formatCurrency(totalPending, DEFAULT_CURRENCY, language)}
          </Text>
        </Paper>
      </Group>

      <Select
        label={t('payments.filterClient')}
        searchable
        data={[{ value: ALL, label: t('payments.allClients') }, ...clientOptions]}
        value={clientFilter}
        onChange={(value) => setClientFilter(value ?? ALL)}
      />

      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('payments.loadError')) : null}
        onRetry={reload}
        isEmpty={data !== null && data.payments.length === 0}
        emptyMessage={t('payments.empty')}
      >
        {visible.length === 0 ? (
          <Text c="dimmed">{t('payments.noResults')}</Text>
        ) : (
          <ResponsiveList
            items={visible}
            getKey={(payment) => payment.id}
            columns={[
              { key: 'date', header: t('payments.colDate'), cell: (p) => formatDate(p.paymentDate, language) },
              { key: 'client', header: t('payments.colClient'), cell: (p) => clientLabel(p.userId) },
              { key: 'amount', header: t('payments.colAmount'), align: 'right', cell: (p) => formatCurrency(p.amount, p.currency ?? DEFAULT_CURRENCY, language) },
              { key: 'method', header: t('payments.colMethod'), cell: (p) => p.paymentMethod ?? '—' },
              { key: 'status', header: t('payments.colStatus'), cell: (p) => <PaymentStatusBadge status={p.status} /> },
              { key: 'reference', header: t('payments.colReference'), cell: (p) => p.reference ?? '—' },
              {
                key: 'actions',
                header: t('common.delete'),
                cell: (p) => (
                  <Button size="xs" variant="light" color={colorTokens.danger} onClick={() => setToDelete(p)}>
                    {t('common.delete')}
                  </Button>
                ),
              },
            ]}
            card={(p) => (
              <Stack gap="xs">
                <Group justify="space-between" wrap="nowrap">
                  <Text fw={500}>{clientLabel(p.userId)}</Text>
                  <PaymentStatusBadge status={p.status} />
                </Group>
                <Text size="sm">{formatCurrency(p.amount, p.currency ?? DEFAULT_CURRENCY, language)}</Text>
                <Text size="sm" c="dimmed">
                  {formatDate(p.paymentDate, language)} · {p.paymentMethod ?? '—'}
                </Text>
                <Button size="xs" variant="light" color={colorTokens.danger} onClick={() => setToDelete(p)}>
                  {t('common.delete')}
                </Button>
              </Stack>
            )}
          />
        )}
      </DataState>

      {formOpen && (
        <PaymentFormModal
          token={token}
          clientOptions={clientOptions}
          memberships={data?.memberships ?? []}
          membershipLabelOf={(membership) => membershipLabel(membership.id)}
          currencyOfMembership={(membership) => planById.get(membership.membershipPlanId)?.currency ?? DEFAULT_CURRENCY}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            reload();
          }}
        />
      )}

      <ConfirmDeleteModal
        opened={toDelete !== null}
        title={t('payments.deleteTitle')}
        message={
          toDelete
            ? t('payments.deleteConfirm', {
                amount: formatCurrency(toDelete.amount, toDelete.currency ?? DEFAULT_CURRENCY, language),
                client: clientLabel(toDelete.userId),
                date: formatDate(toDelete.paymentDate, language),
              })
            : ''
        }
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </Stack>
  );
}

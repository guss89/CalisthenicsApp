import { Alert, Button, Group, Select, Stack, Text, Title } from '@mantine/core';
import type { ClientMembership, MembershipStatus } from '@calisthenics/shared';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getMemberships, updateMembership } from '../api/clientMemberships';
import { errorMessage } from '../api/http';
import { getClients } from '../api/clients';
import { getPlans } from '../api/membershipPlans';
import { getUsers } from '../api/users';
import { useAuth } from '../auth/useAuth';
import { DataState } from '../components/common/DataState';
import { MembershipStatusBadge } from '../components/common/StatusBadges';
import { ResponsiveList } from '../components/common/ResponsiveList';
import { MembershipFormModal } from '../components/memberships/MembershipFormModal';
import { useLanguage } from '../i18n/useLanguage';
import { useLoad } from '../hooks/useLoad';
import { formatDate, todayIso } from '../utils/dates';
import { colorTokens } from '../theme';
import { fullName } from '../utils/names';

const STATUSES: MembershipStatus[] = ['ACTIVE', 'EXPIRED', 'CANCELLED'];
const ALL = 'ALL';

export function MembershipsPage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const language = useLanguage();
  const token = session?.token ?? '';

  const load = useCallback(async () => {
    const [memberships, plans, clients, users] = await Promise.all([
      getMemberships(token),
      getPlans(token),
      getClients(token),
      getUsers(token).catch(() => null),
    ]);
    return { memberships, plans, clients, users };
  }, [token]);
  const { data, error, loading, reload } = useLoad(load);

  const [clientFilter, setClientFilter] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>(ALL);
  const [formOpen, setFormOpen] = useState(false);
  const [updatingId, setUpdatingId] = useState<number | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const usersById = useMemo(() => new Map((data?.users ?? []).map((user) => [user.id, user])), [data?.users]);
  const planById = useMemo(() => new Map((data?.plans ?? []).map((plan) => [plan.id, plan])), [data?.plans]);
  const clients = data?.clients ?? [];

  function clientLabel(userId: number): string {
    const user = usersById.get(userId);
    return user ? fullName(user) : t('clients.userFallback', { id: userId });
  }

  const clientOptions = clients.map((client) => ({ value: String(client.userId), label: clientLabel(client.userId) }));
  const statusOptions = [
    { value: ALL, label: t('memberships.allStatuses') },
    ...STATUSES.map((status) => ({ value: status, label: t(`memberships.statuses.${status}`) })),
  ];

  const today = todayIso();
  // Activa con fecha de fin pasada: la API no la caduca sola.
  const isOverdue = (membership: ClientMembership) => membership.status === 'ACTIVE' && membership.endDate < today;

  const visible = (data?.memberships ?? []).filter(
    (membership) =>
      (clientFilter === null || String(membership.userId) === clientFilter) &&
      (statusFilter === ALL || membership.status === statusFilter),
  );

  async function markExpired(membership: ClientMembership) {
    setActionError(null);
    setUpdatingId(membership.id);
    try {
      // PUT reemplaza el registro: se envían todos los campos con el nuevo estado.
      await updateMembership(token, membership.id, {
        userId: membership.userId,
        membershipPlanId: membership.membershipPlanId,
        startDate: membership.startDate,
        status: 'EXPIRED',
      });
      reload();
    } catch (err) {
      setActionError(errorMessage(err, t('memberships.markExpiredError')));
    } finally {
      setUpdatingId(null);
    }
  }

  function actions(membership: ClientMembership) {
    // Solo para membresías ACTIVE con fecha de fin pasada (docs/diseno-frontend/04).
    if (!isOverdue(membership)) {
      return null;
    }
    return (
      <Button
        size="xs"
        variant="light"
        color={colorTokens.warning}
        disabled={updatingId !== null}
        loading={updatingId === membership.id}
        onClick={() => markExpired(membership)}
      >
        {t('memberships.markExpired')}
      </Button>
    );
  }

  function statusCell(membership: ClientMembership) {
    return (
      <Stack gap={4} align="flex-start">
        <MembershipStatusBadge status={membership.status} />
        {isOverdue(membership) && (
          <Text size="xs" c={colorTokens.danger}>
            {t('memberships.overdue')}
          </Text>
        )}
      </Stack>
    );
  }

  return (
    <Stack>
      <Group justify="space-between" wrap="wrap">
        <Title order={2}>{t('memberships.title')}</Title>
        <Button onClick={() => setFormOpen(true)}>{t('memberships.newMembership')}</Button>
      </Group>

      {actionError && <Alert color={colorTokens.danger}>{actionError}</Alert>}

      <Group align="flex-end" wrap="wrap">
        <Select
          label={t('memberships.filterClient')}
          searchable
          clearable
          data={clientOptions}
          value={clientFilter}
          onChange={setClientFilter}
          style={{ flex: 1, minWidth: 220 }}
        />
        <Select
          label={t('memberships.filterStatus')}
          data={statusOptions}
          value={statusFilter}
          onChange={(value) => setStatusFilter(value ?? ALL)}
          style={{ minWidth: 180 }}
        />
      </Group>

      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('memberships.loadError')) : null}
        onRetry={reload}
        isEmpty={data !== null && data.memberships.length === 0}
        emptyMessage={t('memberships.empty')}
      >
        {visible.length === 0 ? (
          <Text c="dimmed">{t('memberships.noResults')}</Text>
        ) : (
          <ResponsiveList
            items={visible}
            getKey={(membership) => membership.id}
            columns={[
              { key: 'client', header: t('memberships.colClient'), cell: (m) => clientLabel(m.userId) },
              { key: 'plan', header: t('memberships.colPlan'), cell: (m) => planById.get(m.membershipPlanId)?.name ?? '—' },
              { key: 'start', header: t('memberships.colStart'), cell: (m) => formatDate(m.startDate, language) },
              { key: 'end', header: t('memberships.colEnd'), cell: (m) => formatDate(m.endDate, language) },
              { key: 'status', header: t('memberships.colStatus'), cell: statusCell },
              { key: 'actions', header: t('memberships.colActions'), cell: actions },
            ]}
            card={(m) => (
              <Stack gap="xs">
                <Text fw={500}>{clientLabel(m.userId)}</Text>
                <Text size="sm">{planById.get(m.membershipPlanId)?.name ?? '—'}</Text>
                <Text size="sm" c="dimmed">
                  {formatDate(m.startDate, language)} – {formatDate(m.endDate, language)}
                </Text>
                {statusCell(m)}
                {actions(m)}
              </Stack>
            )}
          />
        )}
      </DataState>

      {formOpen && (
        <MembershipFormModal
          token={token}
          clientOptions={clientOptions}
          plans={data?.plans ?? []}
          memberships={data?.memberships ?? []}
          onClose={() => setFormOpen(false)}
          onSaved={() => {
            setFormOpen(false);
            reload();
          }}
        />
      )}
    </Stack>
  );
}

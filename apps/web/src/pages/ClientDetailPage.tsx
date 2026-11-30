import { Alert, Anchor, Badge, Button, Group, Paper, Stack, Tabs, Text, Title } from '@mantine/core';
import type {
  ClientMembership,
  ClientPayment,
  ClientProfile,
  ClientRoutine,
  Evaluation,
  Exercise,
  MembershipPlan,
  Routine,
  UserResponse,
} from '@calisthenics/shared';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useParams } from 'react-router';
import { getClients } from '../api/clients';
import { getMemberships } from '../api/clientMemberships';
import { getPayments } from '../api/clientPayments';
import { errorMessage } from '../api/http';
import { getPlans } from '../api/membershipPlans';
import { getUsers } from '../api/users';
import { useAuth } from '../auth/useAuth';
import { ClientFormModal } from '../components/clients/ClientFormModal';
import { DataState } from '../components/common/DataState';
import { MembershipStatusBadge, PaymentStatusBadge } from '../components/common/StatusBadges';
import { ResponsiveList } from '../components/common/ResponsiveList';
import { MembershipFormModal } from '../components/memberships/MembershipFormModal';
import { PaymentFormModal } from '../components/payments/PaymentFormModal';
import { ClientRoutineFormModal } from '../components/routines/ClientRoutineFormModal';
import { clientRoutinesApi, routinesApi } from '../api/routines';
import { evaluationsApi } from '../api/evaluations';
import { exercisesApi } from '../api/catalogs';
import { EvaluationsPanel } from '../components/evaluations/EvaluationsPanel';
import { DEFAULT_CURRENCY, formatCurrency } from '../config/currency';
import type { Language } from '../i18n';
import { useLanguage } from '../i18n/useLanguage';
import { useLoad } from '../hooks/useLoad';
import { colorTokens } from '../theme';
import { ageOn, daysBetween, formatDate, todayIso } from '../utils/dates';
import { fullName } from '../utils/names';

// Detalle de cliente. ADMIN puede editar y registrar; COACH lo ve en modo lectura.
export function ClientDetailPage() {
  const { id } = useParams();
  const profileId = Number(id);
  const { session } = useAuth();
  const { t } = useTranslation();
  const language = useLanguage();
  const token = session?.token ?? '';
  const isAdmin = session?.role === 'ADMIN';

  const load = useCallback(async () => {
    const [clients, plans, memberships, payments, users, routines, clientRoutines, evaluations, exercises] = await Promise.all([
      getClients(token),
      getPlans(token),
      getMemberships(token),
      // Decisión pendiente (docs/diseno-frontend/02): COACH no ve pagos. Versión conservadora: solo ADMIN los pide.
      isAdmin ? getPayments(token) : Promise.resolve<ClientPayment[]>([]),
      isAdmin ? getUsers(token).catch(() => null) : Promise.resolve(null),
      // Aislados: si fallan, solo se pierde su pestaña, no la ficha completa.
      routinesApi.list(token).catch(() => null),
      clientRoutinesApi.list(token).catch(() => null),
      evaluationsApi.list(token).catch(() => null),
      exercisesApi.list(token).catch(() => null),
    ]);
    return { clients, plans, memberships, payments, users, routines, clientRoutines, evaluations, exercises };
  }, [token, isAdmin]);
  const { data, error, loading, reload } = useLoad(load);

  const [editing, setEditing] = useState(false);
  const [membershipFormOpen, setMembershipFormOpen] = useState(false);
  const [paymentFormOpen, setPaymentFormOpen] = useState(false);

  const profile = data?.clients.find((client) => client.id === profileId) ?? null;

  if (data !== null && profile === null) {
    return (
      <Stack>
        <Alert color={colorTokens.warning}>{t('clientDetail.notFound')}</Alert>
        <Anchor component={Link} to="/clientes" size="sm">
          {t('clientDetail.back')}
        </Anchor>
      </Stack>
    );
  }

  return (
    <DataState
      loading={loading}
      error={error !== null ? errorMessage(error, t('clientDetail.loadError')) : null}
      onRetry={reload}
      isEmpty={false}
      emptyMessage=""
    >
      {profile && data && (
        <ClientDetailContent
          token={token}
          isAdmin={isAdmin}
          profile={profile}
          plans={data.plans}
          memberships={data.memberships}
          payments={data.payments}
          users={data.users}
          routines={data.routines}
          clientRoutines={data.clientRoutines}
          evaluations={data.evaluations}
          exercises={data.exercises}
          language={language}
          editing={editing}
          setEditing={setEditing}
          membershipFormOpen={membershipFormOpen}
          setMembershipFormOpen={setMembershipFormOpen}
          paymentFormOpen={paymentFormOpen}
          setPaymentFormOpen={setPaymentFormOpen}
          onChanged={reload}
        />
      )}
    </DataState>
  );
}

interface ClientDetailContentProps {
  token: string;
  isAdmin: boolean;
  profile: ClientProfile;
  plans: MembershipPlan[];
  memberships: ClientMembership[];
  payments: ClientPayment[];
  users: UserResponse[] | null;
  routines: Routine[] | null;
  clientRoutines: ClientRoutine[] | null;
  evaluations: Evaluation[] | null;
  exercises: Exercise[] | null;
  language: Language;
  editing: boolean;
  setEditing: (value: boolean) => void;
  membershipFormOpen: boolean;
  setMembershipFormOpen: (value: boolean) => void;
  paymentFormOpen: boolean;
  setPaymentFormOpen: (value: boolean) => void;
  onChanged: () => void;
}

function ClientDetailContent(props: ClientDetailContentProps) {
  const {
    token,
    isAdmin,
    profile,
    plans,
    memberships,
    payments,
    users,
    routines,
    clientRoutines,
    evaluations,
    exercises,
    language,
    editing,
    setEditing,
    membershipFormOpen,
    setMembershipFormOpen,
    paymentFormOpen,
    setPaymentFormOpen,
    onChanged,
  } = props;
  const { t } = useTranslation();
  const [assignOpen, setAssignOpen] = useState(false);

  const user = users?.find((candidate) => candidate.id === profile.userId);
  const label = user ? fullName(user) : t('clients.userFallback', { id: profile.userId });
  const email = user?.email ?? '—';
  const today = todayIso();

  const ownMemberships = memberships.filter((m) => m.userId === profile.userId).sort((a, b) => b.startDate.localeCompare(a.startDate));
  const ownPayments = payments.filter((p) => p.userId === profile.userId).sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  const activeMembership = ownMemberships.find((m) => m.status === 'ACTIVE');
  // Activa con fecha de fin pasada: la API no la caduca sola.
  const activeOverdue = activeMembership !== undefined && activeMembership.endDate < today;
  const pending = ownPayments.filter((p) => p.status === 'PENDING');
  const pendingTotal = pending.reduce((sum, p) => sum + p.amount, 0);
  const planName = (planId: number) => plans.find((plan) => plan.id === planId)?.name ?? '—';

  // Asignaciones de rutina del cliente: la más reciente primero.
  const ownRoutines = (clientRoutines ?? [])
    .filter((r) => r.userId === profile.userId)
    .sort((a, b) => b.startDate.localeCompare(a.startDate));
  const activeRoutine = ownRoutines.find((r) => r.active) ?? null;
  const routineName = (routineId: number) => (routines ?? []).find((r) => r.id === routineId)?.name ?? '—';
  const periodOf = (r: ClientRoutine) =>
    `${formatDate(r.startDate, language)} – ${r.endDate ? formatDate(r.endDate, language) : t('clientRoutines.openEnded')}`;
  const statusBadge = (r: ClientRoutine) => (
    <Badge color={r.active ? colorTokens.success : colorTokens.neutral} variant="light">
      {t(r.active ? 'clientRoutines.active' : 'clientRoutines.inactive')}
    </Badge>
  );

  const membershipLabel = (m: ClientMembership) =>
    `${planName(m.membershipPlanId)} · ${formatDate(m.startDate, language)} – ${formatDate(m.endDate, language)}`;

  const clientOptions = [{ value: String(profile.userId), label }];

  return (
    <Stack>
      <Anchor component={Link} to="/clientes" size="sm">
        {t('clientDetail.back')}
      </Anchor>

      <Group justify="space-between" align="flex-start" wrap="wrap">
        <Stack gap={4}>
          <Title order={2}>{label}</Title>
          <Text c="dimmed">{email}</Text>
          {profile.birthDate && <Text size="sm">{t('clientDetail.age', { age: ageOn(profile.birthDate) })}</Text>}
        </Stack>
        <Paper withBorder p="md">
          <Stack gap={4}>
            <Text size="sm" c="dimmed">
              {t('clientDetail.membership')}
            </Text>
            {activeMembership ? (
              <Group gap="xs">
                <MembershipStatusBadge status={activeMembership.status} />
                {activeOverdue ? (
                  <Text size="sm" c={colorTokens.danger}>
                    {t('memberships.overdue')}
                  </Text>
                ) : (
                  <Text size="sm">{t('clientDetail.daysLeft', { count: daysBetween(today, activeMembership.endDate) })}</Text>
                )}
              </Group>
            ) : (
              <Text size="sm">{t('clientDetail.noActiveMembership')}</Text>
            )}
            {isAdmin && (
              <Text size="sm" c="dimmed">
                {t('clientDetail.pendingPayments')}:{' '}
                {pending.length > 0
                  ? t('clientDetail.pendingSummary', { total: pending.length, amount: formatCurrency(pendingTotal, DEFAULT_CURRENCY, language) })
                  : t('clientDetail.noPending')}
              </Text>
            )}
          </Stack>
        </Paper>
      </Group>

      <Tabs defaultValue="data">
        <Tabs.List>
          <Tabs.Tab value="data">{t('clientDetail.tabData')}</Tabs.Tab>
          <Tabs.Tab value="membership">{t('clientDetail.tabMembership')}</Tabs.Tab>
          {isAdmin && <Tabs.Tab value="payments">{t('clientDetail.tabPayments')}</Tabs.Tab>}
          <Tabs.Tab value="routines">{t('clientDetail.tabRoutines')}</Tabs.Tab>
          <Tabs.Tab value="evaluations">{t('clientDetail.tabEvaluations')}</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="data" pt="md">
          <Stack>
            <Paper withBorder p="md">
              <Stack gap="xs">
                <Text size="sm">
                  {t('clients.birthDate')}: {profile.birthDate ? formatDate(profile.birthDate, language) : '—'}
                </Text>
                <Text size="sm">
                  {t('clients.colInitialWeight')}: {profile.initialWeight ?? '—'}
                </Text>
                <Text size="sm">
                  {t('clients.colInitialHeight')}: {profile.initialHeight ?? '—'}
                </Text>
              </Stack>
            </Paper>
            {isAdmin && (
              <Group>
                <Button variant="light" onClick={() => setEditing(true)}>
                  {t('clientDetail.editData')}
                </Button>
              </Group>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="membership" pt="md">
          <Stack>
            {isAdmin && (
              <Group>
                <Button onClick={() => setMembershipFormOpen(true)}>{t('memberships.newMembership')}</Button>
              </Group>
            )}
            {ownMemberships.length === 0 ? (
              <Text c="dimmed">{t('clientDetail.noMemberships')}</Text>
            ) : (
              <ResponsiveList
                items={ownMemberships}
                getKey={(m) => m.id}
                columns={[
                  { key: 'plan', header: t('memberships.colPlan'), cell: (m) => planName(m.membershipPlanId) },
                  { key: 'start', header: t('memberships.colStart'), cell: (m) => formatDate(m.startDate, language) },
                  { key: 'end', header: t('memberships.colEnd'), cell: (m) => formatDate(m.endDate, language) },
                  { key: 'status', header: t('memberships.colStatus'), cell: (m) => <MembershipStatusBadge status={m.status} /> },
                ]}
                card={(m) => (
                  <Stack gap="xs">
                    <Text fw={500}>{planName(m.membershipPlanId)}</Text>
                    <Text size="sm" c="dimmed">
                      {formatDate(m.startDate, language)} – {formatDate(m.endDate, language)}
                    </Text>
                    <MembershipStatusBadge status={m.status} />
                  </Stack>
                )}
              />
            )}
          </Stack>
        </Tabs.Panel>

        {isAdmin && (
        <Tabs.Panel value="payments" pt="md">
          <Stack>
            <Group>
              <Button onClick={() => setPaymentFormOpen(true)}>{t('payments.newPayment')}</Button>
            </Group>
            {ownPayments.length === 0 ? (
              <Text c="dimmed">{t('clientDetail.noPayments')}</Text>
            ) : (
              <ResponsiveList
                items={ownPayments}
                getKey={(p) => p.id}
                columns={[
                  { key: 'date', header: t('payments.colDate'), cell: (p) => formatDate(p.paymentDate, language) },
                  { key: 'amount', header: t('payments.colAmount'), align: 'right', cell: (p) => formatCurrency(p.amount, p.currency ?? DEFAULT_CURRENCY, language) },
                  { key: 'method', header: t('payments.colMethod'), cell: (p) => p.paymentMethod ?? '—' },
                  { key: 'status', header: t('payments.colStatus'), cell: (p) => <PaymentStatusBadge status={p.status} /> },
                  { key: 'reference', header: t('payments.colReference'), cell: (p) => p.reference ?? '—' },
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
          </Stack>
        </Tabs.Panel>
        )}

        <Tabs.Panel value="routines" pt="md">
          <Stack>
            <Group justify="space-between" wrap="wrap">
              <Text size="sm" c="dimmed">
                {t('clientRoutines.editPending')}
              </Text>
              <Button onClick={() => setAssignOpen(true)}>{t('clientRoutines.assign')}</Button>
            </Group>

            {clientRoutines === null && <Alert color={colorTokens.warning}>{t('clientRoutines.loadError')}</Alert>}

            {activeRoutine && (
              <Paper withBorder p="md" style={{ borderColor: `var(--mantine-color-${colorTokens.accent}-6)` }}>
                <Stack gap={4}>
                  <Text size="sm" c="dimmed">
                    {t('clientRoutines.activeNow')}
                  </Text>
                  <Text fw={600}>{routineName(activeRoutine.routineId)}</Text>
                  <Text size="sm">{periodOf(activeRoutine)}</Text>
                </Stack>
              </Paper>
            )}

            {ownRoutines.length === 0 ? (
              <Text c="dimmed">{t('clientRoutines.empty')}</Text>
            ) : (
              <ResponsiveList
                items={ownRoutines}
                getKey={(r) => r.id}
                columns={[
                  { key: 'routine', header: t('clientRoutines.colRoutine'), cell: (r) => routineName(r.routineId) },
                  { key: 'period', header: t('clientRoutines.colPeriod'), cell: periodOf },
                  { key: 'status', header: t('clientRoutines.colStatus'), cell: statusBadge },
                  { key: 'observations', header: t('clientRoutines.colObservations'), cell: (r) => r.observations ?? '—' },
                ]}
                card={(r) => (
                  <Stack gap="xs">
                    <Text fw={500}>{routineName(r.routineId)}</Text>
                    <Text size="sm" c="dimmed">
                      {periodOf(r)}
                    </Text>
                    {statusBadge(r)}
                  </Stack>
                )}
              />
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="evaluations" pt="md">
          <Stack>
            {/* La API solo permite crear evaluaciones a ADMIN, y a COACH solo le devuelve las suyas: pendiente de API. */}
            {!isAdmin && <Alert color={colorTokens.neutral}>{t('evaluations.coachScope')}</Alert>}
            <EvaluationsPanel
              token={token}
              userId={profile.userId}
              evaluations={evaluations === null ? null : evaluations.filter((e) => e.userId === profile.userId)}
              exercises={exercises}
              canCreate={isAdmin}
              onChanged={onChanged}
              onRetry={onChanged}
            />
          </Stack>
        </Tabs.Panel>
      </Tabs>

      {assignOpen && (
        <ClientRoutineFormModal
          userId={profile.userId}
          routines={(routines ?? []).map((r) => ({ value: String(r.id), label: r.name }))}
          hasActive={ownRoutines.some((r) => r.active)}
          save={(body) => clientRoutinesApi.create(token, body).then(() => undefined)}
          onClose={() => setAssignOpen(false)}
          onSaved={() => {
            setAssignOpen(false);
            onChanged();
          }}
        />
      )}

      {editing && (
        <ClientFormModal
          token={token}
          client={profile}
          users={users}
          takenUserIds={new Set()}
          clientLabel={label}
          onClose={() => setEditing(false)}
          onSaved={() => {
            setEditing(false);
            onChanged();
          }}
        />
      )}

      {membershipFormOpen && (
        <MembershipFormModal
          token={token}
          clientOptions={clientOptions}
          plans={plans}
          memberships={memberships}
          presetUserId={profile.userId}
          onClose={() => setMembershipFormOpen(false)}
          onSaved={() => {
            setMembershipFormOpen(false);
            onChanged();
          }}
        />
      )}

      {paymentFormOpen && (
        <PaymentFormModal
          token={token}
          clientOptions={clientOptions}
          memberships={memberships}
          membershipLabelOf={membershipLabel}
          currencyOfMembership={(m) => plans.find((plan) => plan.id === m.membershipPlanId)?.currency ?? DEFAULT_CURRENCY}
          presetUserId={profile.userId}
          onClose={() => setPaymentFormOpen(false)}
          onSaved={() => {
            setPaymentFormOpen(false);
            onChanged();
          }}
        />
      )}
    </Stack>
  );
}

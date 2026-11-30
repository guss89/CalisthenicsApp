import { Alert, Button, Group, Stack, TextInput, Title } from '@mantine/core';
import type { ClientProfile, UserResponse } from '@calisthenics/shared';
import { useCallback, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router';
import { deleteClient, getClients } from '../api/clients';
import { errorMessage } from '../api/http';
import { getMemberships } from '../api/clientMemberships';
import { getUsers } from '../api/users';
import { useAuth } from '../auth/useAuth';
import { ClientFormModal } from '../components/clients/ClientFormModal';
import { ClientList } from '../components/clients/ClientList';
import { ConfirmDeleteModal } from '../components/common/ConfirmDeleteModal';
import { DataState } from '../components/common/DataState';
import { useLoad } from '../hooks/useLoad';
import { colorTokens } from '../theme';
import { fullName } from '../utils/names';

// Estado del modal de alta/edición: null = cerrado, 'new' = alta, un cliente = edición.
type FormState = { mode: 'new' } | { mode: 'edit'; client: ClientProfile } | null;

export function ClientsPage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const token = session?.token ?? '';
  const role = session?.role ?? null;

  // Solo ADMIN puede listar usuarios; para otros roles queda en null.
  const load = useCallback(async () => {
    const [clients, memberships, users] = await Promise.all([
      getClients(token),
      getMemberships(token),
      role === 'ADMIN' ? getUsers(token).catch(() => null) : Promise.resolve(null),
    ]);
    return { clients, memberships, users };
  }, [token, role]);

  const { data, error, loading, reload } = useLoad(load);
  const clients = data?.clients ?? null;
  const users: UserResponse[] | null = data?.users ?? null;
  const memberships = data?.memberships ?? [];

  const [form, setForm] = useState<FormState>(null);
  const [toDelete, setToDelete] = useState<ClientProfile | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [search, setSearch] = useState('');

  const usersById = useMemo(() => new Map((users ?? []).map((user) => [user.id, user])), [users]);
  const takenUserIds = useMemo(() => new Set((clients ?? []).map((client) => client.userId)), [clients]);

  // Nombre visible de un cliente: el del usuario si se pudo cargar, o un texto de respaldo.
  function clientLabel(client: ClientProfile): string {
    const user = usersById.get(client.userId);
    return user ? fullName(user) : t('clients.userFallback', { id: client.userId });
  }

  function clientEmail(client: ClientProfile): string {
    return usersById.get(client.userId)?.email ?? '—';
  }

  function membershipOf(client: ClientProfile) {
    return memberships.find((m) => m.userId === client.userId && m.status === 'ACTIVE')?.status ?? null;
  }

  // La API no filtra: la búsqueda se aplica en el cliente.
  const term = search.trim().toLowerCase();
  const visible = (clients ?? []).filter(
    (client) => term === '' || `${clientLabel(client)} ${clientEmail(client)}`.toLowerCase().includes(term),
  );

  async function handleDelete() {
    if (!toDelete) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      await deleteClient(token, toDelete.id);
      setToDelete(null);
      reload();
    } catch (err) {
      setActionError(errorMessage(err, t('clients.deleteError')));
    } finally {
      setDeleting(false);
    }
  }

  const openNew = () => setForm({ mode: 'new' });

  return (
    <Stack>
      <Group justify="space-between" wrap="wrap">
        <Title order={2}>{t('clients.title')}</Title>
        {role === 'ADMIN' && <Button onClick={openNew}>{t('clients.newClient')}</Button>}
      </Group>

      {actionError && <Alert color={colorTokens.danger}>{actionError}</Alert>}

      <TextInput
        label={t('clients.search')}
        value={search}
        onChange={(event) => setSearch(event.currentTarget.value)}
      />

      <DataState
        loading={loading}
        error={error !== null ? errorMessage(error, t('clients.loadError')) : null}
        onRetry={reload}
        isEmpty={clients !== null && clients.length === 0}
        emptyMessage={role === 'COACH' ? t('clients.emptyCoach') : t('clients.emptyAdmin')}
        emptyAction={role === 'ADMIN' ? <Button onClick={openNew}>{t('clients.newClient')}</Button> : null}
      >
        {visible.length === 0 ? (
          <Alert>{t('clients.noResults')}</Alert>
        ) : (
          <ClientList
            clients={visible}
            labelOf={clientLabel}
            emailOf={clientEmail}
            membershipOf={membershipOf}
            onOpen={(client) => navigate(`/clientes/${client.id}`)}
            onEdit={(client) => setForm({ mode: 'edit', client })}
            onDelete={setToDelete}
            canManage={role === 'ADMIN'}
          />
        )}
      </DataState>

      {form && (
        <ClientFormModal
          key={form.mode === 'edit' ? `edit-${form.client.id}` : 'new'}
          token={token}
          client={form.mode === 'edit' ? form.client : null}
          users={users}
          takenUserIds={takenUserIds}
          clientLabel={form.mode === 'edit' ? clientLabel(form.client) : ''}
          onClose={() => setForm(null)}
          onSaved={() => {
            setForm(null);
            reload();
          }}
        />
      )}

      <ConfirmDeleteModal
        opened={toDelete !== null}
        title={t('clients.deleteTitle')}
        message={toDelete ? t('clients.deleteConfirm', { name: clientLabel(toDelete) }) : ''}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setToDelete(null)}
      />
    </Stack>
  );
}

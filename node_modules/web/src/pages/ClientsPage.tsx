import { Alert, Button, Group, Loader, Modal, Stack, Table, Text, Title } from '@mantine/core';
import type { ClientProfile, UserResponse } from '@calisthenics/shared';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { deleteClient, getClients } from '../api/clients';
import { errorMessage } from '../api/http';
import { getUsers } from '../api/users';
import { useAuth } from '../auth/useAuth';
import { ClientFormModal } from '../components/clients/ClientFormModal';

// Estado del modal de alta/edición: null = cerrado, 'new' = alta, un cliente = edición.
type FormState = { mode: 'new' } | { mode: 'edit'; client: ClientProfile } | null;

function formatNumber(value: number | null): string {
  return value === null ? '—' : String(value);
}

export function ClientsPage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const token = session?.token ?? null;
  const role = session?.role ?? null;

  const [clients, setClients] = useState<ClientProfile[] | null>(null);
  // Solo ADMIN puede listar usuarios; para otros roles queda en null.
  const [users, setUsers] = useState<UserResponse[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [form, setForm] = useState<FormState>(null);
  const [toDelete, setToDelete] = useState<ClientProfile | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const usersById = useMemo(() => new Map((users ?? []).map((user) => [user.id, user])), [users]);
  const takenUserIds = useMemo(() => new Set((clients ?? []).map((client) => client.userId)), [clients]);

  // Nombre visible de un cliente: el del usuario si se pudo cargar, o un texto de respaldo.
  function clientLabel(client: ClientProfile): string {
    const user = usersById.get(client.userId);
    return user ? `${user.name} ${user.lastName ?? ''}`.trim() : t('clients.userFallback', { id: client.userId });
  }

  useEffect(() => {
    if (!token || !role) {
      return;
    }
    let cancelled = false;
    const usersRequest = role === 'ADMIN' ? getUsers(token).catch(() => null) : Promise.resolve(null);

    Promise.all([getClients(token), usersRequest])
      .then(([clientsData, usersData]) => {
        if (!cancelled) {
          setClients(clientsData);
          setUsers(usersData);
          setLoadError(null);
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoadError(error);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [token, role, reloadKey]);

  function reload() {
    setReloadKey((key) => key + 1);
  }

  async function handleDelete() {
    if (!token || !toDelete) {
      return;
    }
    setDeleting(true);
    setActionError(null);
    try {
      await deleteClient(token, toDelete.id);
      setToDelete(null);
      reload();
    } catch (error) {
      setActionError(errorMessage(error, t('clients.deleteError')));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <Stack>
      <Group justify="space-between">
        <Title order={2}>{t('clients.title')}</Title>
        <Button onClick={() => setForm({ mode: 'new' })}>{t('clients.newClient')}</Button>
      </Group>

      {actionError && <Alert color="red">{actionError}</Alert>}

      {loadError !== null && <Alert color="red">{errorMessage(loadError, t('clients.loadError'))}</Alert>}

      {loadError === null && clients === null && <Loader />}

      {clients !== null && clients.length === 0 && <Text c="dimmed">{t('clients.empty')}</Text>}

      {clients !== null && clients.length > 0 && (
        <Table striped highlightOnHover withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t('clients.colName')}</Table.Th>
              <Table.Th>{t('clients.colEmail')}</Table.Th>
              <Table.Th>{t('clients.colInitialWeight')}</Table.Th>
              <Table.Th>{t('clients.colInitialHeight')}</Table.Th>
              <Table.Th>{t('clients.colActions')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {clients.map((client) => (
              <Table.Tr key={client.id}>
                <Table.Td>{clientLabel(client)}</Table.Td>
                <Table.Td>{usersById.get(client.userId)?.email ?? '—'}</Table.Td>
                <Table.Td>{formatNumber(client.initialWeight)}</Table.Td>
                <Table.Td>{formatNumber(client.initialHeight)}</Table.Td>
                <Table.Td>
                  <Group gap="xs">
                    <Button size="xs" variant="light" onClick={() => setForm({ mode: 'edit', client })}>
                      {t('common.edit')}
                    </Button>
                    <Button size="xs" variant="light" color="red" onClick={() => setToDelete(client)}>
                      {t('common.delete')}
                    </Button>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}

      {form && token && (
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

      <Modal opened={toDelete !== null} onClose={() => setToDelete(null)} title={t('clients.deleteTitle')} centered>
        <Stack>
          <Text>{toDelete ? t('clients.deleteConfirm', { name: clientLabel(toDelete) }) : ''}</Text>
          <Group justify="flex-end">
            <Button variant="default" onClick={() => setToDelete(null)} disabled={deleting}>
              {t('common.cancel')}
            </Button>
            <Button color="red" onClick={handleDelete} loading={deleting}>
              {t('common.delete')}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Stack>
  );
}

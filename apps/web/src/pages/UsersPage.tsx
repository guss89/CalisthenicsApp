import { Drawer, Group, Select, Stack, Text, TextInput, Title } from '@mantine/core';
import type { Role, UserResponse } from '@calisthenics/shared';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { getUsers } from '../api/users';
import { errorMessage } from '../api/http';
import { useAuth } from '../auth/useAuth';
import { DataState } from '../components/common/DataState';
import { UserList } from '../components/users/UserList';
import { useLanguage } from '../i18n/useLanguage';

type RoleFilter = 'ALL' | Role;

const ROLES: Role[] = ['ADMIN', 'COACH', 'CLIENT'];

export function UsersPage() {
  const { session } = useAuth();
  const { t } = useTranslation();
  const language = useLanguage();
  const token = session?.token ?? null;

  const [users, setUsers] = useState<UserResponse[] | null>(null);
  const [loadError, setLoadError] = useState<unknown>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [roleFilter, setRoleFilter] = useState<RoleFilter>('ALL');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<UserResponse | null>(null);

  useEffect(() => {
    if (!token) {
      return;
    }
    let cancelled = false;
    getUsers(token)
      .then((data) => {
        if (!cancelled) {
          setUsers(data);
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
  }, [token, reloadKey]);

  // La API no filtra: el rol y la búsqueda se aplican en el cliente.
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (users ?? []).filter(
      (user) =>
        (roleFilter === 'ALL' || user.role === roleFilter) &&
        (term === '' || `${user.name} ${user.lastName} ${user.username} ${user.email}`.toLowerCase().includes(term)),
    );
  }, [users, roleFilter, search]);

  function reload() {
    setLoadError(null);
    setReloadKey((key) => key + 1);
  }

  const roleOptions = [
    { value: 'ALL', label: t('users.allRoles') },
    ...ROLES.map((role) => ({ value: role, label: t(`roles.${role}`) })),
  ];

  const dateFormatter = new Intl.DateTimeFormat(language === 'en' ? 'en-US' : 'es-MX', { dateStyle: 'medium' });

  return (
    <Stack>
      <Title order={2}>{t('users.title')}</Title>
      <Text size="sm" c="dimmed">
        {t('users.pendingApi')}
      </Text>

      <Group align="flex-end" wrap="wrap">
        <Select
          label={t('users.filterRole')}
          value={roleFilter}
          onChange={(value) => setRoleFilter((value as RoleFilter | null) ?? 'ALL')}
          data={roleOptions}
          allowDeselect={false}
          style={{ minWidth: 200 }}
        />
        <TextInput
          label={t('users.search')}
          value={search}
          onChange={(event) => setSearch(event.currentTarget.value)}
          style={{ flex: 1, minWidth: 220 }}
        />
      </Group>

      <DataState
        loading={loadError === null && users === null}
        error={loadError !== null ? errorMessage(loadError, t('users.loadError')) : null}
        onRetry={reload}
        isEmpty={users !== null && users.length === 0}
        emptyMessage={t('users.empty')}
      >
        {filtered.length === 0 ? (
          <Text c="dimmed">{t('users.noResults')}</Text>
        ) : (
          <UserList users={filtered} onSelect={setSelected} />
        )}
      </DataState>

      <Drawer opened={selected !== null} onClose={() => setSelected(null)} title={t('users.detailTitle')} position="right">
        {selected && (
          <Stack>
            <DetailRow label={t('users.colName')} value={`${selected.name} ${selected.lastName}`} />
            <DetailRow label={t('users.colUsername')} value={selected.username} />
            <DetailRow label={t('users.colEmail')} value={selected.email} />
            <DetailRow label={t('users.colPhone')} value={selected.phone} />
            <DetailRow label={t('users.colRole')} value={t(`roles.${selected.role}`)} />
            <DetailRow label={t('users.colStatus')} value={t(selected.active ? 'users.active' : 'users.inactive')} />
            <DetailRow label={t('users.createdAt')} value={dateFormatter.format(new Date(selected.createdAt))} />
          </Stack>
        )}
      </Drawer>
    </Stack>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <Group justify="space-between" wrap="nowrap" align="flex-start">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={500} ta="right">
        {value}
      </Text>
    </Group>
  );
}

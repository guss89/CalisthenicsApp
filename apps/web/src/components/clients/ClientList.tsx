import { Button, Group, Text } from '@mantine/core';
import type { ClientProfile, MembershipStatus } from '@calisthenics/shared';
import { useTranslation } from 'react-i18next';
import { colorTokens } from '../../theme';
import { MembershipStatusBadge } from '../common/StatusBadges';
import { ResponsiveList } from '../common/ResponsiveList';

interface ClientListProps {
  clients: ClientProfile[];
  labelOf: (client: ClientProfile) => string;
  emailOf: (client: ClientProfile) => string;
  // Estado de la membresía activa del cliente, o null si no tiene ninguna.
  membershipOf: (client: ClientProfile) => MembershipStatus | null;
  onOpen: (client: ClientProfile) => void;
  onEdit: (client: ClientProfile) => void;
  onDelete: (client: ClientProfile) => void;
  // Solo ADMIN edita y elimina perfiles de cliente (COACH solo consulta).
  canManage: boolean;
}

function formatNumber(value: number | null): string {
  return value === null ? '—' : String(value);
}

export function ClientList({ clients, labelOf, emailOf, membershipOf, onOpen, onEdit, onDelete, canManage }: ClientListProps) {
  const { t } = useTranslation();

  function membershipCell(client: ClientProfile) {
    const status = membershipOf(client);
    return status ? <MembershipStatusBadge status={status} /> : <Text size="sm" c="dimmed">{t('clients.noMembership')}</Text>;
  }

  function actions(client: ClientProfile) {
    return (
      <Group gap="xs">
        <Button size="xs" variant="light" onClick={() => onOpen(client)}>
          {t('clients.openDetail')}
        </Button>
        {canManage && (
          <>
            <Button size="xs" variant="light" onClick={() => onEdit(client)}>
              {t('common.edit')}
            </Button>
            <Button size="xs" variant="light" color={colorTokens.danger} onClick={() => onDelete(client)}>
              {t('common.delete')}
            </Button>
          </>
        )}
      </Group>
    );
  }

  return (
    <ResponsiveList
      items={clients}
      getKey={(client) => client.id}
      columns={[
        { key: 'name', header: t('clients.colName'), cell: (client) => labelOf(client) },
        { key: 'email', header: t('clients.colEmail'), cell: (client) => emailOf(client) },
        { key: 'membership', header: t('clients.colMembership'), cell: membershipCell },
        { key: 'weight', header: t('clients.colInitialWeight'), align: 'right', cell: (client) => formatNumber(client.initialWeight) },
        { key: 'height', header: t('clients.colInitialHeight'), align: 'right', cell: (client) => formatNumber(client.initialHeight) },
        { key: 'actions', header: t('clients.colActions'), cell: actions },
      ]}
      card={(client) => (
        <>
          <Text fw={500}>{labelOf(client)}</Text>
          <Text size="sm" c="dimmed">
            {emailOf(client)}
          </Text>
          <Group gap="xs" mt="xs">
            {membershipCell(client)}
          </Group>
          <Text size="sm" mt="xs">
            {t('clients.colInitialWeight')}: {formatNumber(client.initialWeight)} · {t('clients.colInitialHeight')}:{' '}
            {formatNumber(client.initialHeight)}
          </Text>
          <Group mt="sm">{actions(client)}</Group>
        </>
      )}
    />
  );
}

import { Badge, Box, Group, Paper, Stack, Table, Text } from '@mantine/core';
import type { Role, UserResponse } from '@calisthenics/shared';
import { useTranslation } from 'react-i18next';
import { colorTokens } from '../../theme';
import { fullName } from '../../utils/names';

const roleColor: Record<Role, string> = {
  ADMIN: colorTokens.danger,
  COACH: colorTokens.primary,
  CLIENT: colorTokens.accent,
};

function RoleBadge({ role }: { role: Role }) {
  const { t } = useTranslation();
  return (
    <Badge color={roleColor[role]} variant="light">
      {t(`roles.${role}`)}
    </Badge>
  );
}

function StatusBadge({ active }: { active: boolean }) {
  const { t } = useTranslation();
  return (
    <Badge color={active ? colorTokens.success : colorTokens.neutral} variant="light">
      {t(active ? 'users.active' : 'users.inactive')}
    </Badge>
  );
}

interface UserListProps {
  users: UserResponse[];
  onSelect: (user: UserResponse) => void;
}

// Solo lectura: la fila (o tarjeta) abre el panel de detalle.
export function UserList({ users, onSelect }: UserListProps) {
  const { t } = useTranslation();

  return (
    <>
      <Box visibleFrom="sm">
        <Table striped highlightOnHover withTableBorder>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t('users.colName')}</Table.Th>
              <Table.Th>{t('users.colUsername')}</Table.Th>
              <Table.Th>{t('users.colEmail')}</Table.Th>
              <Table.Th>{t('users.colPhone')}</Table.Th>
              <Table.Th>{t('users.colRole')}</Table.Th>
              <Table.Th>{t('users.colStatus')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {users.map((user) => (
              <Table.Tr
                key={user.id}
                tabIndex={0}
                style={{ cursor: 'pointer' }}
                onClick={() => onSelect(user)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    onSelect(user);
                  }
                }}
              >
                <Table.Td>{fullName(user)}</Table.Td>
                <Table.Td>{user.username}</Table.Td>
                <Table.Td>{user.email}</Table.Td>
                <Table.Td>{user.phone || '—'}</Table.Td>
                <Table.Td>
                  <RoleBadge role={user.role} />
                </Table.Td>
                <Table.Td>
                  <StatusBadge active={user.active} />
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      </Box>

      <Stack hiddenFrom="sm">
        {users.map((user) => (
          <Paper
            key={user.id}
            component="button"
            type="button"
            withBorder
            p="md"
            style={{ textAlign: 'left', width: '100%', cursor: 'pointer' }}
            onClick={() => onSelect(user)}
          >
            <Stack gap="xs">
              <Group justify="space-between" wrap="nowrap">
                <Text fw={500}>{fullName(user)}</Text>
                <RoleBadge role={user.role} />
              </Group>
              <Text size="sm" c="dimmed">
                {user.email}
              </Text>
              <StatusBadge active={user.active} />
            </Stack>
          </Paper>
        ))}
      </Stack>
    </>
  );
}

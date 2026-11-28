import { AppShell, Burger, Button, Group, NavLink, Title } from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import type { Role } from '@calisthenics/shared';
import { useTranslation } from 'react-i18next';
import { NavLink as RouterNavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth';
import { LanguageSwitcher } from '../components/LanguageSwitcher';

interface NavItem {
  labelKey: 'nav.home' | 'nav.clients';
  to: string;
  // Si se indica, solo lo ven estos roles.
  roles?: Role[];
}

const navItems: NavItem[] = [
  { labelKey: 'nav.home', to: '/' },
  { labelKey: 'nav.clients', to: '/clientes', roles: ['ADMIN', 'COACH'] },
];

export function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure();
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const visibleItems = navItems.filter((item) => !item.roles || (session && item.roles.includes(session.role)));

  function handleSignOut() {
    signOut();
    navigate('/login', { replace: true });
  }

  return (
    <AppShell
      header={{ height: 60 }}
      navbar={{ width: 240, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding="md"
    >
      <AppShell.Header>
        <Group h="100%" px="md" justify="space-between">
          <Group>
            <Burger opened={opened} onClick={toggle} hiddenFrom="sm" size="sm" />
            <Title order={3}>{t('common.appName')}</Title>
          </Group>
          <Group>
            <LanguageSwitcher />
            <Button variant="subtle" onClick={handleSignOut}>
              {t('common.signOut')}
            </Button>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="xs">
        {visibleItems.map((item) => (
          <NavLink
            key={item.to}
            component={RouterNavLink}
            to={item.to}
            end={item.to === '/'}
            label={t(item.labelKey)}
            onClick={close}
          />
        ))}
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}

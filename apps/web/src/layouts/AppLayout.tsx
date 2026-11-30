import {
  AppShell,
  Burger,
  Button,
  Group,
  NavLink,
  Text,
  Title,
  useComputedColorScheme,
  useMantineColorScheme,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import type { Role } from '@calisthenics/shared';
import { Fragment } from 'react';
import { useTranslation } from 'react-i18next';
import { NavLink as RouterNavLink, Outlet, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { CursesIcon, type CursesIconName } from '../components/common/CursesIcon';
import { CursesLogo } from '../components/common/CursesLogo';

interface NavItem {
  labelKey:
    | 'nav.home'
    | 'nav.clients'
    | 'nav.users'
    | 'nav.plans'
    | 'nav.memberships'
    | 'nav.payments'
    | 'nav.myMembership'
    | 'nav.routines'
    | 'nav.catalogs'
    | 'nav.myRoutine'
    | 'nav.myProgress';
  to: string;
  // Si se indica, solo lo ven estos roles.
  roles?: Role[];
  // Sección de la barra lateral (docs/diseno-frontend/02). Se muestra un encabezado al cambiar de sección.
  section?: 'nav.operation' | 'nav.account' | 'nav.catalogs';
  // Icono de la marca CURSES (CURSES-tema-animaciones-iconos.md, sección 6.2). 'logo' = cráneo.
  icon: CursesIconName | 'logo';
}

const navItems: NavItem[] = [
  { labelKey: 'nav.home', to: '/', icon: 'logo' },
  { labelKey: 'nav.users', to: '/usuarios', roles: ['ADMIN'], section: 'nav.operation', icon: 'usuarios' },
  { labelKey: 'nav.clients', to: '/clientes', roles: ['ADMIN', 'COACH'], section: 'nav.operation', icon: 'clientes' },
  { labelKey: 'nav.plans', to: '/planes', roles: ['ADMIN'], section: 'nav.operation', icon: 'planes' },
  { labelKey: 'nav.memberships', to: '/membresias', roles: ['ADMIN'], section: 'nav.operation', icon: 'membresia' },
  { labelKey: 'nav.payments', to: '/pagos', roles: ['ADMIN'], section: 'nav.operation', icon: 'pagos' },
  { labelKey: 'nav.routines', to: '/rutinas', roles: ['ADMIN', 'COACH'], section: 'nav.operation', icon: 'rutina' },
  { labelKey: 'nav.catalogs', to: '/catalogos', roles: ['ADMIN', 'COACH'], section: 'nav.catalogs', icon: 'catalogos' },
  { labelKey: 'nav.myMembership', to: '/mi-membresia', roles: ['CLIENT'], section: 'nav.account', icon: 'membresia' },
  { labelKey: 'nav.myRoutine', to: '/mi-rutina', roles: ['CLIENT'], section: 'nav.account', icon: 'dominadas' },
  { labelKey: 'nav.myProgress', to: '/mi-progreso', roles: ['CLIENT'], section: 'nav.account', icon: 'progreso' },
];

export function AppLayout() {
  const [opened, { toggle, close }] = useDisclosure();
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const { toggleColorScheme } = useMantineColorScheme();
  const computedColorScheme = useComputedColorScheme('light');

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
            <Title order={3} visibleFrom="sm">
              {t('common.appName')}
            </Title>
          </Group>
          <Group>
            <LanguageSwitcher />
            <Button variant="subtle" onClick={() => toggleColorScheme()}>
              {t(computedColorScheme === 'dark' ? 'common.lightMode' : 'common.darkMode')}
            </Button>
            <Button variant="subtle" onClick={handleSignOut}>
              {t('common.signOut')}
            </Button>
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar p="xs">
        <CursesLogo size={36} className="curses-logo-float" />
        {visibleItems.map((item, index) => {
          const startsSection = item.section !== undefined && item.section !== visibleItems[index - 1]?.section;
          return (
            <Fragment key={item.to}>
              {startsSection && (
                <Text size="xs" fw={600} c="dimmed" tt="uppercase" mt="sm" px="sm">
                  {t(item.section!)}
                </Text>
              )}
              <NavLink
                component={RouterNavLink}
                to={item.to}
                end={item.to === '/'}
                label={t(item.labelKey)}
                leftSection={
                  item.icon === 'logo' ? (
                    <CursesLogo size={22} withWordmark={false} />
                  ) : (
                    <CursesIcon name={item.icon} size={18} />
                  )
                }
                onClick={close}
              />
            </Fragment>
          );
        })}
      </AppShell.Navbar>

      <AppShell.Main>
        <Outlet />
      </AppShell.Main>
    </AppShell>
  );
}

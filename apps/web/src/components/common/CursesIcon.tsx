import {
  IconArrowBarUp,
  IconBooks,
  IconCalendar,
  IconCategory,
  IconClipboardList,
  IconCreditCard,
  IconFlame,
  IconIdBadge2,
  IconTrendingUp,
  IconUserCheck,
  IconUsers,
  type IconProps,
  type TablerIcon,
} from '@tabler/icons-react';

export type CursesIconName =
  | 'dominadas' | 'rutina' | 'progreso' | 'clientes' | 'membresia'
  | 'pagos' | 'planes' | 'catalogos' | 'usuarios' | 'racha' | 'calendario';

// Iconos de Tabler (@tabler/icons-react). Heredan el color del texto (currentColor).
const ICONS: Record<CursesIconName, TablerIcon> = {
  dominadas: IconArrowBarUp,
  rutina: IconClipboardList,
  progreso: IconTrendingUp,
  clientes: IconUsers,
  membresia: IconIdBadge2,
  pagos: IconCreditCard,
  planes: IconCategory,
  catalogos: IconBooks,
  usuarios: IconUserCheck,
  racha: IconFlame,
  calendario: IconCalendar,
};

interface Props extends IconProps {
  name: CursesIconName;
  size?: number;
}

export function CursesIcon({ name, size = 22, ...rest }: Props) {
  const Icon = ICONS[name];
  return <Icon size={size} stroke={2} aria-hidden="true" {...rest} />;
}

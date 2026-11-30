import { Badge } from '@mantine/core';
import type { MembershipStatus, PaymentStatus } from '@calisthenics/shared';
import { useTranslation } from 'react-i18next';
import { colorTokens } from '../../theme';
import { CursesIcon, type CursesIconName } from './CursesIcon';

// Estado con color y texto (nunca solo color). El icono es solo refuerzo (regla 2).

const membershipColor: Record<MembershipStatus, string> = {
  ACTIVE: colorTokens.success,
  EXPIRED: colorTokens.neutral,
  CANCELLED: colorTokens.danger,
};

const membershipIcon: Record<MembershipStatus, CursesIconName | null> = {
  ACTIVE: 'racha',
  EXPIRED: 'calendario',
  CANCELLED: null,
};

const paymentColor: Record<PaymentStatus, string> = {
  PAID: colorTokens.success,
  PENDING: colorTokens.warning,
};

const paymentIcon: Record<PaymentStatus, CursesIconName> = {
  PAID: 'pagos',
  PENDING: 'calendario',
};

export function MembershipStatusBadge({ status }: { status: MembershipStatus }) {
  const { t } = useTranslation();
  const icon = membershipIcon[status];
  return (
    <Badge color={membershipColor[status]} variant="light" leftSection={icon && <CursesIcon name={icon} size={12} />}>
      {t(`memberships.statuses.${status}`)}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { t } = useTranslation();
  return (
    <Badge color={paymentColor[status]} variant="light" leftSection={<CursesIcon name={paymentIcon[status]} size={12} />}>
      {t(`payments.statuses.${status}`)}
    </Badge>
  );
}

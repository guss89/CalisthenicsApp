import { Badge } from '@mantine/core';
import type { MembershipStatus, PaymentStatus } from '@calisthenics/shared';
import { useTranslation } from 'react-i18next';
import { colorTokens } from '../../theme';

// Estado con color y texto (nunca solo color), según docs/diseno-frontend/01.

const membershipColor: Record<MembershipStatus, string> = {
  ACTIVE: colorTokens.success,
  EXPIRED: colorTokens.neutral,
  CANCELLED: colorTokens.danger,
};

const paymentColor: Record<PaymentStatus, string> = {
  PAID: colorTokens.success,
  PENDING: colorTokens.warning,
};

export function MembershipStatusBadge({ status }: { status: MembershipStatus }) {
  const { t } = useTranslation();
  return (
    <Badge color={membershipColor[status]} variant="light">
      {t(`memberships.statuses.${status}`)}
    </Badge>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  const { t } = useTranslation();
  return (
    <Badge color={paymentColor[status]} variant="light">
      {t(`payments.statuses.${status}`)}
    </Badge>
  );
}

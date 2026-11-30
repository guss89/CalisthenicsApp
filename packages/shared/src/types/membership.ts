export type MembershipStatus = 'ACTIVE' | 'EXPIRED' | 'CANCELLED';

// Respuesta de /api/v1/membership-plans.
export interface MembershipPlan {
  id: number;
  name: string;
  price: number;
  durationDays: number;
  createdAt: string | null;
  // Moneda del importe ('MXN' | 'USD'). Opcional hasta que la API la exponga.
  currency?: 'MXN' | 'USD';
}

export interface MembershipPlanRequest {
  name: string;
  price: number;
  durationDays: number;
  // Moneda del importe ('MXN' | 'USD'). Opcional hasta que la API la exponga.
  currency?: 'MXN' | 'USD';
}

// Respuesta de /api/v1/client-memberships. No trae el nombre del plan: se cruza con MembershipPlan.
// endDate lo calcula la API: startDate + durationDays - 1.
export interface ClientMembership {
  id: number;
  userId: number;
  membershipPlanId: number;
  startDate: string;
  endDate: string;
  status: MembershipStatus;
  createdAt: string | null;
}

export interface ClientMembershipRequest {
  userId: number;
  membershipPlanId: number;
  startDate: string;
  // Opcional en alta (la API usa ACTIVE). Obligatorio en PUT, que reemplaza el registro completo.
  status?: MembershipStatus;
}

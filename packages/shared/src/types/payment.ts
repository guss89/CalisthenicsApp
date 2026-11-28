export type PaymentStatus = 'PAID' | 'PENDING';

// Respuesta de /api/v1/client-payments. La API no tiene campo de moneda.
export interface ClientPayment {
  id: number;
  amount: number;
  paymentMethod: string | null;
  paymentDate: string;
  status: PaymentStatus;
  reference: string | null;
  notes: string | null;
  createdAt: string | null;
  userId: number;
  clientMembershipId: number;
}

export interface ClientPaymentRequest {
  userId: number;
  clientMembershipId: number;
  amount: number;
  paymentDate: string;
  paymentMethod: string | null;
  // Si no se envía, la API lo guarda como PAID.
  status?: PaymentStatus;
  reference: string | null;
  notes: string | null;
}

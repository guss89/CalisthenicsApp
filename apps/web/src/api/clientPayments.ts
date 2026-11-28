import type { ClientPayment, ClientPaymentRequest } from '@calisthenics/shared';
import { apiRequest } from './http';

const BASE = '/api/v1/client-payments';

// Sin userId devuelve todos los pagos; con userId, solo los de ese usuario.
export function getPayments(token: string, userId?: number): Promise<ClientPayment[]> {
  const query = userId !== undefined ? `?userId=${userId}` : '';
  return apiRequest<ClientPayment[]>(`${BASE}${query}`, { token });
}

export function createPayment(token: string, body: ClientPaymentRequest): Promise<ClientPayment> {
  return apiRequest<ClientPayment>(BASE, { method: 'POST', body, token });
}

// Borrado físico: el pago desaparece de la base de datos.
export function deletePayment(token: string, id: number): Promise<void> {
  return apiRequest<void>(`${BASE}/${id}`, { method: 'DELETE', token });
}

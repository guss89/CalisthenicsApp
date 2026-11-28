import type { ClientMembership, ClientMembershipRequest } from '@calisthenics/shared';
import { apiRequest } from './http';

const BASE = '/api/v1/client-memberships';

// Sin userId devuelve todas las membresías; con userId, solo las de ese usuario.
export function getMemberships(token: string, userId?: number): Promise<ClientMembership[]> {
  const query = userId !== undefined ? `?userId=${userId}` : '';
  return apiRequest<ClientMembership[]>(`${BASE}${query}`, { token });
}

export function createMembership(token: string, body: ClientMembershipRequest): Promise<ClientMembership> {
  return apiRequest<ClientMembership>(BASE, { method: 'POST', body, token });
}

// PUT reemplaza el registro: hay que enviar todos los campos, también el status.
export function updateMembership(token: string, id: number, body: ClientMembershipRequest): Promise<ClientMembership> {
  return apiRequest<ClientMembership>(`${BASE}/${id}`, { method: 'PUT', body, token });
}

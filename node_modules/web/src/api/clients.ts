import type { ClientProfile, ClientProfileRequest } from '@calisthenics/shared';
import { apiRequest } from './http';

const BASE = '/api/v1/clients';

export function getClients(token: string): Promise<ClientProfile[]> {
  return apiRequest<ClientProfile[]>(BASE, { token });
}

export function createClient(token: string, body: ClientProfileRequest): Promise<ClientProfile> {
  return apiRequest<ClientProfile>(BASE, { method: 'POST', body, token });
}

export function updateClient(token: string, id: number, body: ClientProfileRequest): Promise<ClientProfile> {
  return apiRequest<ClientProfile>(`${BASE}/${id}`, { method: 'PUT', body, token });
}

export function deleteClient(token: string, id: number): Promise<void> {
  return apiRequest<void>(`${BASE}/${id}`, { method: 'DELETE', token });
}

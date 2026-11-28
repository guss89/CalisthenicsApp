import type { UserResponse } from '@calisthenics/shared';
import { apiRequest } from './http';

// Solo ADMIN puede listar usuarios en la API.
export function getUsers(token: string): Promise<UserResponse[]> {
  return apiRequest<UserResponse[]>('/api/v1/users', { token });
}

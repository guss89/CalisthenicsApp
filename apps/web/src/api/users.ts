import type { Role, UserResponse } from '@calisthenics/shared';
import { apiRequest } from './http';

const BASE = '/api/v1/users';

// Solo ADMIN puede usar /api/v1/users (listar, crear, editar y eliminar).
export function getUsers(token: string): Promise<UserResponse[]> {
  return apiRequest<UserResponse[]>(BASE, { token });
}

// Cuerpo de alta y edición (UserRequest / UserUpdateRequest de la API).
// En edición la contraseña es opcional: si se omite, no cambia.
export interface UserBody {
  name: string;
  lastName: string | null;
  username: string;
  email: string;
  phone: string | null;
  role: Role;
  active: boolean;
  password?: string;
}

export function createUser(token: string, body: UserBody): Promise<UserResponse> {
  return apiRequest<UserResponse>(BASE, { method: 'POST', body, token });
}

export function updateUser(token: string, id: number, body: UserBody): Promise<UserResponse> {
  return apiRequest<UserResponse>(`${BASE}/${id}`, { method: 'PUT', body, token });
}

export function deleteUser(token: string, id: number): Promise<void> {
  return apiRequest<void>(`${BASE}/${id}`, { method: 'DELETE', token });
}


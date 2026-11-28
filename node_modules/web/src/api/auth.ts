import type { LoginRequest, LoginResponse, RegisterRequest, UserResponse } from '@calisthenics/shared';
import { apiRequest } from './http';

export function login(body: LoginRequest): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/auth/login', { method: 'POST', body });
}

export function register(body: RegisterRequest): Promise<UserResponse> {
  return apiRequest<UserResponse>('/auth/register', { method: 'POST', body });
}

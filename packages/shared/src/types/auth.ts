export type Role = 'ADMIN' | 'COACH' | 'CLIENT';

export interface LoginResponse {
  token: string;
  role: Role;
  userId: number;
}

export interface UserResponse {
  id: number;
  name: string;
  lastName: string | null;
  username: string;
  email: string;
  phone: string | null;
  role: Role;
  active: boolean;
  createdAt: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegisterRequest {
  name: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  password: string;
  // La API lo guarda tal cual: el registro público siempre envía CLIENT.
  role: Role;
}

export type Role = 'ADMIN' | 'COACH' | 'CLIENT';

export interface LoginResponse {
  token: string;
  role: Role;
  userId: number;
}

export interface UserResponse {
  id: number;
  name: string;
  lastName: string;
  username: string;
  email: string;
  phone: string;
  role: Role;
  active: boolean;
  createdAt: string;
}
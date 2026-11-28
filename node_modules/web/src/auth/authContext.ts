import { createContext } from 'react';
import type { Role } from '@calisthenics/shared';

export interface Session {
  token: string;
  role: Role;
  userId: number;
}

export interface AuthContextValue {
  session: Session | null;
  signIn: (session: Session) => void;
  signOut: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

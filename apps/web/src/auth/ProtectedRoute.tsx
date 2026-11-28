import type { Role } from '@calisthenics/shared';
import { Navigate, Outlet, useLocation } from 'react-router';
import { Forbidden } from '../components/common/Forbidden';
import { useAuth } from './useAuth';

interface ProtectedRouteProps {
  // Si se indica, solo estos roles pueden entrar. Si no, basta con estar autenticado.
  roles?: Role[];
}

export function ProtectedRoute({ roles }: ProtectedRouteProps) {
  const { session } = useAuth();
  const location = useLocation();

  if (!session) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (roles && !roles.includes(session.role)) {
    return <Forbidden />;
  }

  return <Outlet />;
}

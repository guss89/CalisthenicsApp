import { Navigate, Route, Routes } from 'react-router';
import { ProtectedRoute } from './auth/ProtectedRoute';
import { AppLayout } from './layouts/AppLayout';
import { ClientsPage } from './pages/ClientsPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { UsersPage } from './pages/UsersPage';
import { ClientDetailPage } from './pages/ClientDetailPage';
import { MembershipsPage } from './pages/MembershipsPage';
import { MyMembershipPage } from './pages/MyMembershipPage';
import { PaymentsPage } from './pages/PaymentsPage';
import { PlansPage } from './pages/PlansPage';
import { CatalogsPage } from './pages/CatalogsPage';
import { MyRoutinePage } from './pages/MyRoutinePage';
import { RoutineDetailPage } from './pages/RoutineDetailPage';
import { MyProgressPage } from './pages/MyProgressPage';
import { RoutinesPage } from './pages/RoutinesPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<HomePage />} />

          <Route element={<ProtectedRoute roles={['ADMIN']} />}>
            <Route path="usuarios" element={<UsersPage />} />
            <Route path="planes" element={<PlansPage />} />
            <Route path="membresias" element={<MembershipsPage />} />
            <Route path="pagos" element={<PaymentsPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['CLIENT']} />}>
            <Route path="mi-membresia" element={<MyMembershipPage />} />
            <Route path="mi-rutina" element={<MyRoutinePage />} />
            <Route path="mi-progreso" element={<MyProgressPage />} />
          </Route>

          <Route element={<ProtectedRoute roles={['ADMIN', 'COACH']} />}>
            <Route path="clientes" element={<ClientsPage />} />
            <Route path="clientes/:id" element={<ClientDetailPage />} />
            <Route path="catalogos" element={<CatalogsPage />} />
            <Route path="rutinas" element={<RoutinesPage />} />
            <Route path="rutinas/:id" element={<RoutineDetailPage />} />
          </Route>
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

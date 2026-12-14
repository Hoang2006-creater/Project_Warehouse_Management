import { Route, Routes } from 'react-router-dom';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { AUTH_ROUTES } from '@/utils/constants';
import { ForbiddenPage } from './ForbiddenPage';
import { GuestRoute } from './GuestRoute';
import { NotFoundPage } from './NotFoundPage';
import { ProtectedRoute } from './ProtectedRoute';
import { RootRedirect } from './RootRedirect';

export function AppRouter() {
  return (
    <Routes>
      <Route path={AUTH_ROUTES.ROOT} element={<RootRedirect />} />

      <Route element={<GuestRoute />}>
        <Route path={AUTH_ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={AUTH_ROUTES.REGISTER} element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route path={AUTH_ROUTES.DASHBOARD} element={<DashboardPage />} />
      </Route>

      <Route path={AUTH_ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

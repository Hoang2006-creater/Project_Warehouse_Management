import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/store/authStore';
import { AUTH_ROUTES } from '@/utils/constants';

/**
 * Allows Login / Register forms to render immediately without blocking
 * on the background session restore check. Redirects to Dashboard as soon
 * as an authenticated session is confirmed.
 */
export function GuestRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  if (isAuthenticated) {
    return <Navigate to={AUTH_ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}

import { Navigate, Outlet } from 'react-router-dom';
import { LoadingScreen } from '@/components/common/LoadingScreen';
import { useAuthStore } from '@/features/auth/store/authStore';
import { AUTH_ROUTES } from '@/utils/constants';

export function GuestRoute() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAuthInitialized = useAuthStore((s) => s.isAuthInitialized);

  if (!isAuthInitialized) {
    return <LoadingScreen />;
  }

  if (isAuthenticated) {
    return <Navigate to={AUTH_ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}

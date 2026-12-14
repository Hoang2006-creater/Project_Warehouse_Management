import { Navigate } from 'react-router-dom';
import { LoadingScreen } from '@/components/common/LoadingScreen';
import { useAuthStore } from '@/features/auth/store/authStore';
import { AUTH_ROUTES } from '@/utils/constants';

export function RootRedirect() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isAuthInitialized = useAuthStore((s) => s.isAuthInitialized);

  if (!isAuthInitialized) {
    return <LoadingScreen />;
  }

  return <Navigate to={isAuthenticated ? AUTH_ROUTES.DASHBOARD : AUTH_ROUTES.LOGIN} replace />;
}

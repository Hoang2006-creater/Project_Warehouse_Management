import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { LoadingScreen } from '@/components/common/LoadingScreen';
import { Button } from '@/components/ui/button';
import { useOnboardingStatusQuery } from '@/features/onboarding/hooks/useOnboarding';
import { AUTH_ROUTES, getOnboardingRouteForStep } from '@/utils/constants';

export function OnboardingGuard({ mode = 'require_completed' }) {
  const location = useLocation();
  const { data: status, isLoading, isError, refetch } = useOnboardingStatusQuery();

  if (isLoading) {
    return <LoadingScreen />;
  }

  if (isError || !status) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-center">
        <AlertCircle className="h-10 w-10 text-error" />
        <h2 className="text-headline-sm text-on-surface">
          Không thể tải trạng thái thiết lập cửa hàng
        </h2>
        <p className="max-w-md text-body-md text-on-surface-variant">
          Vui lòng kiểm tra kết nối mạng tới máy chủ và thử tải lại.
        </p>
        <Button type="button" onClick={() => refetch()}>
          <RefreshCw className="h-4 w-4" />
          <span>Thử lại</span>
        </Button>
      </div>
    );
  }

  if (mode === 'require_completed') {
    if (!status.onboardingCompleted) {
      const target = getOnboardingRouteForStep(status.currentStep);
      return <Navigate to={target} replace />;
    }
    return <Outlet />;
  }

  // mode === 'require_incomplete' (onboarding wizard routes)
  if (status.onboardingCompleted) {
    return <Navigate to={AUTH_ROUTES.DASHBOARD} replace />;
  }

  if (
    !status.hasStore &&
    location.pathname !== AUTH_ROUTES.ONBOARDING_STORE
  ) {
    return <Navigate to={AUTH_ROUTES.ONBOARDING_STORE} replace />;
  }

  if (
    status.hasStore &&
    !status.store?.businessType &&
    location.pathname === AUTH_ROUTES.ONBOARDING_CATEGORIES
  ) {
    return <Navigate to={AUTH_ROUTES.ONBOARDING_BUSINESS_TYPE} replace />;
  }

  return <Outlet />;
}

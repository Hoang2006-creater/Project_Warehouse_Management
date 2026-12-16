import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { useAuthStore } from '@/features/auth/store/authStore';
import { AUTH_ROUTES } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import { OnboardingStepper } from '../components/OnboardingStepper';
import { StoreInformationForm } from '../components/StoreInformationForm';
import { useOnboardingStatusQuery, useSaveOnboardingStoreMutation } from '../hooks/useOnboarding';

export function StoreSetupPage() {
  const navigate = useNavigate();
  const user = useAuthStore((s) => s.user);
  const { data: status } = useOnboardingStatusQuery();
  const saveStoreMutation = useSaveOnboardingStoreMutation();

  const handleSubmit = async (payload) => {
    try {
      await saveStoreMutation.mutateAsync(payload);
      toast.success('Đã lưu thông tin cửa hàng');
      navigate(AUTH_ROUTES.ONBOARDING_BUSINESS_TYPE, { replace: true });
    } catch (error) {
      const parsed = parseApiError(error, 'Không thể lưu thông tin cửa hàng. Vui lòng thử lại.');
      toast.error(parsed.message);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <OnboardingStepper currentStep={1} />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <StoreInformationForm
          initialStore={status?.store}
          ownerEmail={user?.email}
          isSubmitting={saveStoreMutation.isPending}
          onSubmit={handleSubmit}
        />
      </main>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft, ArrowRight, Loader2, RefreshCw, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { AUTH_ROUTES } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import { BusinessTypeCard } from '../components/BusinessTypeCard';
import { OnboardingStepper } from '../components/OnboardingStepper';
import {
  useBusinessTypesQuery,
  useOnboardingStatusQuery,
  useSaveOnboardingBusinessTypeMutation,
  useSuggestedCategoriesQuery,
} from '../hooks/useOnboarding';

export function BusinessTypePage() {
  const navigate = useNavigate();
  const { data: status } = useOnboardingStatusQuery();
  const {
    data: businessTypes = [],
    isLoading,
    isError,
    refetch,
  } = useBusinessTypesQuery();
  const saveBusinessTypeMutation = useSaveOnboardingBusinessTypeMutation();

  const [selectedId, setSelectedId] = useState(status?.store?.businessType?.id ?? null);

  useEffect(() => {
    if (status?.store?.businessType?.id && !selectedId) {
      setSelectedId(status.store.businessType.id);
    }
  }, [status, selectedId]);

  const selectedType = businessTypes.find((bt) => bt.id === selectedId) || null;
  const { data: previewCategories = [] } = useSuggestedCategoriesQuery(selectedId);

  const handleContinue = async () => {
    if (!selectedId) {
      toast.error('Vui lòng chọn loại hình kinh doanh phù hợp');
      return;
    }
    try {
      await saveBusinessTypeMutation.mutateAsync({ businessTypeId: selectedId });
      toast.success('Đã lưu loại hình kinh doanh');
      navigate(AUTH_ROUTES.ONBOARDING_CATEGORIES, { replace: true });
    } catch (error) {
      const parsed = parseApiError(error, 'Không thể lưu loại hình kinh doanh. Vui lòng thử lại.');
      toast.error(parsed.message);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <OnboardingStepper currentStep={2} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <div>
          <h1 className="text-headline-lg-mobile font-bold text-on-surface sm:text-headline-lg">
            Chọn loại hình kinh doanh của cửa hàng
          </h1>
          <p className="mt-1.5 text-body-md text-on-surface-variant">
            Sổ Quầy sẽ gợi ý bộ danh mục sản phẩm phù hợp nhất với mô hình kinh doanh của{' '}
            <span className="font-semibold text-on-surface">
              {status?.store?.name || 'cửa hàng bạn'}
            </span>
            .
          </p>
        </div>

        {isLoading && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-40 animate-pulse rounded-2xl border border-outline-variant/40 bg-surface-container-lowest p-5"
              />
            ))}
          </div>
        )}

        {isError && (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-error/30 bg-error-container/40 p-8 text-center">
            <AlertCircle className="h-8 w-8 text-error" />
            <p className="text-title-md text-on-surface">
              Không thể tải danh sách loại hình kinh doanh
            </p>
            <Button type="button" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              <span>Thử lại</span>
            </Button>
          </div>
        )}

        {!isLoading && !isError && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {businessTypes.map((bt) => (
              <BusinessTypeCard
                key={bt.id}
                businessType={bt}
                selected={bt.id === selectedId}
                disabled={saveBusinessTypeMutation.isPending}
                onSelect={(item) => setSelectedId(item.id)}
              />
            ))}
          </div>
        )}

        {/* Preview banner matching Stitch NH1-05 */}
        {selectedType && previewCategories.length > 0 && (
          <div className="rounded-2xl border border-primary/30 bg-primary-fixed/20 p-5">
            <div className="flex items-center gap-2 text-title-md font-semibold text-on-primary-fixed-variant">
              <Sparkles className="h-4 w-4 text-primary" />
              <span>Danh mục gợi ý cho {selectedType.name}</span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {previewCategories.map((cat) => (
                <span
                  key={cat.name}
                  className="rounded-full border border-primary/25 bg-surface-container-lowest px-3 py-1 text-label-sm font-medium text-on-surface"
                >
                  {cat.name}
                </span>
              ))}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 pt-5">
          <Button
            type="button"
            variant="outline"
            disabled={saveBusinessTypeMutation.isPending}
            onClick={() => navigate(AUTH_ROUTES.ONBOARDING_STORE)}
            className="h-11"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại bước trước</span>
          </Button>

          <Button
            type="button"
            disabled={!selectedId || saveBusinessTypeMutation.isPending}
            onClick={handleContinue}
            className="h-11 min-w-[180px] px-6"
          >
            {saveBusinessTypeMutation.isPending ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <span>Tiếp tục</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </main>
    </div>
  );
}

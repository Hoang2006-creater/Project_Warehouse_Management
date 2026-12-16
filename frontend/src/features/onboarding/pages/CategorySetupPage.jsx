import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, SkipForward } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { AUTH_ROUTES } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import { OnboardingStepper } from '../components/OnboardingStepper';
import { SuggestedCategories } from '../components/SuggestedCategories';
import {
  useCompleteOnboardingMutation,
  useOnboardingStatusQuery,
  useSaveOnboardingCategoriesMutation,
  useSuggestedCategoriesQuery,
} from '../hooks/useOnboarding';

export function CategorySetupPage() {
  const navigate = useNavigate();
  const { data: status } = useOnboardingStatusQuery();
  const businessTypeId = status?.store?.businessType?.id;

  const { data: suggestions = [], isLoading } = useSuggestedCategoriesQuery(businessTypeId);
  const saveCategoriesMutation = useSaveOnboardingCategoriesMutation();
  const completeMutation = useCompleteOnboardingMutation();

  const [selectedNames, setSelectedNames] = useState([]);
  const [initialized, setInitialized] = useState(false);
  const [customCategories, setCustomCategories] = useState([]);

  useEffect(() => {
    if (!initialized && suggestions.length > 0) {
      setSelectedNames(suggestions.map((s) => s.name));
      setInitialized(true);
    }
  }, [suggestions, initialized]);

  const isBusy = saveCategoriesMutation.isPending || completeMutation.isPending;

  const handleToggleName = (name) => {
    setSelectedNames((prev) =>
      prev.includes(name) ? prev.filter((item) => item !== name) : [...prev, name]
    );
  };

  const handleFinish = async (skipCategories = false) => {
    try {
      if (!skipCategories) {
        const chosenSuggestions = suggestions
          .filter((s) => selectedNames.includes(s.name))
          .map((s, idx) => ({
            name: s.name,
            description: s.description,
            sortOrder: s.sortOrder ?? idx + 1,
          }));
        const customItems = customCategories.map((c, idx) => ({
          name: c.name,
          description: c.description,
          sortOrder: chosenSuggestions.length + idx + 1,
        }));
        const combined = [...chosenSuggestions, ...customItems];

        if (combined.length > 0) {
          await saveCategoriesMutation.mutateAsync({ categories: combined });
        }
      }

      await completeMutation.mutateAsync();
      toast.success('Thiết lập cửa hàng hoàn tất! Chào mừng đến với Sổ Quầy.');
      navigate(AUTH_ROUTES.DASHBOARD, { replace: true });
    } catch (error) {
      const parsed = parseApiError(error, 'Không thể hoàn tất thiết lập. Vui lòng thử lại.');
      toast.error(parsed.message);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <OnboardingStepper currentStep={3} />

      <main className="mx-auto max-w-6xl space-y-6 px-4 py-6 sm:px-6 lg:px-8 lg:py-10">
        <div>
          <h1 className="text-headline-lg-mobile font-bold text-on-surface sm:text-headline-lg">
            Khởi tạo danh mục sản phẩm
          </h1>
          <p className="mt-1.5 text-body-md text-on-surface-variant">
            Chọn nhanh các danh mục phù hợp cho{' '}
            <span className="font-semibold text-on-surface">
              {status?.store?.businessType?.name || 'cửa hàng của bạn'}
            </span>{' '}
            hoặc bỏ qua để tự thêm sau.
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm sm:p-8">
          {isLoading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="h-20 animate-pulse rounded-xl bg-surface-container-low" />
              ))}
            </div>
          ) : (
            <SuggestedCategories
              suggestions={suggestions}
              selectedNames={selectedNames}
              onToggleName={handleToggleName}
              onSelectAll={() => setSelectedNames(suggestions.map((s) => s.name))}
              onClearAll={() => setSelectedNames([])}
              customCategories={customCategories}
              onAddCustom={(item) => setCustomCategories((prev) => [...prev, item])}
              onRemoveCustom={(name) =>
                setCustomCategories((prev) => prev.filter((item) => item.name !== name))
              }
              disabled={isBusy}
            />
          )}

          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 pt-5">
            <Button
              type="button"
              variant="outline"
              disabled={isBusy}
              onClick={() => navigate(AUTH_ROUTES.ONBOARDING_BUSINESS_TYPE)}
              className="h-11"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại</span>
            </Button>

            <div className="flex flex-wrap items-center gap-2.5">
              <Button
                type="button"
                variant="outline"
                disabled={isBusy}
                onClick={() => handleFinish(true)}
                className="h-11"
              >
                <SkipForward className="h-4 w-4" />
                <span>Bỏ qua bước này</span>
              </Button>

              <Button
                type="button"
                disabled={isBusy}
                onClick={() => handleFinish(false)}
                className="h-11 min-w-[200px] px-6"
              >
                {isBusy ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang hoàn tất...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Hoàn tất &amp; Vào Tổng quan</span>
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

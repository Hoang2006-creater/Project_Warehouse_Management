import { Check, LogOut } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useLogoutMutation } from '@/features/auth/hooks/useAuth';
import { cn } from '@/lib/utils';
import { AUTH_ROUTES } from '@/utils/constants';

const STEPS = [
  { step: 1, title: 'Thông tin cửa hàng', subtitle: 'Tên, địa chỉ & liên hệ' },
  { step: 2, title: 'Loại hình kinh doanh', subtitle: 'Chọn mô hình phù hợp' },
  { step: 3, title: 'Danh mục gợi ý', subtitle: 'Tạo nhanh nhóm sản phẩm' },
];

export function OnboardingStepper({ currentStep = 1 }) {
  const navigate = useNavigate();
  const logoutMutation = useLogoutMutation();

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      toast.success('Đăng xuất thành công');
    } catch {
      toast.info('Phiên đăng nhập đã được kết thúc');
    } finally {
      navigate(AUTH_ROUTES.LOGIN, { replace: true });
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-outline-variant/60 bg-surface-container-lowest/95 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <BrandLogo variant="on-light" size="sm" />

        <nav aria-label="Tiến độ thiết lập cửa hàng" className="hidden items-center gap-3 md:flex">
          {STEPS.map((item, idx) => {
            const isCompleted = currentStep > item.step;
            const isActive = currentStep === item.step;

            return (
              <div key={item.step} className="flex items-center gap-3">
                <div className="flex items-center gap-2.5">
                  <div
                    className={cn(
                      'flex h-8 w-8 items-center justify-center rounded-full text-label-md font-bold transition-colors',
                      isCompleted && 'bg-primary text-on-primary',
                      isActive && 'bg-primary text-on-primary ring-4 ring-primary-fixed/60',
                      !isCompleted && !isActive && 'bg-surface-container-low text-outline'
                    )}
                  >
                    {isCompleted ? <Check className="h-4 w-4" /> : item.step}
                  </div>
                  <div className="text-left">
                    <p
                      className={cn(
                        'text-label-md font-semibold leading-tight',
                        isActive || isCompleted ? 'text-on-surface' : 'text-outline'
                      )}
                    >
                      {item.title}
                    </p>
                    <p className="text-[11px] text-outline">{item.subtitle}</p>
                  </div>
                </div>
                {idx < STEPS.length - 1 && (
                  <div
                    className={cn(
                      'h-0.5 w-8 rounded-full',
                      currentStep > item.step ? 'bg-primary' : 'bg-outline-variant/60'
                    )}
                  />
                )}
              </div>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          <span className="rounded-full bg-primary-fixed/50 px-2.5 py-1 text-label-sm font-semibold text-on-primary-fixed-variant md:hidden">
            Bước {currentStep}/3
          </span>
          <button
            type="button"
            onClick={handleLogout}
            disabled={logoutMutation.isPending}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-label-md text-on-surface-variant transition-colors hover:bg-error-container/50 hover:text-error"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Đăng xuất</span>
          </button>
        </div>
      </div>

      {/* Mobile progress bar */}
      <div className="h-1 w-full bg-surface-container-low md:hidden">
        <div
          className="h-full bg-primary transition-all duration-300"
          style={{ width: `${(currentStep / 3) * 100}%` }}
        />
      </div>
    </header>
  );
}

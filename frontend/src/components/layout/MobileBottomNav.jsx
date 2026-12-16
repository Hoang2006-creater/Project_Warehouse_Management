import { Coffee, CreditCard, FolderTree, LayoutDashboard, MoreHorizontal } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { AUTH_ROUTES } from '@/utils/constants';

export function MobileBottomNav({ onOpenMoreMenu }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isDashboard = location.pathname === AUTH_ROUTES.DASHBOARD;
  const isProducts = location.pathname.startsWith(AUTH_ROUTES.PRODUCTS);
  const isCategories = location.pathname.startsWith(AUTH_ROUTES.CATEGORIES);

  return (
    <nav
      aria-label="Điều hướng nhanh di động"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-end border-t border-outline-variant/40 bg-surface-container-lowest px-2 pb-2 pt-1.5 shadow-[0_-4px_16px_rgba(20,27,44,0.06)] lg:hidden"
    >
      <button
        type="button"
        onClick={() => navigate(AUTH_ROUTES.DASHBOARD)}
        className={cn(
          'flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px]',
          isDashboard ? 'font-semibold text-primary' : 'text-on-surface-variant'
        )}
      >
        <LayoutDashboard className="h-5 w-5" />
        <span>Tổng quan</span>
      </button>

      <button
        type="button"
        onClick={() => navigate(AUTH_ROUTES.PRODUCTS)}
        className={cn(
          'flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px]',
          isProducts ? 'font-semibold text-primary' : 'text-on-surface-variant'
        )}
      >
        <Coffee className="h-5 w-5" />
        <span>Sản phẩm</span>
      </button>

      <div className="-mt-5 flex flex-col items-center justify-end">
        <button
          type="button"
          aria-label="Bán hàng POS"
          onClick={() => toast.info('Chức năng "Bán hàng tại quầy POS" sẽ triển khai ở giai đoạn sau.')}
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-md transition-transform active:scale-95"
        >
          <CreditCard className="h-5 w-5" />
        </button>
        <span className="mt-1 text-[11px] font-semibold text-on-surface">Bán hàng</span>
      </div>

      <button
        type="button"
        onClick={() => navigate(AUTH_ROUTES.CATEGORIES)}
        className={cn(
          'flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px]',
          isCategories ? 'font-semibold text-primary' : 'text-on-surface-variant'
        )}
      >
        <FolderTree className="h-5 w-5" />
        <span>Danh mục</span>
      </button>

      <button
        type="button"
        onClick={onOpenMoreMenu}
        className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] text-on-surface-variant"
      >
        <MoreHorizontal className="h-5 w-5" />
        <span>Thêm</span>
      </button>
    </nav>
  );
}

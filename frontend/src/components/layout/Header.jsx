import { Bell, HelpCircle, Menu, Search, Store } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useOnboardingStatusQuery } from '@/features/onboarding/hooks/useOnboarding';
import { AUTH_ROUTES, SUPPORT_HOTLINE } from '@/utils/constants';
import { UserDropdown } from './UserDropdown';

function resolvePageTitle(pathname) {
  if (pathname === AUTH_ROUTES.POS) return 'Bán hàng tại quầy (POS)';
  if (pathname === AUTH_ROUTES.ORDERS) return 'Danh sách đơn hàng';
  if (pathname.startsWith('/orders/')) return 'Chi tiết đơn hàng';
  if (pathname === AUTH_ROUTES.PRODUCTS) return 'Quản lý sản phẩm';
  if (pathname === AUTH_ROUTES.PRODUCTS_CREATE) return 'Thêm sản phẩm';
  if (pathname.startsWith('/products/') && pathname.endsWith('/edit')) return 'Chỉnh sửa sản phẩm';
  if (pathname === AUTH_ROUTES.CATEGORIES) return 'Quản lý danh mục';
  if (pathname === AUTH_ROUTES.INGREDIENTS) return 'Quản lý nguyên liệu';
  if (pathname === AUTH_ROUTES.RECIPES) return 'Công thức & Định lượng món';
  if (pathname === AUTH_ROUTES.INVENTORY) return 'Tổng quan tồn kho';
  if (pathname === AUTH_ROUTES.STOCK_RECEIPTS) return 'Phiếu nhập kho';
  if (pathname === AUTH_ROUTES.STOCK_RECEIPTS_CREATE) return 'Tạo phiếu nhập kho';
  if (pathname.startsWith('/inventory/receipts/') && pathname.endsWith('/edit')) {
    return 'Chỉnh sửa phiếu nhập';
  }
  if (pathname.startsWith('/inventory/receipts/')) return 'Chi tiết phiếu nhập';
  if (pathname === AUTH_ROUTES.STOCK_ISSUES) return 'Phiếu xuất kho';
  if (pathname === AUTH_ROUTES.STOCK_ISSUES_CREATE) return 'Tạo phiếu xuất kho';
  if (pathname === AUTH_ROUTES.INVENTORY_HISTORY || pathname === AUTH_ROUTES.INVENTORY_MOVEMENTS) {
    return 'Lịch sử biến động kho';
  }
  if (pathname === AUTH_ROUTES.PAYMENTS_QR) return 'QR chung & Đối soát giao dịch';
  return 'Tổng quan';
}

export function Header({ onOpenMobileMenu }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { data: onboardingStatus } = useOnboardingStatusQuery();
  const store = onboardingStatus?.store;
  const pageTitle = resolvePageTitle(location.pathname);

  return (
    <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-outline-variant/60 bg-surface-container-lowest px-4 lg:h-[72px] lg:px-8">
      <div className="flex items-center gap-3 lg:gap-6">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Mở menu điều hướng"
          className="flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-low lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="lg:hidden">
          <BrandLogo variant="on-light" size="sm" />
        </div>

        <div className="hidden items-center gap-2 text-label-md lg:flex">
          <button
            type="button"
            onClick={() => navigate(AUTH_ROUTES.DASHBOARD)}
            className="text-outline hover:text-primary"
          >
            Trang chủ
          </button>
          <span className="text-outline-variant">/</span>
          <span className="font-semibold text-on-surface">{pageTitle}</span>
        </div>

        <div className="relative hidden w-64 md:block xl:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          <input
            type="text"
            readOnly
            onClick={() => navigate(AUTH_ROUTES.PRODUCTS)}
            placeholder="Tìm nhanh sản phẩm, mã SKU..."
            className="h-10 w-full cursor-pointer rounded-[10px] border border-outline-variant/70 bg-surface-bright pl-9 pr-4 text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 lg:gap-3">
        {store && (
          <div className="hidden items-center gap-2 rounded-full border border-primary-fixed bg-primary-fixed/40 px-3 py-1.5 text-label-sm font-semibold text-on-primary-fixed-variant sm:flex">
            <Store className="h-3.5 w-3.5 text-primary" />
            <span className="max-w-[180px] truncate">{store.name}</span>
          </div>
        )}

        <button
          type="button"
          title="Thông báo"
          aria-label="Thông báo"
          onClick={() => toast.info('Chưa có thông báo mới.')}
          className="relative flex h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-low"
        >
          <Bell className="h-5 w-5" />
        </button>

        <button
          type="button"
          title="Trợ giúp"
          aria-label="Trợ giúp"
          onClick={() => toast.info(`Tổng đài hỗ trợ Sổ Quầy: ${SUPPORT_HOTLINE}`)}
          className="hidden h-10 w-10 items-center justify-center rounded-lg text-on-surface-variant transition-colors hover:bg-surface-container-low sm:flex"
        >
          <HelpCircle className="h-5 w-5" />
        </button>

        <div className="mx-1 hidden h-6 w-px bg-outline-variant/60 sm:block" />

        <UserDropdown />
      </div>
    </header>
  );
}

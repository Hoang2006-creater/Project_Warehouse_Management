import { Bell, HelpCircle, Menu, Search } from 'lucide-react';
import { toast } from 'sonner';
import { BrandLogo } from '@/components/common/BrandLogo';
import { SUPPORT_HOTLINE } from '@/utils/constants';
import { UserDropdown } from './UserDropdown';

export function Header({ onOpenMobileMenu }) {
  return (
    <header className="sticky top-0 z-20 flex h-[60px] items-center justify-between border-b border-outline-variant/60 bg-surface-container-lowest px-4 lg:h-[72px] lg:px-8">
      {/* Left: Mobile Brand & Menu / Desktop Breadcrumb & Global Search */}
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
          <span className="text-outline">Trang chủ</span>
          <span className="text-outline-variant">/</span>
          <span className="font-semibold text-on-surface">Tổng quan</span>
        </div>

        <div className="relative hidden w-72 md:block xl:w-80">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          <input
            type="text"
            readOnly
            onClick={() =>
              toast.info('Tìm kiếm toàn cục sẽ khả dụng khi có dữ liệu sản phẩm và đơn hàng.')
            }
            placeholder="Tìm sản phẩm, đơn hàng, giao dịch..."
            className="h-10 w-full cursor-pointer rounded-[10px] border border-outline-variant/70 bg-surface-bright pl-9 pr-16 text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
          />
          <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-outline-variant/70 bg-surface-container-lowest px-1.5 py-0.5 text-[11px] font-medium text-outline">
            Ctrl + K
          </span>
        </div>
      </div>

      {/* Right: Phase Status, Notifications, Help, Profile */}
      <div className="flex items-center gap-2 lg:gap-3">
        <div className="hidden items-center gap-2 rounded-full border border-primary-fixed bg-primary-fixed/40 px-3 py-1.5 text-label-sm font-semibold text-on-primary-fixed-variant sm:flex">
          <span className="h-2 w-2 rounded-full bg-primary" />
          <span>Hệ thống · Đã xác thực</span>
        </div>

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

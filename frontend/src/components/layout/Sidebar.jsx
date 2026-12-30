import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bean,
  Boxes,
  ChefHat,
  ChevronsUpDown,
  Coffee,
  FolderTree,
  HelpCircle,
  History,
  Landmark,
  LayoutDashboard,
  LogOut,
  MonitorSmartphone,
  PackageMinus,
  PanelLeftClose,
  PanelLeftOpen,
  QrCode,
  ReceiptText,
  Settings,
  Sparkles,
  Store,
  TrendingUp,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { BrandLogo } from '@/components/common/BrandLogo';
import { useLogoutMutation } from '@/features/auth/hooks/useAuth';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useOnboardingStatusQuery } from '@/features/onboarding/hooks/useOnboarding';
import { cn } from '@/lib/utils';
import { AUTH_ROUTES } from '@/utils/constants';
import { formatRoleLabel, getInitials } from '@/utils/formatters';

const NAV_GROUPS = [
  {
    title: 'Tổng quan & Bán hàng',
    items: [
      { label: 'Tổng quan', icon: LayoutDashboard, path: AUTH_ROUTES.DASHBOARD },
      { label: 'Bán hàng tại quầy', icon: MonitorSmartphone, path: AUTH_ROUTES.POS },
      { label: 'Đơn hàng', icon: ReceiptText, path: AUTH_ROUTES.ORDERS },
    ],
  },
  {
    title: 'Quản lý',
    items: [
      { label: 'Sản phẩm', icon: Coffee, path: AUTH_ROUTES.PRODUCTS },
      { label: 'Danh mục', icon: FolderTree, path: AUTH_ROUTES.CATEGORIES },
      { label: 'Nguyên liệu', icon: Bean, path: AUTH_ROUTES.INGREDIENTS },
      { label: 'Công thức món', icon: ChefHat, path: AUTH_ROUTES.RECIPES },
      { label: 'Quản lý kho', icon: Boxes, path: AUTH_ROUTES.INVENTORY, exact: true },
      { label: 'Nhập kho', icon: Truck, path: AUTH_ROUTES.STOCK_RECEIPTS },
      { label: 'Xuất kho', icon: PackageMinus, path: AUTH_ROUTES.STOCK_ISSUES },
      { label: 'Lịch sử kho', icon: History, path: AUTH_ROUTES.INVENTORY_HISTORY },
    ],
  },
  {
    title: 'Tài chính',
    items: [
      { label: 'QR chung & Đối soát', icon: QrCode, path: AUTH_ROUTES.PAYMENTS_QR },
      { label: 'Giao dịch ngân hàng', icon: Landmark, path: AUTH_ROUTES.PAYMENTS_QR },
      { label: 'Chi phí', icon: Wallet },
      { label: 'Báo cáo doanh thu', icon: BarChart3 },
    ],
  },
  {
    title: 'Thông minh',
    items: [
      { label: 'Trợ lý AI', icon: Sparkles, accent: 'secondary' },
      { label: 'Dự báo tồn kho', icon: TrendingUp },
    ],
  },
];

export function Sidebar({ collapsed, onToggleCollapse, mobileOpen, onCloseMobile }) {
  const navigate = useNavigate();
  const location = useLocation();
  const user = useAuthStore((s) => s.user);
  const { data: onboardingStatus } = useOnboardingStatusQuery();
  const logoutMutation = useLogoutMutation();
  const [logoFailed, setLogoFailed] = useState(false);

  const store = onboardingStatus?.store;

  useEffect(() => {
    setLogoFailed(false);
  }, [store?.logoUrl]);

  const handleUpcomingClick = (label) => {
    toast.info(`Phân hệ "${label}" sẽ được triển khai ở giai đoạn tiếp theo.`);
    onCloseMobile();
  };

  const handleLogout = async () => {
    try {
      await logoutMutation.mutateAsync();
      toast.success('Đăng xuất thành công');
    } catch {
      toast.info('Phiên đăng nhập đã được kết thúc');
    } finally {
      onCloseMobile();
      navigate(AUTH_ROUTES.LOGIN, { replace: true });
    }
  };

  const isRouteActive = (item) => {
    if (!item?.path) return false;
    if (item.exact || item.path === AUTH_ROUTES.DASHBOARD) {
      return location.pathname === item.path;
    }
    return location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
  };

  const sidebarContent = (isMobileDrawer) => {
    const isCompact = !isMobileDrawer && collapsed;

    return (
      <div className="flex h-full select-none flex-col justify-between px-3.5 py-5">
        <div className="flex flex-col gap-4 overflow-y-auto pr-0.5">
          {/* Top Brand Header */}
          <div className="flex items-center justify-between px-1">
            {isCompact ? (
              <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
                <span className="text-title-md font-bold">SQ</span>
              </div>
            ) : (
              <BrandLogo variant="on-light" size="md" />
            )}

            {isMobileDrawer ? (
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={onCloseMobile}
                className="rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-low"
              >
                <X className="h-5 w-5" />
              </button>
            ) : (
              !isCompact && (
                <button
                  type="button"
                  onClick={onToggleCollapse}
                  title="Thu gọn thanh bên"
                  aria-label="Thu gọn thanh bên"
                  className="rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-low"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              )
            )}
          </div>

          {isCompact && (
            <button
              type="button"
              onClick={onToggleCollapse}
              title="Mở rộng thanh bên"
              aria-label="Mở rộng thanh bên"
              className="mx-auto rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-surface-container-low"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}

          {/* Active Store Card displaying real store name, business type & logo */}
          {!isCompact && (
            <div className="flex w-full items-center justify-between rounded-xl border border-outline-variant/60 bg-surface-bright p-2.5 text-left">
              <div className="flex min-w-0 items-center gap-2.5">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-primary-fixed/50 text-primary">
                  {store?.logoUrl && !logoFailed ? (
                    <img
                      src={store.logoUrl}
                      alt={store.name}
                      onError={() => setLogoFailed(true)}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <Store className="h-4 w-4" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-title-md text-on-surface">
                    {store?.name || 'Chưa có cửa hàng'}
                  </p>
                  <p className="truncate text-label-sm text-outline">
                    {store?.businessType?.name || 'Đang thiết lập'}
                  </p>
                </div>
              </div>
              <ChevronsUpDown className="h-4 w-4 shrink-0 text-outline" />
            </div>
          )}

          {/* Navigation Menu Groups */}
          <nav aria-label="Điều hướng chính" className="mt-1 flex flex-col gap-4">
            {NAV_GROUPS.map((group) => (
              <div key={group.title}>
                {!isCompact && (
                  <p className="mb-1.5 px-2.5 text-[11px] font-semibold uppercase tracking-wider text-outline">
                    {group.title}
                  </p>
                )}
                <ul className="space-y-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon;
                    const active = isRouteActive(item);
                    return (
                      <li key={item.label}>
                        <button
                          type="button"
                          title={isCompact ? item.label : undefined}
                          onClick={() => {
                            if (item.path) {
                              navigate(item.path);
                              onCloseMobile();
                            } else {
                              handleUpcomingClick(item.label);
                            }
                          }}
                          className={cn(
                            'flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-label-md transition-all',
                            isCompact && 'justify-center px-2',
                            active
                              ? 'bg-primary-fixed/60 font-semibold text-on-primary-fixed-variant'
                              : item.accent === 'secondary'
                                ? 'text-on-surface-variant hover:bg-secondary-fixed/40 hover:text-secondary'
                                : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                          )}
                        >
                          <Icon
                            className={cn(
                              'h-4 w-4 shrink-0',
                              active && 'text-primary',
                              item.accent === 'secondary' && 'text-secondary'
                            )}
                          />
                          {!isCompact && <span className="truncate">{item.label}</span>}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Sticky Area matching Stitch */}
        <div className="flex flex-col gap-1 border-t border-outline-variant/50 pt-3">
          <button
            type="button"
            onClick={() => handleUpcomingClick('Cài đặt')}
            className={cn(
              'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-label-md text-on-surface-variant transition-all hover:bg-surface-container-low hover:text-on-surface',
              isCompact && 'justify-center'
            )}
          >
            <Settings className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Cài đặt</span>}
          </button>

          <button
            type="button"
            onClick={() => handleUpcomingClick('Trung tâm hỗ trợ')}
            className={cn(
              'flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-label-md text-on-surface-variant transition-all hover:bg-surface-container-low hover:text-on-surface',
              isCompact && 'justify-center'
            )}
          >
            <HelpCircle className="h-4 w-4 shrink-0" />
            {!isCompact && <span>Trung tâm hỗ trợ</span>}
          </button>

          <div className="my-1.5 border-t border-outline-variant/50" />

          {user && (
            <div
              className={cn(
                'flex items-center gap-2.5 rounded-xl px-2 py-1.5',
                isCompact && 'justify-center px-0'
              )}
            >
              <Avatar className="h-8 w-8">
                {user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.fullName} />}
                <AvatarFallback className="text-[11px]">{getInitials(user.fullName)}</AvatarFallback>
              </Avatar>
              {!isCompact && (
                <div className="min-w-0 flex-1">
                  <p className="truncate text-title-md text-on-surface">{user.fullName}</p>
                  <p className="truncate text-[11px] text-outline">{formatRoleLabel(user.role)}</p>
                </div>
              )}
              {!isCompact && (
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={logoutMutation.isPending}
                  title="Đăng xuất"
                  aria-label="Đăng xuất"
                  className="rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-error-container/60 hover:text-error"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <>
      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-30 hidden h-screen border-r border-outline-variant/60 bg-surface-container-lowest transition-[width] duration-200 lg:block',
          collapsed ? 'w-[72px]' : 'w-60'
        )}
      >
        {sidebarContent(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            aria-hidden="true"
            onClick={onCloseMobile}
            className="fixed inset-0 bg-on-surface/40 backdrop-blur-[1px]"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] border-r border-outline-variant/60 bg-surface-container-lowest shadow-xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}

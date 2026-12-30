import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Bean,
  Boxes,
  Calendar,
  ChefHat,
  Clock,
  Coffee,
  FolderTree,
  History,
  LogOut,
  Mail,
  MapPin,
  MonitorSmartphone,
  PackagePlus,
  PackageX,
  Phone,
  Plus,
  QrCode,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Truck,
  Wallet,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { useCurrentUserQuery, useLogoutMutation } from '@/features/auth/hooks/useAuth';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useInventorySummaryQuery, useLowStockQuery } from '@/features/inventory/hooks/useInventory';
import { useOnboardingStatusQuery } from '@/features/onboarding/hooks/useOnboarding';
import { useBankTransactionsQuery } from '@/features/payments/hooks/usePayments';
import { useOrderSummaryQuery } from '@/features/pos/hooks/useOrders';
import { AUTH_ROUTES, STOCK_LEVEL_STATUS } from '@/utils/constants';
import {
  formatInventoryItemTypeLabel,
  formatQuantity,
  formatRoleLabel,
  formatShortDayMonth,
  formatStockLevelLabel,
  formatUnitCost,
  formatVietnamDateTime,
  formatVnd,
  getFirstName,
  getInitials,
  getVietnameseGreeting,
} from '@/utils/formatters';

const UPCOMING_MODULES = [
  {
    title: 'Quản lý Chi phí & Báo cáo tài chính nâng cao',
    description:
      'Ghi nhận chi phí vận hành, báo cáo doanh thu – lợi nhuận ròng theo tháng/năm và xuất báo cáo.',
    icon: BarChart3,
    badge: 'Giai đoạn tiếp theo',
    accentClass: 'bg-tertiary-fixed/70 text-tertiary',
  },
  {
    title: 'Trợ lý kinh doanh & Dự báo tồn kho AI',
    description:
      'Dự báo nguyên liệu sắp hết, phân tích xu hướng sản phẩm bán chạy và đề xuất số lượng cần nhập hàng.',
    icon: Sparkles,
    badge: 'AI · Giai đoạn sau',
    accentClass: 'bg-secondary-fixed text-secondary',
  },
];

export function DashboardPage() {
  const navigate = useNavigate();
  const storeUser = useAuthStore((s) => s.user);
  const { data: liveUser } = useCurrentUserQuery();
  const { data: onboardingStatus } = useOnboardingStatusQuery();
  const { data: inventorySummary, isLoading: summaryLoading } = useInventorySummaryQuery();
  const { data: lowStockItems = [], isLoading: lowStockLoading } = useLowStockQuery(5);
  const { data: orderSummary } = useOrderSummaryQuery();
  const { data: bankTxSummary } = useBankTransactionsQuery({ page: 0, size: 1 });
  const logoutMutation = useLogoutMutation();

  const user = liveUser ?? storeUser;
  const store = onboardingStatus?.store;
  const categoryCount = onboardingStatus?.categoryCount ?? 0;
  const productCount = onboardingStatus?.productCount ?? 0;

  const totalInventoryValue = inventorySummary?.totalInventoryValue ?? 0;
  const totalManagedItems = inventorySummary?.totalItems ?? 0;
  const lowStockCount = inventorySummary?.lowStockCount ?? 0;
  const outOfStockCount = inventorySummary?.outOfStockCount ?? 0;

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

  if (!user) {
    return null;
  }

  return (
    <DashboardLayout>
      {/* Welcome Header matching Stitch 01 - Dashboard Desktop & 02 - Mobile */}
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[28px] sm:leading-[36px]">
              {getVietnameseGreeting()}, {getFirstName(user.fullName)}!
            </h1>
            <p className="mt-0.5 text-body-md text-on-surface-variant">
              {store
                ? `Cửa hàng ${store.name} · ${store.businessType?.name || 'Đang hoạt động'}`
                : 'Chào mừng bạn đến với hệ thống quản lý bán hàng và tồn kho Sổ Quầy.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex h-10 items-center gap-2 rounded-[10px] border border-outline-variant/70 bg-surface-container-lowest px-3.5 text-label-md text-on-surface shadow-sm">
              <Calendar className="h-4 w-4 text-primary" />
              <span className="tabular-nums">Hôm nay · {formatShortDayMonth()}</span>
            </div>

            <Button
              type="button"
              onClick={() => navigate(AUTH_ROUTES.POS)}
              className="h-10 rounded-[10px]"
            >
              <MonitorSmartphone className="h-4 w-4" />
              <span>Bán hàng POS</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(AUTH_ROUTES.PAYMENTS_QR)}
              className="h-10 rounded-[10px]"
            >
              <QrCode className="h-4 w-4 text-primary" />
              <span>QR chung</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(AUTH_ROUTES.STOCK_RECEIPTS_CREATE)}
              className="h-10 rounded-[10px]"
            >
              <Truck className="h-4 w-4" />
              <span>Nhập kho nhanh</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={handleLogout}
              disabled={logoutMutation.isPending}
              className="h-10 rounded-[10px] border-outline-variant/70 text-error hover:border-error/40 hover:bg-error-container/40 hover:text-error"
            >
              <LogOut className="h-4 w-4" />
              <span>{logoutMutation.isPending ? 'Đang đăng xuất...' : 'Đăng xuất'}</span>
            </Button>
          </div>
        </div>
      </section>

      {/* Real Sales & QR Reconciliation KPI Row (T06-T08) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => navigate(AUTH_ROUTES.ORDERS)}
          className="flex flex-col justify-between rounded-2xl border border-primary/25 bg-primary-fixed/15 p-5 text-left shadow-sm transition-colors hover:border-primary"
        >
          <div className="flex items-center justify-between">
            <span className="text-label-md font-medium text-on-primary-fixed-variant">
              Doanh thu hôm nay
            </span>
            <MonitorSmartphone className="h-4 w-4 text-primary" />
          </div>
          <p className="mt-2.5 text-headline-lg font-bold tabular-nums text-primary">
            {formatVnd(orderSummary?.todayRevenue ?? 0)}
          </p>
          <p className="mt-1 text-label-sm text-on-surface-variant">
            {orderSummary?.todayOrderCount ?? 0} đơn hôm nay · Tổng {orderSummary?.totalOrderCount ?? 0}{' '}
            đơn
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate(AUTH_ROUTES.ORDERS)}
          className="flex flex-col justify-between rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 text-left shadow-sm transition-colors hover:border-tertiary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Lợi nhuận gộp hôm nay</span>
            <TrendingUp className="h-4 w-4 text-tertiary" />
          </div>
          <p className="mt-2.5 text-headline-lg font-bold tabular-nums text-tertiary">
            {formatVnd(orderSummary?.todayGrossProfit ?? 0)}
          </p>
          <p className="mt-1 text-label-sm text-outline">
            Giá vốn COGS: {formatVnd(orderSummary?.todayCost ?? 0)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate(AUTH_ROUTES.PAYMENTS_QR)}
          className="flex flex-col justify-between rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 text-left shadow-sm transition-colors hover:border-secondary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Giao dịch QR chờ đối soát</span>
            <QrCode className="h-4 w-4 text-secondary" />
          </div>
          <p className="mt-2.5 text-headline-lg font-bold tabular-nums text-secondary">
            {bankTxSummary?.pendingCount ?? 0}
          </p>
          <p className="mt-1 text-label-sm text-outline">
            Đã xác nhận: {bankTxSummary?.confirmedCount ?? 0} · Nhấn để đối soát &amp; trừ kho
          </p>
        </button>
      </section>

      {/* Real Inventory KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <button
          type="button"
          onClick={() => navigate(AUTH_ROUTES.INVENTORY)}
          className="flex flex-col justify-between rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 text-left shadow-sm transition-colors hover:border-primary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Tổng giá trị tồn kho</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary-fixed/50 text-primary">
              <Wallet className="h-4 w-4" />
            </span>
          </div>
          {summaryLoading ? (
            <div className="mt-3 h-8 w-36 animate-pulse rounded-lg bg-surface-container-low" />
          ) : (
            <p className="mt-3 text-headline-lg font-bold tabular-nums text-primary">
              {formatVnd(totalInventoryValue)}
            </p>
          )}
          <p className="mt-1 text-label-sm text-outline">
            Tính theo giá vốn bình quân gia quyền
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate(AUTH_ROUTES.INVENTORY)}
          className="flex flex-col justify-between rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 text-left shadow-sm transition-colors hover:border-tertiary/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Mặt hàng đang quản lý</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-tertiary-fixed/70 text-tertiary">
              <Boxes className="h-4 w-4" />
            </span>
          </div>
          {summaryLoading ? (
            <div className="mt-3 h-8 w-20 animate-pulse rounded-lg bg-surface-container-low" />
          ) : (
            <p className="mt-3 text-headline-lg font-bold tabular-nums text-on-surface">
              {totalManagedItems}
            </p>
          )}
          <p className="mt-1 text-label-sm text-outline">
            {inventorySummary?.ingredientCount ?? 0} nguyên liệu ·{' '}
            {inventorySummary?.directSaleProductCount ?? 0} SP bán trực tiếp
          </p>
        </button>

        <button
          type="button"
          onClick={() => navigate(AUTH_ROUTES.INVENTORY)}
          className="flex flex-col justify-between rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 text-left shadow-sm transition-colors hover:border-amber-400"
        >
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Mặt hàng sắp hết</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </div>
          {summaryLoading ? (
            <div className="mt-3 h-8 w-16 animate-pulse rounded-lg bg-surface-container-low" />
          ) : (
            <p className="mt-3 text-headline-lg font-bold tabular-nums text-amber-700">
              {lowStockCount}
            </p>
          )}
          <p className="mt-1 text-label-sm text-outline">Tồn kho nhỏ hơn hoặc bằng ngưỡng tối thiểu</p>
        </button>

        <button
          type="button"
          onClick={() => navigate(AUTH_ROUTES.INVENTORY)}
          className="flex flex-col justify-between rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 text-left shadow-sm transition-colors hover:border-error/50"
        >
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Mặt hàng đã hết</span>
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-error-container/70 text-error">
              <PackageX className="h-4 w-4" />
            </span>
          </div>
          {summaryLoading ? (
            <div className="mt-3 h-8 w-16 animate-pulse rounded-lg bg-surface-container-low" />
          ) : (
            <p className="mt-3 text-headline-lg font-bold tabular-nums text-error">
              {outOfStockCount}
            </p>
          )}
          <p className="mt-1 text-label-sm text-outline">Cần nhập bổ sung để duy trì hoạt động</p>
        </button>
      </section>

      {/* Store Profile & Real Catalog Summary Cards */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="rounded-2xl border border-outline-variant/60 bg-gradient-to-br from-primary via-primary to-on-primary-fixed-variant p-6 text-on-primary shadow-sm lg:col-span-1">
          <div className="flex items-center gap-3.5">
            <Avatar className="h-14 w-14 border-2 border-on-primary/30">
              {store?.logoUrl ? (
                <AvatarImage src={store.logoUrl} alt={store.name} />
              ) : (
                user.avatarUrl && <AvatarImage src={user.avatarUrl} alt={user.fullName} />
              )}
              <AvatarFallback className="bg-on-primary/15 text-headline-sm text-on-primary">
                {getInitials(store?.name || user.fullName)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <p className="text-label-sm text-primary-fixed">
                {store?.businessType?.name || 'Cửa hàng Sổ Quầy'}
              </p>
              <h2 className="truncate text-headline-md text-on-primary">
                {store?.name || user.fullName}
              </h2>
            </div>
          </div>

          <div className="mt-4 space-y-1.5 text-label-sm text-primary-fixed/90">
            {store?.address && (
              <p className="flex items-center gap-1.5 truncate">
                <MapPin className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{store.address}</span>
              </p>
            )}
            <p className="flex items-center gap-1.5 truncate">
              <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
              <span>
                {user.fullName} · {formatRoleLabel(user.role)}
              </span>
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-headline-sm text-on-surface">Danh mục &amp; Lối tắt nghiệp vụ</h2>
            <Badge variant="primary">Dữ liệu thực tế</Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <button
              type="button"
              onClick={() => navigate(AUTH_ROUTES.PRODUCTS)}
              className="flex items-center justify-between rounded-xl border border-outline-variant/60 bg-surface-bright p-4 text-left transition-colors hover:border-primary/50 hover:bg-primary-fixed/15"
            >
              <div>
                <p className="flex items-center gap-1.5 text-label-sm text-outline">
                  <Coffee className="h-4 w-4 text-primary" />
                  Sản phẩm
                </p>
                <p className="mt-1 text-display-lg-mobile font-bold tabular-nums text-on-surface">
                  {productCount}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-primary" />
            </button>

            <button
              type="button"
              onClick={() => navigate(AUTH_ROUTES.CATEGORIES)}
              className="flex items-center justify-between rounded-xl border border-outline-variant/60 bg-surface-bright p-4 text-left transition-colors hover:border-primary/50 hover:bg-primary-fixed/15"
            >
              <div>
                <p className="flex items-center gap-1.5 text-label-sm text-outline">
                  <FolderTree className="h-4 w-4 text-tertiary" />
                  Danh mục
                </p>
                <p className="mt-1 text-display-lg-mobile font-bold tabular-nums text-on-surface">
                  {categoryCount}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-tertiary" />
            </button>

            <button
              type="button"
              onClick={() => navigate(AUTH_ROUTES.RECIPES)}
              className="flex items-center justify-between rounded-xl border border-outline-variant/60 bg-surface-bright p-4 text-left transition-colors hover:border-primary/50 hover:bg-primary-fixed/15"
            >
              <div>
                <p className="flex items-center gap-1.5 text-label-sm text-outline">
                  <ChefHat className="h-4 w-4 text-secondary" />
                  Công thức &amp; NL
                </p>
                <p className="mt-1 text-display-lg-mobile font-bold tabular-nums text-on-surface">
                  {inventorySummary?.ingredientCount ?? 0}
                </p>
              </div>
              <ArrowRight className="h-4 w-4 text-secondary" />
            </button>
          </div>

          <dl className="mt-4 grid grid-cols-1 gap-3 border-t border-outline-variant/40 pt-4 text-label-md sm:grid-cols-3">
            <div className="flex items-center gap-2 text-on-surface-variant">
              <Mail className="h-4 w-4 shrink-0 text-outline" />
              <span className="truncate">{user.email}</span>
            </div>
            <div className="flex items-center gap-2 tabular-nums text-on-surface-variant">
              <Phone className="h-4 w-4 shrink-0 text-outline" />
              <span>{store?.phone || user.phone || 'Chưa cập nhật'}</span>
            </div>
            <div className="flex items-center gap-2 tabular-nums text-on-surface-variant">
              <Clock className="h-4 w-4 shrink-0 text-outline" />
              <span>{formatVietnamDateTime(user.lastLoginAt)}</span>
            </div>
          </dl>
        </div>
      </section>

      {/* Real Low-Stock & Out-of-Stock Alert List */}
      <section className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/40 pb-4">
          <div>
            <h2 className="text-headline-sm text-on-surface">
              Cảnh báo nguyên liệu &amp; hàng hóa sắp hết
            </h2>
            <p className="mt-0.5 text-body-md text-on-surface-variant">
              Theo dõi các mặt hàng có tồn kho bằng 0 hoặc thấp hơn ngưỡng tối thiểu để chủ động nhập
              kho.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => navigate(AUTH_ROUTES.INVENTORY_HISTORY)}
            >
              <History className="h-4 w-4" />
              <span>Lịch sử kho</span>
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={() => navigate(AUTH_ROUTES.STOCK_RECEIPTS_CREATE)}
            >
              <Truck className="h-4 w-4" />
              <span>Tạo phiếu nhập</span>
            </Button>
          </div>
        </div>

        {lowStockLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((idx) => (
              <div key={idx} className="h-14 animate-pulse rounded-xl bg-surface-container-low" />
            ))}
          </div>
        ) : lowStockItems.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-outline-variant/70 bg-surface-bright px-6 py-8 text-center">
            <Boxes className="h-8 w-8 text-primary" />
            <p className="text-title-md text-on-surface">
              {totalManagedItems === 0
                ? 'Chưa có mặt hàng nào được theo dõi tồn kho'
                : 'Tất cả mặt hàng đang ở mức tồn kho an toàn'}
            </p>
            <p className="max-w-md text-body-md text-on-surface-variant">
              {totalManagedItems === 0
                ? 'Hãy thêm nguyên liệu hoặc sản phẩm bán trực tiếp rồi tạo phiếu nhập kho đầu tiên.'
                : 'Bạn vẫn có thể xem tổng quan kho hoặc tạo phiếu nhập mới bất cứ lúc nào.'}
            </p>
            <div className="mt-2 flex flex-wrap justify-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => navigate(AUTH_ROUTES.INGREDIENTS)}
              >
                <Bean className="h-4 w-4" />
                <span>Quản lý nguyên liệu</span>
              </Button>
              <Button
                type="button"
                size="sm"
                variant="outline"
                onClick={() => navigate(AUTH_ROUTES.INVENTORY)}
              >
                <span>Xem tổng quan kho</span>
              </Button>
            </div>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant/40">
            {lowStockItems.map((item) => {
              const isOut = item.stockStatus === STOCK_LEVEL_STATUS.OUT_OF_STOCK;
              const targetItemId = item.ingredientId || item.productId;
              return (
                <div
                  key={`${item.itemType}-${targetItemId}`}
                  className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="truncate text-title-md text-on-surface">{item.itemName}</span>
                      <span className="rounded bg-surface-container-low px-1.5 py-0.5 font-mono text-[11px] text-on-surface-variant">
                        {item.itemCode}
                      </span>
                      <span
                        className={
                          isOut
                            ? 'rounded-full bg-error-container/70 px-2.5 py-0.5 text-[11px] font-semibold text-error'
                            : 'rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800'
                        }
                      >
                        {formatStockLevelLabel(item.stockStatus)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-label-sm text-outline">
                      {formatInventoryItemTypeLabel(item.itemType)} · Ngưỡng tối thiểu:{' '}
                      <span className="font-medium tabular-nums text-on-surface-variant">
                        {formatQuantity(item.minimumStock)} {item.unitName}
                      </span>
                      {Number(item.averageCost) > 0 && (
                        <>
                          {' '}
                          · Giá vốn:{' '}
                          <span className="font-medium tabular-nums text-on-surface-variant">
                            {formatUnitCost(item.averageCost)}/{item.unitSymbol || item.unitName}
                          </span>
                        </>
                      )}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <p
                        className={
                          isOut
                            ? 'text-title-md font-bold tabular-nums text-error'
                            : 'text-title-md font-bold tabular-nums text-amber-700'
                        }
                      >
                        {formatQuantity(item.quantity)} {item.unitSymbol || item.unitName}
                      </p>
                      <p className="text-[11px] text-outline">Tồn hiện tại</p>
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() =>
                        navigate(AUTH_ROUTES.STOCK_RECEIPTS_CREATE, {
                          state: {
                            preselect: {
                              itemType: item.itemType,
                              id: targetItemId,
                            },
                          },
                        })
                      }
                    >
                      Nhập kho
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Case 4: Empty State when store has 0 products */}
      {productCount === 0 && (
        <section className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-primary/45 bg-primary-fixed/15 p-8 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-sm">
            <PackagePlus className="h-7 w-7" />
          </div>
          <h2 className="text-headline-md text-on-surface">
            Bắt đầu xây dựng bảng giá cho {store?.name || 'cửa hàng của bạn'}
          </h2>
          <p className="max-w-lg text-body-md text-on-surface-variant">
            Cửa hàng chưa có sản phẩm nào. Hãy thêm sản phẩm đầu tiên kèm đơn vị tính và giá bán để
            sẵn sàng bán hàng tại quầy.
          </p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
            <Button type="button" onClick={() => navigate(AUTH_ROUTES.PRODUCTS_CREATE)}>
              <Plus className="h-4 w-4" />
              <span>Thêm sản phẩm đầu tiên</span>
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate(AUTH_ROUTES.CATEGORIES)}
            >
              <FolderTree className="h-4 w-4" />
              <span>Quản lý danh mục</span>
            </Button>
          </div>
        </section>
      )}

      {/* Upcoming Modules (No Fake Revenue/Profit/AI Numbers) */}
      <section className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/40 pb-4">
          <div>
            <h2 className="text-headline-md text-on-surface">Các phân hệ nghiệp vụ sắp ra mắt</h2>
            <p className="mt-1 text-body-md text-on-surface-variant">
              Các phân hệ công thức định lượng, bán hàng POS, doanh thu, đối soát SePay và AI sẽ được
              triển khai ở các giai đoạn tiếp theo.
            </p>
          </div>
          <Badge variant="outline">
            <Store className="mr-1 h-3.5 w-3.5" />
            Đã sẵn sàng kho &amp; bảng giá
          </Badge>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {UPCOMING_MODULES.map((mod) => {
            const Icon = mod.icon;
            return (
              <div
                key={mod.title}
                className="flex flex-col justify-between gap-4 rounded-xl border border-dashed border-outline-variant/80 bg-surface-bright p-5 transition-colors hover:border-primary/40"
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${mod.accentClass}`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-title-lg text-on-surface">{mod.title}</h3>
                      <Badge variant={mod.badge.startsWith('AI') ? 'secondary' : 'outline'}>
                        {mod.badge}
                      </Badge>
                    </div>
                    <p className="mt-1.5 text-body-md text-on-surface-variant">{mod.description}</p>
                  </div>
                </div>
                <p className="text-label-sm text-outline">
                  Chưa có dữ liệu hiển thị — sẽ kích hoạt ở giai đoạn tiếp theo.
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </DashboardLayout>
  );
}

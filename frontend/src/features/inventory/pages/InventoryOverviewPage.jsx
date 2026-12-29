import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Boxes,
  ChevronLeft,
  ChevronRight,
  History,
  PackageX,
  Plus,
  RefreshCw,
  Search,
  Truck,
  Wallet,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';
import {
  AUTH_ROUTES,
  INVENTORY_ITEM_TYPES,
  STOCK_LEVEL_STATUS,
} from '@/utils/constants';
import {
  formatInventoryItemTypeLabel,
  formatQuantity,
  formatStockLevelLabel,
  formatUnitCost,
  formatVietnamDateTime,
  formatVnd,
} from '@/utils/formatters';
import { useInventoryListQuery, useInventorySummaryQuery } from '../hooks/useInventory';

function StockStatusPill({ status }) {
  const cls =
    status === STOCK_LEVEL_STATUS.IN_STOCK
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === STOCK_LEVEL_STATUS.LOW_STOCK
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-red-50 text-red-700 border-red-200';
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-label-sm font-semibold ${cls}`}>
      {formatStockLevelLabel(status)}
    </span>
  );
}

export function InventoryOverviewPage() {
  const navigate = useNavigate();

  const [itemTypeTab, setItemTypeTab] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [page, setPage] = useState(0);

  const debouncedSearch = useDebounce(searchInput, 300);

  const { data: summary } = useInventorySummaryQuery();
  const { data, isLoading, isFetching, isError, refetch } = useInventoryListQuery({
    q: debouncedSearch.trim() || undefined,
    itemType: itemTypeTab || undefined,
    stockStatus: stockFilter || undefined,
    page,
    size: 10,
    sortBy: 'updatedAt',
    sortDir: 'desc',
  });

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 0;

  return (
    <DashboardLayout>
      {/* Header matching Stitch NH4-20 */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
            Tổng quan tồn kho
          </h1>
          <p className="mt-0.5 text-body-md text-on-surface-variant">
            Theo dõi số lượng tồn thực tế, giá vốn bình quân gia quyền và cảnh báo ngưỡng tối thiểu.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(AUTH_ROUTES.INVENTORY_HISTORY)}
            className="h-11 rounded-xl"
          >
            <History className="h-4 w-4" />
            <span>Lịch sử kho</span>
          </Button>
          <Button
            type="button"
            onClick={() => navigate(AUTH_ROUTES.STOCK_RECEIPTS_CREATE)}
            className="h-11 rounded-xl px-5"
          >
            <Plus className="h-4 w-4" />
            <span>Tạo phiếu nhập kho</span>
          </Button>
        </div>
      </section>

      {/* 4 KPI Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Mặt hàng quản lý</span>
            <Boxes className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-2 text-display-lg-mobile font-bold tabular-nums text-on-surface">
            {summary?.totalItems ?? 0}
          </p>
          <p className="mt-1 text-label-sm text-outline">
            {summary?.ingredientCount ?? 0} nguyên liệu · {summary?.directSaleProductCount ?? 0} SP trực tiếp
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Tổng giá trị tồn kho</span>
            <Wallet className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-2 text-headline-lg font-bold tabular-nums text-primary">
            {formatVnd(summary?.totalInventoryValue ?? 0)}
          </p>
          <p className="mt-1 text-label-sm text-outline">Tính theo giá vốn bình quân</p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Mặt hàng sắp hết</span>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-display-lg-mobile font-bold tabular-nums text-amber-700">
            {summary?.lowStockCount ?? 0}
          </p>
          <p className="mt-1 text-label-sm text-outline">Tồn ≤ ngưỡng tối thiểu</p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Mặt hàng đã hết</span>
            <PackageX className="h-5 w-5 text-error" />
          </div>
          <p className="mt-2 text-display-lg-mobile font-bold tabular-nums text-error">
            {summary?.outOfStockCount ?? 0}
          </p>
          <p className="mt-1 text-label-sm text-outline">Số lượng tồn bằng 0</p>
        </div>
      </section>

      {/* Tabs & Search */}
      <section className="space-y-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: '', label: `Tất cả (${summary?.totalItems ?? 0})` },
            {
              value: INVENTORY_ITEM_TYPES.PRODUCT,
              label: `Sản phẩm bán trực tiếp (${summary?.directSaleProductCount ?? 0})`,
            },
            {
              value: INVENTORY_ITEM_TYPES.INGREDIENT,
              label: `Nguyên liệu (${summary?.ingredientCount ?? 0})`,
            },
          ].map((tab) => (
            <button
              key={tab.value || 'ALL'}
              type="button"
              onClick={() => {
                setItemTypeTab(tab.value);
                setPage(0);
              }}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-label-md font-medium transition-colors',
                itemTypeTab === tab.value
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="relative sm:col-span-8">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
            <Input
              aria-label="Tìm mặt hàng tồn kho"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(0);
              }}
              placeholder="Tìm theo mã hàng hoặc tên mặt hàng..."
              className="h-10 pl-9"
            />
          </div>

          <select
            aria-label="Lọc tình trạng tồn kho"
            value={stockFilter}
            onChange={(e) => {
              setStockFilter(e.target.value);
              setPage(0);
            }}
            className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none sm:col-span-4"
          >
            <option value="">Tất cả tình trạng kho</option>
            <option value={STOCK_LEVEL_STATUS.IN_STOCK}>Còn hàng</option>
            <option value={STOCK_LEVEL_STATUS.LOW_STOCK}>Sắp hết</option>
            <option value={STOCK_LEVEL_STATUS.OUT_OF_STOCK}>Hết hàng</option>
          </select>
        </div>
      </section>

      {/* Inventory Table */}
      <section className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-container-low" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <AlertCircle className="h-9 w-9 text-error" />
            <p className="text-title-lg text-on-surface">Không thể tải dữ liệu tồn kho</p>
            <Button type="button" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              <span>Thử lại</span>
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <Boxes className="h-10 w-10 text-primary" />
            <h2 className="text-headline-sm text-on-surface">Chưa có mặt hàng nào trong kho</h2>
            <p className="max-w-md text-body-md text-on-surface-variant">
              Thêm nguyên liệu hoặc sản phẩm bán trực tiếp rồi tạo phiếu nhập kho để bắt đầu theo
              dõi tồn kho và giá vốn.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" onClick={() => navigate(AUTH_ROUTES.INGREDIENTS)}>
                Quản lý nguyên liệu
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(AUTH_ROUTES.STOCK_RECEIPTS_CREATE)}
              >
                Tạo phiếu nhập kho
              </Button>
            </div>
          </div>
        ) : (
          <>
            <div className={cn('overflow-x-auto transition-opacity', isFetching && 'opacity-70')}>
              <table className="w-full min-w-[960px] text-left">
                <thead>
                  <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase tracking-wider text-outline">
                    <th className="px-4 py-3.5">Mã &amp; Tên mặt hàng</th>
                    <th className="px-3 py-3.5">Phân loại</th>
                    <th className="px-3 py-3.5 text-right">Số lượng tồn</th>
                    <th className="px-3 py-3.5">Đơn vị</th>
                    <th className="px-3 py-3.5 text-right">Giá vốn BQ</th>
                    <th className="px-3 py-3.5 text-right">Giá trị tồn</th>
                    <th className="px-3 py-3.5">Trạng thái</th>
                    <th className="px-3 py-3.5">Cập nhật</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40 text-body-md">
                  {items.map((item) => {
                    const rowKey = `${item.itemType}-${item.ingredientId || item.productId}`;
                    return (
                      <tr
                        key={rowKey}
                        className="transition-colors hover:bg-surface-container-low/40"
                      >
                        <td className="px-4 py-3.5">
                          <p className="font-semibold text-on-surface">{item.itemName}</p>
                          <p className="text-label-sm tabular-nums text-outline">{item.itemCode}</p>
                        </td>
                        <td className="px-3 py-3.5 text-label-md text-on-surface-variant">
                          {formatInventoryItemTypeLabel(item.itemType)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                          {formatQuantity(item.quantity)}
                        </td>
                        <td className="px-3 py-3.5 text-on-surface-variant">{item.unitName}</td>
                        <td className="px-3 py-3.5 text-right tabular-nums text-on-surface-variant">
                          {formatUnitCost(item.averageCost)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                          {formatVnd(item.totalValue)}
                        </td>
                        <td className="px-3 py-3.5">
                          <StockStatusPill status={item.stockStatus} />
                        </td>
                        <td className="px-3 py-3.5 text-label-sm tabular-nums text-outline">
                          {formatVietnamDateTime(item.updatedAt)}
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              title="Nhập kho mặt hàng này"
                              onClick={() =>
                                navigate(AUTH_ROUTES.STOCK_RECEIPTS_CREATE, {
                                  state: {
                                    preselect: {
                                      itemType: item.itemType,
                                      id: item.ingredientId || item.productId,
                                    },
                                  },
                                })
                              }
                              className="rounded-lg p-1.5 text-primary hover:bg-primary-fixed/40"
                            >
                              <Truck className="h-4 w-4" />
                            </button>
                            {item.id && (
                              <button
                                type="button"
                                title="Xem lịch sử biến động"
                                onClick={() =>
                                  navigate(`${AUTH_ROUTES.INVENTORY_HISTORY}?inventoryId=${item.id}`)
                                }
                                className="rounded-lg p-1.5 text-tertiary hover:bg-tertiary-fixed/50"
                              >
                                <History className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-outline-variant/50 px-5 py-3.5 text-label-md">
                <span className="tabular-nums text-on-surface-variant">
                  Trang {page + 1} / {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!data?.hasPrevious}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Trước</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!data?.hasNext}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    <span>Sau</span>
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>
    </DashboardLayout>
  );
}

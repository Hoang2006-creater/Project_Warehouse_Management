import { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  History,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';
import { INVENTORY_ITEM_TYPES } from '@/utils/constants';
import {
  formatMovementTypeLabel,
  formatQuantity,
  formatUnitCost,
  formatVietnamDateTime,
} from '@/utils/formatters';
import { useInventoryMovementsQuery } from '../hooks/useInventory';

export function InventoryHistoryPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const inventoryIdParam = searchParams.get('inventoryId') || '';
  const initialQuery = searchParams.get('q') || '';

  const [searchInput, setSearchInput] = useState(initialQuery);
  const [itemType, setItemType] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(0);

  const debouncedSearch = useDebounce(searchInput, 300);

  const { data, isLoading, isFetching, isError, refetch } = useInventoryMovementsQuery({
    q: debouncedSearch.trim() || undefined,
    itemType: itemType || undefined,
    inventoryId: inventoryIdParam || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    page,
    size: 20,
  });

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 0;

  return (
    <DashboardLayout>
      {/* Header matching Stitch NH4-23 */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
            Lịch sử biến động kho
          </h1>
          <p className="mt-0.5 text-body-md text-on-surface-variant">
            Nhật ký bất biến ghi lại mọi biến động số lượng tồn kho và giá vốn bình quân theo từng
            phiếu nhập.
          </p>
        </div>

        {inventoryIdParam && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              const next = new URLSearchParams(searchParams);
              next.delete('inventoryId');
              setSearchParams(next);
            }}
          >
            <X className="h-4 w-4" />
            <span>Đang lọc theo 1 mặt hàng (Bỏ lọc)</span>
          </Button>
        )}
      </section>

      {/* Filters */}
      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          <Input
            aria-label="Tìm theo mã phiếu hoặc tên mặt hàng"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(0);
            }}
            placeholder="Tìm theo mã phiếu (PN...) hoặc tên mặt hàng..."
            className="h-10 pl-9"
          />
        </div>

        <select
          aria-label="Lọc loại mặt hàng"
          value={itemType}
          onChange={(e) => {
            setItemType(e.target.value);
            setPage(0);
          }}
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none md:col-span-2"
        >
          <option value="">Tất cả loại hàng</option>
          <option value={INVENTORY_ITEM_TYPES.INGREDIENT}>Nguyên liệu</option>
          <option value={INVENTORY_ITEM_TYPES.PRODUCT}>Sản phẩm trực tiếp</option>
        </select>

        <Input
          aria-label="Từ ngày"
          type="date"
          value={fromDate}
          onChange={(e) => {
            setFromDate(e.target.value);
            setPage(0);
          }}
          className="h-10 md:col-span-3"
        />

        <Input
          aria-label="Đến ngày"
          type="date"
          value={toDate}
          onChange={(e) => {
            setToDate(e.target.value);
            setPage(0);
          }}
          className="h-10 md:col-span-3"
        />
      </section>

      {/* Movement Ledger Table */}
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
            <p className="text-title-lg text-on-surface">Không thể tải lịch sử biến động kho</p>
            <Button type="button" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              <span>Thử lại</span>
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <History className="h-10 w-10 text-primary" />
            <h2 className="text-headline-sm text-on-surface">Chưa có biến động tồn kho nào</h2>
            <p className="max-w-md text-body-md text-on-surface-variant">
              Lịch sử sẽ được hệ thống tự động ghi nhận mỗi khi bạn xác nhận phiếu nhập kho.
            </p>
          </div>
        ) : (
          <>
            <div className={cn('overflow-x-auto transition-opacity', isFetching && 'opacity-70')}>
              <table className="w-full min-w-[1060px] text-left">
                <thead>
                  <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase tracking-wider text-outline">
                    <th className="px-4 py-3.5">Thời gian</th>
                    <th className="px-3 py-3.5">Mã phiếu</th>
                    <th className="px-3 py-3.5">Mặt hàng</th>
                    <th className="px-3 py-3.5">Loại GD</th>
                    <th className="px-3 py-3.5 text-right">Tồn trước</th>
                    <th className="px-3 py-3.5 text-right">Thay đổi</th>
                    <th className="px-3 py-3.5 text-right">Tồn sau</th>
                    <th className="px-3 py-3.5 text-right">Giá vốn trước → sau</th>
                    <th className="px-3 py-3.5">Người thực hiện</th>
                    <th className="px-4 py-3.5">Ghi chú</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40 text-body-md">
                  {items.map((m) => (
                    <tr key={m.id} className="transition-colors hover:bg-surface-container-low/40">
                      <td className="px-4 py-3.5 text-label-sm tabular-nums text-on-surface-variant">
                        {formatVietnamDateTime(m.createdAt)}
                      </td>
                      <td className="px-3 py-3.5 font-semibold tabular-nums text-primary">
                        {m.referenceType === 'STOCK_RECEIPT' && m.referenceId ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/inventory/receipts/${m.referenceId}`)}
                            className="hover:underline"
                          >
                            {m.referenceCode}
                          </button>
                        ) : m.referenceType === 'ORDER' && m.referenceId ? (
                          <button
                            type="button"
                            onClick={() => navigate(`/orders/${m.referenceId}`)}
                            className="hover:underline"
                          >
                            {m.referenceCode}
                          </button>
                        ) : (
                          m.referenceCode || '—'
                        )}
                      </td>
                      <td className="px-3 py-3.5">
                        <p className="font-semibold text-on-surface">{m.itemName}</p>
                        <p className="text-label-sm tabular-nums text-outline">
                          {m.itemCode} · {m.unitName}
                        </p>
                      </td>
                      <td className="px-3 py-3.5">
                        <Badge variant={Number(m.quantityChange) >= 0 ? 'primary' : 'outline'}>
                          {formatMovementTypeLabel(m.movementType)}
                        </Badge>
                      </td>
                      <td className="px-3 py-3.5 text-right tabular-nums text-outline">
                        {formatQuantity(m.quantityBefore)}
                      </td>
                      <td
                        className={cn(
                          'px-3 py-3.5 text-right font-semibold tabular-nums',
                          Number(m.quantityChange) >= 0 ? 'text-primary' : 'text-error'
                        )}
                      >
                        {Number(m.quantityChange) > 0
                          ? `+${formatQuantity(m.quantityChange)}`
                          : formatQuantity(m.quantityChange)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                        {formatQuantity(m.quantityAfter)}
                      </td>
                      <td className="px-3 py-3.5 text-right text-label-sm tabular-nums text-on-surface-variant">
                        {formatUnitCost(m.costBefore)} →{' '}
                        <span className="font-semibold text-on-surface">
                          {formatUnitCost(m.costAfter)}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-label-md text-on-surface-variant">
                        {m.createdByName}
                      </td>
                      <td className="max-w-[220px] truncate px-4 py-3.5 text-label-sm text-outline">
                        {m.note || '—'}
                      </td>
                    </tr>
                  ))}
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

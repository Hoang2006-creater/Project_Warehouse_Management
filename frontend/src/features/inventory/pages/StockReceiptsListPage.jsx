import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  ReceiptText,
  RefreshCw,
  Search,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';
import { AUTH_ROUTES, STOCK_RECEIPT_STATUS } from '@/utils/constants';
import {
  formatReceiptStatusLabel,
  formatVietnamDateTime,
  formatVnd,
} from '@/utils/formatters';
import { useStockReceiptsQuery } from '../hooks/useInventory';

function ReceiptStatusBadge({ status }) {
  const cls =
    status === STOCK_RECEIPT_STATUS.CONFIRMED
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === STOCK_RECEIPT_STATUS.DRAFT
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-surface-container-low text-outline border-outline-variant';
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-label-sm font-semibold ${cls}`}>
      {formatReceiptStatusLabel(status)}
    </span>
  );
}

export function StockReceiptsListPage() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [page, setPage] = useState(0);

  const debouncedSearch = useDebounce(searchInput, 300);

  const { data, isLoading, isFetching, isError, refetch } = useStockReceiptsQuery({
    q: debouncedSearch.trim() || undefined,
    status: statusFilter || undefined,
    fromDate: fromDate || undefined,
    toDate: toDate || undefined,
    page,
    size: 10,
  });

  const items = data?.items ?? [];
  const totalPages = data?.totalPages ?? 0;

  return (
    <DashboardLayout>
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
            Quản lý phiếu nhập kho
          </h1>
          <p className="mt-0.5 text-body-md text-on-surface-variant">
            Tạo phiếu nhập nguyên liệu và sản phẩm bán trực tiếp, tự động cập nhật tồn kho và giá
            vốn bình quân khi xác nhận.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => navigate(AUTH_ROUTES.STOCK_RECEIPTS_CREATE)}
          className="h-11 rounded-xl px-5"
        >
          <Plus className="h-4 w-4" />
          <span>Tạo phiếu nhập kho</span>
        </Button>
      </section>

      {/* Filters */}
      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm md:grid-cols-12">
        <div className="relative md:col-span-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          <Input
            aria-label="Tìm theo mã phiếu hoặc nhà cung cấp"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(0);
            }}
            placeholder="Tìm mã phiếu (PN...) hoặc nhà cung cấp..."
            className="h-10 pl-9"
          />
        </div>

        <select
          aria-label="Lọc trạng thái phiếu nhập"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(0);
          }}
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none md:col-span-2"
        >
          <option value="">Tất cả trạng thái</option>
          <option value={STOCK_RECEIPT_STATUS.DRAFT}>Phiếu nháp</option>
          <option value={STOCK_RECEIPT_STATUS.CONFIRMED}>Đã xác nhận</option>
          <option value={STOCK_RECEIPT_STATUS.CANCELLED}>Đã hủy</option>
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

      {/* Table */}
      <section className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-container-low" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <AlertCircle className="h-9 w-9 text-error" />
            <p className="text-title-lg text-on-surface">Không thể tải danh sách phiếu nhập kho</p>
            <Button type="button" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              <span>Thử lại</span>
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <ReceiptText className="h-10 w-10 text-primary" />
            <h2 className="text-headline-sm text-on-surface">Chưa có phiếu nhập kho nào</h2>
            <p className="max-w-md text-body-md text-on-surface-variant">
              Tạo phiếu nhập kho đầu tiên để cập nhật tồn kho và tự động tính giá vốn bình quân.
            </p>
            <Button type="button" onClick={() => navigate(AUTH_ROUTES.STOCK_RECEIPTS_CREATE)}>
              <Plus className="h-4 w-4" />
              <span>Tạo phiếu nhập đầu tiên</span>
            </Button>
          </div>
        ) : (
          <>
            <div className={cn('overflow-x-auto transition-opacity', isFetching && 'opacity-70')}>
              <table className="w-full min-w-[820px] text-left">
                <thead>
                  <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase tracking-wider text-outline">
                    <th className="px-4 py-3.5">Mã phiếu</th>
                    <th className="px-4 py-3.5">Ngày nhập</th>
                    <th className="px-4 py-3.5">Nhà cung cấp</th>
                    <th className="px-3 py-3.5 text-center">Số dòng</th>
                    <th className="px-4 py-3.5 text-right">Tổng tiền</th>
                    <th className="px-4 py-3.5">Trạng thái</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40 text-body-md">
                  {items.map((receipt) => (
                    <tr
                      key={receipt.id}
                      className="transition-colors hover:bg-surface-container-low/40"
                    >
                      <td className="px-4 py-3.5 font-semibold tabular-nums text-primary">
                        <button
                          type="button"
                          onClick={() => navigate(`/inventory/receipts/${receipt.id}`)}
                          className="hover:underline"
                        >
                          {receipt.receiptCode}
                        </button>
                      </td>
                      <td className="px-4 py-3.5 text-label-md tabular-nums text-on-surface-variant">
                        {formatVietnamDateTime(receipt.receivedAt)}
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-medium text-on-surface">
                          {receipt.supplierName || 'Nhập lẻ / Không ghi NCC'}
                        </p>
                        {receipt.supplierPhone && (
                          <p className="text-label-sm tabular-nums text-outline">
                            {receipt.supplierPhone}
                          </p>
                        )}
                      </td>
                      <td className="px-3 py-3.5 text-center tabular-nums text-on-surface">
                        {receipt.itemCount}
                      </td>
                      <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                        {formatVnd(receipt.totalAmount)}
                      </td>
                      <td className="px-4 py-3.5">
                        <ReceiptStatusBadge status={receipt.status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            title="Xem chi tiết"
                            aria-label={`Xem phiếu ${receipt.receiptCode}`}
                            onClick={() => navigate(`/inventory/receipts/${receipt.id}`)}
                            className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-low"
                          >
                            <Eye className="h-4 w-4" />
                          </button>
                          {receipt.status === STOCK_RECEIPT_STATUS.DRAFT && (
                            <button
                              type="button"
                              title="Chỉnh sửa phiếu nháp"
                              aria-label={`Sửa phiếu ${receipt.receiptCode}`}
                              onClick={() => navigate(`/inventory/receipts/${receipt.id}/edit`)}
                              className="rounded-lg p-1.5 text-tertiary hover:bg-tertiary-fixed/50"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                          )}
                        </div>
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

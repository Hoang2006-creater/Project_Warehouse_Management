import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Ban,
  CheckCircle2,
  PackageMinus,
  Plus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/useDebounce';
import { AUTH_ROUTES, STOCK_ISSUE_TYPES, STOCK_RECEIPT_STATUS } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import {
  formatReceiptStatusLabel,
  formatStockIssueTypeLabel,
  formatVietnamDateTime,
  formatVnd,
} from '@/utils/formatters';
import {
  useCancelStockIssueMutation,
  useConfirmStockIssueMutation,
  useStockIssuesQuery,
} from '../hooks/useInventory';

export function StockIssuesPage() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [confirmTarget, setConfirmTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);

  const debouncedSearch = useDebounce(searchInput, 250);
  const { data, isLoading, isError, refetch } = useStockIssuesQuery({
    q: debouncedSearch.trim() || undefined,
    status: statusFilter || undefined,
    issueType: typeFilter || undefined,
    page: 0,
    size: 20,
  });

  const confirmMutation = useConfirmStockIssueMutation();
  const cancelMutation = useCancelStockIssueMutation();
  const items = data?.items ?? [];

  const handleConfirm = async () => {
    if (!confirmTarget) return;
    try {
      await confirmMutation.mutateAsync(confirmTarget.id);
      toast.success(`Đã xác nhận xuất kho ${confirmTarget.issueCode}`);
      setConfirmTarget(null);
    } catch (err) {
      setConfirmTarget(null);
      toast.error(parseApiError(err, 'Không thể xác nhận xuất kho').message);
    }
  };

  const handleCancel = async () => {
    if (!cancelTarget) return;
    try {
      await cancelMutation.mutateAsync(cancelTarget.id);
      toast.success(`Đã hủy phiếu xuất ${cancelTarget.issueCode}`);
      setCancelTarget(null);
    } catch (err) {
      setCancelTarget(null);
      toast.error(parseApiError(err, 'Không thể hủy phiếu xuất').message);
    }
  };

  return (
    <DashboardLayout>
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
            Quản lý phiếu xuất kho
          </h1>
          <p className="mt-0.5 text-body-md text-on-surface-variant">
            Ghi nhận xuất kho thủ công, hao hụt, hư hỏng hoặc sử dụng nội bộ và tự động cập nhật sổ
            cái kho.
          </p>
        </div>

        <Button type="button" onClick={() => navigate(AUTH_ROUTES.STOCK_ISSUES_CREATE)}>
          <Plus className="h-4 w-4" />
          <span>Tạo phiếu xuất kho</span>
        </Button>
      </section>

      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          <Input
            aria-label="Tìm phiếu xuất kho"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm theo mã phiếu (PX...) hoặc ghi chú..."
            className="h-10 pl-9"
          />
        </div>
        <select
          aria-label="Lọc lý do xuất kho"
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface sm:col-span-3"
        >
          <option value="">Tất cả loại xuất</option>
          {Object.values(STOCK_ISSUE_TYPES).map((t) => (
            <option key={t} value={t}>
              {formatStockIssueTypeLabel(t)}
            </option>
          ))}
        </select>
        <select
          aria-label="Lọc trạng thái phiếu xuất"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface sm:col-span-3"
        >
          <option value="">Tất cả trạng thái</option>
          <option value={STOCK_RECEIPT_STATUS.DRAFT}>Phiếu nháp</option>
          <option value={STOCK_RECEIPT_STATUS.CONFIRMED}>Đã xác nhận</option>
          <option value={STOCK_RECEIPT_STATUS.CANCELLED}>Đã hủy</option>
        </select>
      </section>

      <section className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-container-low" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <AlertCircle className="h-9 w-9 text-error" />
            <p className="text-title-lg text-on-surface">Không thể tải danh sách phiếu xuất kho</p>
            <Button type="button" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              <span>Thử lại</span>
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <PackageMinus className="h-10 w-10 text-primary" />
            <h2 className="text-headline-sm text-on-surface">Chưa có phiếu xuất kho nào</h2>
            <p className="max-w-md text-body-md text-on-surface-variant">
              Tạo phiếu xuất kho khi có nguyên liệu/hàng hóa hư hỏng, hết hạn hoặc xuất dùng nội bộ.
            </p>
            <Button type="button" onClick={() => navigate(AUTH_ROUTES.STOCK_ISSUES_CREATE)}>
              <Plus className="h-4 w-4" />
              <span>Tạo phiếu xuất đầu tiên</span>
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] text-left">
              <thead>
                <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase text-outline">
                  <th className="px-4 py-3.5">Mã phiếu</th>
                  <th className="px-3 py-3.5">Loại xuất</th>
                  <th className="px-3 py-3.5">Thời gian</th>
                  <th className="px-3 py-3.5 text-right">Số dòng</th>
                  <th className="px-3 py-3.5 text-right">Giá trị xuất (Giá vốn)</th>
                  <th className="px-3 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40 text-body-md">
                {items.map((issue) => (
                  <tr key={issue.id} className="hover:bg-surface-container-low/40">
                    <td className="px-4 py-3.5 font-semibold tabular-nums text-on-surface">
                      {issue.issueCode}
                      {issue.note && (
                        <p className="max-w-[240px] truncate text-label-sm font-normal text-outline">
                          {issue.note}
                        </p>
                      )}
                    </td>
                    <td className="px-3 py-3.5 text-on-surface-variant">
                      {formatStockIssueTypeLabel(issue.issueType)}
                    </td>
                    <td className="px-3 py-3.5 text-label-sm tabular-nums text-outline">
                      {formatVietnamDateTime(issue.issuedAt)}
                    </td>
                    <td className="px-3 py-3.5 text-right tabular-nums">{issue.itemCount}</td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                      {formatVnd(issue.totalCost)}
                    </td>
                    <td className="px-3 py-3.5">
                      <Badge
                        variant={
                          issue.status === STOCK_RECEIPT_STATUS.CONFIRMED ? 'primary' : 'outline'
                        }
                      >
                        {formatReceiptStatusLabel(issue.status)}
                      </Badge>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {issue.status === STOCK_RECEIPT_STATUS.DRAFT && (
                        <div className="flex items-center justify-end gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            onClick={() => setConfirmTarget(issue)}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>Xác nhận</span>
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            onClick={() => setCancelTarget(issue)}
                            className="text-error"
                          >
                            <Ban className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="Xác nhận xuất kho"
        description={`Xác nhận xuất kho phiếu ${confirmTarget?.issueCode || ''}? Tồn kho sẽ bị trừ ngay lập tức theo giá vốn bình quân hiện tại.`}
        confirmLabel="Xác nhận xuất kho"
        variant="primary"
        loading={confirmMutation.isPending}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title="Hủy phiếu xuất kho nháp"
        description={`Bạn có chắc muốn hủy phiếu ${cancelTarget?.issueCode || ''}?`}
        confirmLabel="Hủy phiếu"
        loading={cancelMutation.isPending}
        onConfirm={handleCancel}
        onCancel={() => setCancelTarget(null)}
      />
    </DashboardLayout>
  );
}

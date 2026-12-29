import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Ban,
  CheckCircle2,
  History,
  Pencil,
  RefreshCw,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  AUTH_ROUTES,
  INVENTORY_ITEM_TYPES,
  STOCK_RECEIPT_STATUS,
} from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import {
  formatPaymentMethodLabel,
  formatQuantity,
  formatReceiptStatusLabel,
  formatUnitCost,
  formatVietnamDateTime,
  formatVnd,
} from '@/utils/formatters';
import {
  useCancelStockReceiptMutation,
  useConfirmStockReceiptMutation,
  useStockReceiptDetailQuery,
} from '../hooks/useInventory';

export function StockReceiptDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();

  const { data: receipt, isLoading, isError, refetch } = useStockReceiptDetailQuery(Number(id));
  const confirmMutation = useConfirmStockReceiptMutation();
  const cancelMutation = useCancelStockReceiptMutation();

  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const handleConfirm = async () => {
    try {
      await confirmMutation.mutateAsync(Number(id));
      setConfirmOpen(false);
      toast.success('Đã xác nhận nhập kho! Tồn kho và giá vốn bình quân đã được cập nhật.');
    } catch (error) {
      setConfirmOpen(false);
      toast.error(parseApiError(error, 'Không thể xác nhận phiếu nhập').message);
    }
  };

  const handleCancel = async () => {
    try {
      await cancelMutation.mutateAsync(Number(id));
      setCancelOpen(false);
      toast.success('Đã hủy phiếu nhập kho nháp');
    } catch (error) {
      setCancelOpen(false);
      toast.error(parseApiError(error, 'Không thể hủy phiếu nhập').message);
    }
  };

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="h-96 animate-pulse rounded-2xl bg-surface-container-low" />
      </DashboardLayout>
    );
  }

  if (isError || !receipt) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-error/30 bg-error-container/30 p-10 text-center">
          <AlertCircle className="h-9 w-9 text-error" />
          <p className="text-title-lg text-on-surface">Không thể tải chi tiết phiếu nhập kho</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
            <span>Thử lại</span>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const isDraft = receipt.status === STOCK_RECEIPT_STATUS.DRAFT;
  const isConfirmed = receipt.status === STOCK_RECEIPT_STATUS.CONFIRMED;

  return (
    <DashboardLayout>
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(AUTH_ROUTES.STOCK_RECEIPTS)}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Danh sách phiếu</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-headline-lg-mobile font-bold tabular-nums text-on-surface sm:text-[24px]">
                Phiếu nhập {receipt.receiptCode}
              </h1>
              <Badge variant={isConfirmed ? 'primary' : 'outline'}>
                {formatReceiptStatusLabel(receipt.status)}
              </Badge>
            </div>
            <p className="text-label-md text-on-surface-variant">
              Tạo bởi {receipt.createdByName} · Ngày nhập {formatVietnamDateTime(receipt.receivedAt)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isDraft && (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={() => navigate(`/inventory/receipts/${receipt.id}/edit`)}
              >
                <Pencil className="h-4 w-4" />
                <span>Chỉnh sửa</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCancelOpen(true)}
                className="text-error hover:bg-error-container/40 hover:text-error"
              >
                <Ban className="h-4 w-4" />
                <span>Hủy phiếu nháp</span>
              </Button>
              <Button type="button" onClick={() => setConfirmOpen(true)}>
                <CheckCircle2 className="h-4 w-4" />
                <span>Xác nhận nhập kho</span>
              </Button>
            </>
          )}
          {isConfirmed && (
            <Button
              type="button"
              variant="outline"
              onClick={() =>
                navigate(`${AUTH_ROUTES.INVENTORY_HISTORY}?q=${encodeURIComponent(receipt.receiptCode)}`)
              }
            >
              <History className="h-4 w-4" />
              <span>Xem lịch sử biến động kho</span>
            </Button>
          )}
        </div>
      </section>

      {/* Info Summary */}
      <section className="grid grid-cols-1 gap-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-label-sm text-outline">Nhà cung cấp &amp; Chứng từ</p>
          <p className="mt-1 font-semibold text-on-surface">
            {receipt.supplierName || 'Không ghi nhận'}
          </p>
          {receipt.supplierPhone && (
            <p className="text-label-sm tabular-nums text-outline">{receipt.supplierPhone}</p>
          )}
          {receipt.supplierInvoiceNumber && (
            <p className="text-label-sm tabular-nums text-outline">
              Số HĐ: {receipt.supplierInvoiceNumber}
            </p>
          )}
        </div>
        <div>
          <p className="text-label-sm text-outline">Thanh toán &amp; Xác nhận</p>
          <p className="mt-1 font-medium text-on-surface">
            {formatPaymentMethodLabel(receipt.paymentMethod)}
          </p>
          <p className="text-label-sm tabular-nums text-outline">
            {receipt.confirmedAt ? formatVietnamDateTime(receipt.confirmedAt) : 'Chưa xác nhận'}
          </p>
        </div>
        <div>
          <p className="text-label-sm text-outline">Tiền hàng &amp; Chiết khấu</p>
          <p className="mt-1 tabular-nums text-on-surface">
            Tiền hàng: <span className="font-semibold">{formatVnd(receipt.subtotal ?? receipt.totalAmount)}</span>
          </p>
          <p className="text-label-sm tabular-nums text-outline">
            Chiết khấu: -{formatVnd(receipt.discountAmount ?? 0)} ({receipt.itemCount} dòng)
          </p>
        </div>
        <div>
          <p className="text-label-sm text-outline">Tổng thanh toán</p>
          <p className="mt-1 text-headline-sm font-bold tabular-nums text-primary">
            {formatVnd(receipt.totalAmount)}
          </p>
        </div>
        {receipt.note && (
          <div className="border-t border-outline-variant/40 pt-3 sm:col-span-2 lg:col-span-4">
            <p className="text-label-sm text-outline">Ghi chú</p>
            <p className="mt-0.5 text-body-md text-on-surface-variant">{receipt.note}</p>
          </div>
        )}
      </section>

      {/* Snapshot Items Table */}
      <section className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[920px] text-left">
            <thead>
              <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase tracking-wider text-outline">
                <th className="px-4 py-3.5">Mặt hàng (Snapshot)</th>
                <th className="px-3 py-3.5">Phân loại</th>
                <th className="px-3 py-3.5 text-right">SL nhập</th>
                <th className="px-3 py-3.5 text-right">Đơn giá nhập</th>
                <th className="px-3 py-3.5 text-right">Quy đổi đơn vị gốc</th>
                <th className="px-3 py-3.5 text-right">Chiết khấu PB</th>
                <th className="px-3 py-3.5 text-right">Giá vốn trước → sau</th>
                <th className="px-4 py-3.5 text-right">Thành tiền thực</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40 text-body-md">
              {(receipt.items ?? []).map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3.5 font-semibold text-on-surface">
                    {item.itemNameSnapshot}
                  </td>
                  <td className="px-3 py-3.5">
                    <Badge
                      variant={
                        item.itemType === INVENTORY_ITEM_TYPES.INGREDIENT ? 'primary' : 'outline'
                      }
                    >
                      {item.itemType === INVENTORY_ITEM_TYPES.INGREDIENT
                        ? 'Nguyên liệu'
                        : 'SP trực tiếp'}
                    </Badge>
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums text-on-surface">
                    {formatQuantity(item.quantity)} {item.unitNameSnapshot}
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums text-on-surface-variant">
                    {formatUnitCost(item.unitPrice)}
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums text-on-surface">
                    {formatQuantity(item.baseQuantity)} {item.baseUnitNameSnapshot}
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums text-outline">
                    {Number(item.allocatedDiscount) > 0
                      ? `-${formatVnd(item.allocatedDiscount)}`
                      : '0 ₫'}
                  </td>
                  <td className="px-3 py-3.5 text-right text-label-sm tabular-nums text-on-surface-variant">
                    {item.newAverageCost !== null && item.newAverageCost !== undefined ? (
                      <>
                        {formatUnitCost(item.previousAverageCost)} →{' '}
                        <span className="font-semibold text-primary">
                          {formatUnitCost(item.newAverageCost)}
                        </span>
                      </>
                    ) : (
                      'Chưa xác nhận'
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                    {formatVnd(item.netTotalPrice ?? item.totalPrice)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận nhập kho"
        description="Bạn có chắc chắn muốn xác nhận nhập kho? Số lượng tồn kho và giá vốn sẽ được cập nhật."
        confirmLabel="Xác nhận nhập kho"
        variant="primary"
        loading={confirmMutation.isPending}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />

      <ConfirmDialog
        open={cancelOpen}
        title="Hủy phiếu nhập kho nháp"
        description={`Bạn có chắc muốn hủy phiếu nháp ${receipt.receiptCode}? Thao tác này không làm thay đổi tồn kho.`}
        confirmLabel="Hủy phiếu"
        loading={cancelMutation.isPending}
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
      />
    </DashboardLayout>
  );
}

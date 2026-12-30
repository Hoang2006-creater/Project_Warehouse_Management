import { useNavigate, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, History, RefreshCw } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { AUTH_ROUTES } from '@/utils/constants';
import {
  formatOrderSourceLabel,
  formatPaymentMethodLabel,
  formatQuantity,
  formatUnitCost,
  formatVietnamDateTime,
  formatVnd,
} from '@/utils/formatters';
import { useOrderDetailQuery } from '../hooks/useOrders';

export function OrderDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: order, isLoading, isError, refetch } = useOrderDetailQuery(Number(id));

  if (isLoading) {
    return (
      <DashboardLayout>
        <div className="h-96 animate-pulse rounded-2xl bg-surface-container-low" />
      </DashboardLayout>
    );
  }

  if (isError || !order) {
    return (
      <DashboardLayout>
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-error/30 bg-error-container/30 p-10 text-center">
          <AlertCircle className="h-9 w-9 text-error" />
          <p className="text-title-lg text-on-surface">Không thể tải chi tiết đơn hàng</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
            <span>Thử lại</span>
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(AUTH_ROUTES.ORDERS)}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Danh sách đơn</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-headline-lg-mobile font-bold tabular-nums text-on-surface sm:text-[24px]">
                Đơn hàng {order.orderCode}
              </h1>
              <Badge variant="primary">{formatOrderSourceLabel(order.orderSource)}</Badge>
              <Badge variant="outline">{formatPaymentMethodLabel(order.paymentMethod)}</Badge>
            </div>
            <p className="text-label-md text-on-surface-variant">
              Thu ngân: {order.createdByName} · Thời gian: {formatVietnamDateTime(order.orderedAt)}
            </p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          onClick={() =>
            navigate(`${AUTH_ROUTES.INVENTORY_HISTORY}?q=${encodeURIComponent(order.orderCode)}`)
          }
        >
          <History className="h-4 w-4" />
          <span>Xem lịch sử trừ kho</span>
        </Button>
      </section>

      <section className="grid grid-cols-1 gap-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <p className="text-label-sm text-outline">Khách hàng</p>
          <p className="mt-1 font-semibold text-on-surface">{order.customerName || 'Khách lẻ'}</p>
          {order.customerPhone && (
            <p className="text-label-sm tabular-nums text-outline">{order.customerPhone}</p>
          )}
        </div>
        <div>
          <p className="text-label-sm text-outline">Tổng tiền thu (sau giảm giá)</p>
          <p className="mt-1 text-headline-sm font-bold tabular-nums text-on-surface">
            {formatVnd(order.totalAmount)}
          </p>
          {Number(order.discountAmount) > 0 && (
            <p className="text-label-sm tabular-nums text-outline">
              Giảm giá: -{formatVnd(order.discountAmount)}
            </p>
          )}
        </div>
        <div>
          <p className="text-label-sm text-outline">Tổng giá vốn (COGS Snapshot)</p>
          <p className="mt-1 text-headline-sm font-bold tabular-nums text-tertiary">
            {formatVnd(order.totalCost)}
          </p>
        </div>
        <div>
          <p className="text-label-sm text-outline">Lợi nhuận gộp</p>
          <p className="mt-1 text-headline-sm font-bold tabular-nums text-primary">
            {formatVnd(order.grossProfit)}
          </p>
        </div>
        {order.note && (
          <div className="border-t border-outline-variant/40 pt-3 sm:col-span-2 lg:col-span-4">
            <p className="text-label-sm text-outline">Ghi chú</p>
            <p className="mt-0.5 text-body-md text-on-surface-variant">{order.note}</p>
          </div>
        )}
      </section>

      <section className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm">
        <div className="border-b border-outline-variant/50 px-5 py-3.5">
          <h2 className="text-title-lg text-on-surface">
            Chi tiết món đã bán (Snapshot giá bán &amp; giá vốn bất biến tại thời điểm tạo đơn)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left">
            <thead>
              <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase text-outline">
                <th className="px-4 py-3.5">Sản phẩm (Snapshot)</th>
                <th className="px-3 py-3.5 text-right">Số lượng</th>
                <th className="px-3 py-3.5 text-right">Giá bán (Snapshot)</th>
                <th className="px-3 py-3.5 text-right">Giá vốn/đv</th>
                <th className="px-3 py-3.5 text-right">Thành tiền</th>
                <th className="px-4 py-3.5 text-right">Lãi gộp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40 text-body-md">
              {(order.items ?? []).map((item) => (
                <tr key={item.id}>
                  <td className="px-4 py-3.5">
                    <p className="font-semibold text-on-surface">{item.productNameSnapshot}</p>
                    <p className="text-label-sm tabular-nums text-outline">
                      {item.productSkuSnapshot} · {item.unitNameSnapshot}
                    </p>
                  </td>
                  <td className="px-3 py-3.5 text-right tabular-nums">
                    {formatQuantity(item.quantity)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                    {formatVnd(item.sellingPriceSnapshot)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right tabular-nums text-outline">
                    {formatUnitCost(item.unitCostSnapshot)}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                    {formatVnd(item.lineTotal)}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3.5 text-right font-semibold tabular-nums text-primary">
                    {formatVnd(item.lineProfit)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </DashboardLayout>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Eye,
  MonitorSmartphone,
  ReceiptText,
  RefreshCw,
  Search,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/useDebounce';
import { AUTH_ROUTES, ORDER_PAYMENT_METHODS, ORDER_SOURCES } from '@/utils/constants';
import {
  formatOrderSourceLabel,
  formatPaymentMethodLabel,
  formatVietnamDateTime,
  formatVnd,
} from '@/utils/formatters';
import { useOrdersQuery, useOrderSummaryQuery } from '../hooks/useOrders';

export function OrdersListPage() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);

  const { data: summary } = useOrderSummaryQuery();
  const { data, isLoading, isError, refetch } = useOrdersQuery({
    q: debouncedSearch.trim() || undefined,
    orderSource: sourceFilter || undefined,
    paymentMethod: paymentFilter || undefined,
    page: 0,
    size: 20,
  });

  const orders = data?.items ?? [];

  return (
    <DashboardLayout>
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
            Danh sách đơn hàng
          </h1>
          <p className="mt-0.5 text-body-md text-on-surface-variant">
            Lưu trữ toàn bộ đơn bán POS và đối soát QR chung kèm snapshot giá bán, giá vốn &amp; lãi
            gộp.
          </p>
        </div>

        <Button type="button" onClick={() => navigate(AUTH_ROUTES.POS)}>
          <MonitorSmartphone className="h-4 w-4" />
          <span>Mở quầy bán hàng POS</span>
        </Button>
      </section>

      {/* Real KPI Row */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Doanh thu hôm nay</span>
            <Wallet className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-2 text-headline-lg font-bold tabular-nums text-primary">
            {formatVnd(summary?.todayRevenue ?? 0)}
          </p>
          <p className="mt-1 text-label-sm text-outline">{summary?.todayOrderCount ?? 0} đơn hôm nay</p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Lợi nhuận gộp hôm nay</span>
            <TrendingUp className="h-5 w-5 text-tertiary" />
          </div>
          <p className="mt-2 text-headline-lg font-bold tabular-nums text-tertiary">
            {formatVnd(summary?.todayGrossProfit ?? 0)}
          </p>
          <p className="mt-1 text-label-sm text-outline">
            Giá vốn COGS: {formatVnd(summary?.todayCost ?? 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Tổng doanh thu tích lũy</span>
            <ReceiptText className="h-5 w-5 text-on-surface-variant" />
          </div>
          <p className="mt-2 text-headline-lg font-bold tabular-nums text-on-surface">
            {formatVnd(summary?.totalRevenue ?? 0)}
          </p>
          <p className="mt-1 text-label-sm text-outline">{summary?.totalOrderCount ?? 0} đơn hoàn tất</p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Tổng lãi gộp tích lũy</span>
            <TrendingUp className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-2 text-headline-lg font-bold tabular-nums text-primary">
            {formatVnd(summary?.totalGrossProfit ?? 0)}
          </p>
          <p className="mt-1 text-label-sm text-outline">Tính từ snapshot giá bán &amp; giá vốn</p>
        </div>
      </section>

      {/* Filters */}
      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm sm:grid-cols-12">
        <div className="relative sm:col-span-6">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          <Input
            aria-label="Tìm đơn hàng"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Tìm mã đơn (DH...), tên hoặc SĐT khách hàng..."
            className="h-10 pl-9"
          />
        </div>
        <select
          aria-label="Lọc nguồn đơn hàng"
          value={sourceFilter}
          onChange={(e) => setSourceFilter(e.target.value)}
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md sm:col-span-3"
        >
          <option value="">Tất cả nguồn đơn</option>
          {Object.values(ORDER_SOURCES).map((s) => (
            <option key={s} value={s}>
              {formatOrderSourceLabel(s)}
            </option>
          ))}
        </select>
        <select
          aria-label="Lọc phương thức thanh toán"
          value={paymentFilter}
          onChange={(e) => setPaymentFilter(e.target.value)}
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md sm:col-span-3"
        >
          <option value="">Tất cả thanh toán</option>
          {Object.values(ORDER_PAYMENT_METHODS).map((m) => (
            <option key={m} value={m}>
              {formatPaymentMethodLabel(m)}
            </option>
          ))}
        </select>
      </section>

      {/* Orders Table */}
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
            <p className="text-title-lg text-on-surface">Không thể tải danh sách đơn hàng</p>
            <Button type="button" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              <span>Thử lại</span>
            </Button>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center text-body-md text-outline">
            Chưa có đơn hàng nào. Hãy bán hàng tại quầy POS hoặc xác nhận giao dịch QR chung.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[880px] text-left">
              <thead>
                <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase text-outline">
                  <th className="px-4 py-3.5">Mã đơn &amp; Thời gian</th>
                  <th className="px-3 py-3.5">Khách hàng</th>
                  <th className="px-3 py-3.5">Nguồn &amp; Thanh toán</th>
                  <th className="px-3 py-3.5 text-right">Tổng thu</th>
                  <th className="px-3 py-3.5 text-right">Giá vốn</th>
                  <th className="px-3 py-3.5 text-right">Lãi gộp</th>
                  <th className="px-4 py-3.5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline-variant/40 text-body-md">
                {orders.map((order) => (
                  <tr key={order.id} className="hover:bg-surface-container-low/40">
                    <td className="px-4 py-3.5">
                      <p className="font-semibold tabular-nums text-primary">{order.orderCode}</p>
                      <p className="text-label-sm tabular-nums text-outline">
                        {formatVietnamDateTime(order.orderedAt)}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-on-surface">
                      {order.customerName || 'Khách lẻ'}
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="flex flex-wrap gap-1.5">
                        <Badge
                          variant={
                            order.orderSource === ORDER_SOURCES.COMMON_QR ? 'secondary' : 'primary'
                          }
                        >
                          {formatOrderSourceLabel(order.orderSource)}
                        </Badge>
                        <Badge variant="outline">
                          {formatPaymentMethodLabel(order.paymentMethod)}
                        </Badge>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                      {formatVnd(order.totalAmount)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right tabular-nums text-outline">
                      {formatVnd(order.totalCost)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3.5 text-right font-semibold tabular-nums text-primary">
                      {formatVnd(order.grossProfit)}
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => navigate(`/orders/${order.id}`)}
                      >
                        <Eye className="h-4 w-4" />
                        <span>Xem</span>
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}

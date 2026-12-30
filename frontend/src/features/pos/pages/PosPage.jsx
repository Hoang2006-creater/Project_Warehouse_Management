import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckCircle2,
  Coffee,
  CreditCard,
  Loader2,
  Minus,
  Plus,
  ReceiptText,
  Search,
  ShoppingCart,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useCategoriesQuery } from '@/features/products/hooks/useCategories';
import { useProductsQuery } from '@/features/products/hooks/useProducts';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';
import {
  AUTH_ROUTES,
  CATALOG_STATUS,
  ORDER_PAYMENT_METHODS,
  PRODUCT_TYPES,
} from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import {
  formatPaymentMethodLabel,
  formatPriceDigits,
  formatProductTypeLabel,
  formatVnd,
  parsePriceDigits,
} from '@/utils/formatters';
import { useCreateOrderMutation } from '../hooks/useOrders';

export function PosPage() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState('');
  const debouncedSearch = useDebounce(searchInput, 200);

  const { data: categories = [] } = useCategoriesQuery();
  const { data: productsData, isLoading } = useProductsQuery({
    q: debouncedSearch.trim() || undefined,
    categoryId: selectedCategoryId || undefined,
    status: CATALOG_STATUS.ACTIVE,
    page: 0,
    size: 100,
  });

  const createOrderMutation = useCreateOrderMutation();

  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [discountText, setDiscountText] = useState('');
  const [paymentMethod, setPaymentMethod] = useState(ORDER_PAYMENT_METHODS.CASH);
  const [note, setNote] = useState('');
  const [lastOrder, setLastOrder] = useState(null);

  const products = productsData?.page?.items ?? [];

  const handleAddToCart = (product) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        return prev.map((item, i) =>
          i === idx ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [
        ...prev,
        {
          productId: product.id,
          sku: product.sku,
          name: product.name,
          unitName: product.unitName,
          productType: product.productType,
          sellingPrice: Number(product.sellingPrice),
          quantity: 1,
        },
      ];
    });
  };

  const handleChangeQty = (productId, delta) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + item.sellingPrice * item.quantity, 0),
    [cart]
  );
  const discountAmount = useMemo(() => {
    if (!discountText.trim()) return 0;
    const parsed = parsePriceDigits(discountText);
    return Number.isNaN(parsed) ? 0 : parsed;
  }, [discountText]);
  const discountInvalid = discountAmount < 0 || discountAmount > subtotal;
  const totalAmount = Math.max(0, subtotal - (discountInvalid ? 0 : discountAmount));
  const totalItemsCount = useMemo(() => cart.reduce((s, i) => s + i.quantity, 0), [cart]);

  const handleCheckout = async () => {
    if (cart.length === 0) {
      toast.error('Giỏ hàng đang trống. Vui lòng chọn sản phẩm.');
      return;
    }
    if (discountInvalid) {
      toast.error('Giảm giá không được lớn hơn tổng tiền hàng');
      return;
    }

    try {
      const res = await createOrderMutation.mutateAsync({
        customerName: customerName.trim() || null,
        discountAmount,
        paymentMethod,
        note: note.trim() || null,
        items: cart.map((i) => ({ productId: i.productId, quantity: i.quantity })),
      });
      setLastOrder(res.data);
      setCart([]);
      setCustomerName('');
      setDiscountText('');
      setNote('');
      toast.success(`Thanh toán thành công đơn ${res.data.orderCode}! Đã lưu snapshot & trừ kho.`);
    } catch (err) {
      toast.error(parseApiError(err, 'Không thể tạo đơn hàng').message);
    }
  };

  return (
    <DashboardLayout>
      {/* Header matching Stitch NH2-07 */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
            Bán hàng tại quầy (POS)
          </h1>
          <p className="mt-0.5 text-body-md text-on-surface-variant">
            Chọn món nhanh, thanh toán tạo đơn, tự động lưu snapshot giá bán/giá vốn và trừ tồn kho.
          </p>
        </div>

        <Button type="button" variant="outline" onClick={() => navigate(AUTH_ROUTES.ORDERS)}>
          <ReceiptText className="h-4 w-4" />
          <span>Lịch sử đơn hàng</span>
        </Button>
      </section>

      {lastOrder && (
        <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-primary/40 bg-primary-fixed/25 p-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 shrink-0 text-primary" />
            <div>
              <p className="font-semibold text-on-surface">
                Đã tạo đơn hàng <span className="tabular-nums text-primary">{lastOrder.orderCode}</span>{' '}
                · Tổng thu: <span className="tabular-nums">{formatVnd(lastOrder.totalAmount)}</span>
              </p>
              <p className="text-label-sm text-on-surface-variant">
                Giá vốn COGS: {formatVnd(lastOrder.totalCost)} · Lãi gộp:{' '}
                <strong className="text-primary">{formatVnd(lastOrder.grossProfit)}</strong>
              </p>
            </div>
          </div>
          <Button type="button" size="sm" onClick={() => navigate(`/orders/${lastOrder.id}`)}>
            Xem hóa đơn chi tiết
          </Button>
        </section>
      )}

      {/* Main 12-Column Split POS Layout (8/12 Products, 4/12 Cart) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Product Catalog Grid (8/12) */}
        <section className="space-y-4 lg:col-span-8">
          <div className="space-y-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                aria-label="Tìm sản phẩm bán tại quầy"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm nhanh món theo tên hoặc mã SKU..."
                className="h-10 pl-9"
              />
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('')}
                className={cn(
                  'rounded-full px-3 py-1 text-label-sm font-medium',
                  !selectedCategoryId
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant'
                )}
              >
                Tất cả danh mục
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(String(cat.id))}
                  className={cn(
                    'rounded-full px-3 py-1 text-label-sm font-medium',
                    selectedCategoryId === String(cat.id)
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container-low text-on-surface-variant'
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="h-36 animate-pulse rounded-2xl bg-surface-container-low" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest p-12 text-center">
              <Coffee className="mx-auto h-10 w-10 text-primary" />
              <p className="mt-2 font-semibold text-on-surface">Chưa có sản phẩm đang kinh doanh</p>
              <Button
                type="button"
                size="sm"
                className="mt-3"
                onClick={() => navigate(AUTH_ROUTES.PRODUCTS_CREATE)}
              >
                Thêm sản phẩm mới
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {products.map((prod) => {
                const inCart = cart.find((c) => c.productId === prod.id);
                return (
                  <button
                    key={prod.id}
                    type="button"
                    onClick={() => handleAddToCart(prod)}
                    className={cn(
                      'flex flex-col justify-between rounded-2xl border bg-surface-container-lowest p-4 text-left shadow-sm transition-all hover:border-primary hover:shadow',
                      inCart ? 'border-primary ring-2 ring-primary/15' : 'border-outline-variant/60'
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-title-md font-semibold text-on-surface">
                          {prod.name}
                        </p>
                        <p className="text-[11px] tabular-nums text-outline">{prod.sku}</p>
                      </div>
                      {inCart && <Badge variant="primary">×{inCart.quantity}</Badge>}
                    </div>

                    <div className="mt-4 flex items-end justify-between gap-2">
                      <span className="text-[11px] text-outline">
                        {formatProductTypeLabel(prod.productType)}
                      </span>
                      <span className="whitespace-nowrap text-title-lg font-bold tabular-nums text-primary">
                        {formatVnd(prod.sellingPrice)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* Right: Sticky Cart & Checkout Panel (4/12) */}
        <aside className="lg:col-span-4">
          <div className="space-y-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm lg:sticky lg:top-[88px]">
            <div className="flex items-center justify-between border-b border-outline-variant/50 pb-3">
              <div className="flex items-center gap-2">
                <ShoppingCart className="h-5 w-5 text-primary" />
                <h2 className="text-headline-sm text-on-surface">Giỏ hàng hiện tại</h2>
              </div>
              <Badge variant="primary">{totalItemsCount} món</Badge>
            </div>

            {cart.length === 0 ? (
              <div className="rounded-xl border border-dashed border-outline-variant/70 bg-surface-bright px-4 py-8 text-center text-body-md text-outline">
                Chạm vào sản phẩm bên trái để thêm vào đơn hàng.
              </div>
            ) : (
              <ul className="max-h-[280px] divide-y divide-outline-variant/40 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <li key={item.productId} className="flex items-center justify-between gap-2 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-on-surface">{item.name}</p>
                      <p className="text-label-sm tabular-nums text-outline">
                        {formatVnd(item.sellingPrice)} / {item.unitName}
                      </p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        aria-label={`Giảm ${item.name}`}
                        onClick={() => handleChangeQty(item.productId, -1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-outline-variant hover:bg-surface-container-low"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                      <span className="w-7 text-center font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        aria-label={`Tăng ${item.name}`}
                        onClick={() => handleChangeQty(item.productId, 1)}
                        className="flex h-7 w-7 items-center justify-center rounded-lg border border-outline-variant hover:bg-surface-container-low"
                      >
                        <Plus className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Xóa ${item.name}`}
                        onClick={() => handleRemoveFromCart(item.productId)}
                        className="ml-1 rounded-lg p-1 text-error hover:bg-error-container/50"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <div className="space-y-3 border-t border-outline-variant/50 pt-3">
              <div>
                <Label htmlFor="pos-customer" className="mb-1 text-label-sm">
                  Tên khách hàng (tùy chọn)
                </Label>
                <Input
                  id="pos-customer"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Khách lẻ"
                  className="h-9"
                />
              </div>

              <div className="flex items-center justify-between text-body-md text-on-surface-variant">
                <span>Tạm tính</span>
                <span className="font-semibold tabular-nums text-on-surface">
                  {formatVnd(subtotal)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="pos-discount" className="text-body-md text-on-surface-variant">
                  Giảm giá (₫)
                </Label>
                <Input
                  id="pos-discount"
                  type="text"
                  inputMode="numeric"
                  value={discountText}
                  hasError={discountInvalid}
                  onChange={(e) => setDiscountText(formatPriceDigits(e.target.value))}
                  placeholder="0"
                  className="h-9 w-32 text-right tabular-nums"
                />
              </div>

              <div className="flex items-center justify-between border-t border-outline-variant/60 pt-2.5">
                <span className="text-title-md font-semibold text-on-surface">Khách phải trả</span>
                <span className="whitespace-nowrap text-headline-md font-bold tabular-nums text-primary">
                  {formatVnd(totalAmount)}
                </span>
              </div>
            </div>

            <div className="space-y-2 border-t border-outline-variant/50 pt-3">
              <Label className="flex items-center gap-1.5 text-label-sm text-on-surface">
                <CreditCard className="h-4 w-4 text-primary" />
                <span>Phương thức thanh toán</span>
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {Object.values(ORDER_PAYMENT_METHODS).map((method) => (
                  <button
                    key={method}
                    type="button"
                    onClick={() => setPaymentMethod(method)}
                    className={cn(
                      'rounded-xl border px-2 py-2 text-center text-label-sm font-medium',
                      paymentMethod === method
                        ? 'border-primary bg-primary-fixed/40 font-semibold text-on-primary-fixed-variant'
                        : 'border-outline-variant/70 bg-surface-bright text-on-surface-variant'
                    )}
                  >
                    {formatPaymentMethodLabel(method)}
                  </button>
                ))}
              </div>
            </div>

            <Button
              type="button"
              disabled={createOrderMutation.isPending || cart.length === 0 || discountInvalid}
              onClick={handleCheckout}
              className="h-12 w-full rounded-[10px] text-title-md font-semibold"
            >
              {createOrderMutation.isPending ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span className="whitespace-nowrap">
                Thanh toán &amp; Tạo đơn ({formatVnd(totalAmount)})
              </span>
            </Button>

            {cart.some((i) => i.productType === PRODUCT_TYPES.MADE_TO_ORDER) && (
              <p className="text-[11px] text-outline">
                Đơn có món pha chế sẽ tự động trừ nguyên liệu theo công thức đã thiết lập.
              </p>
            )}
          </div>
        </aside>
      </div>
    </DashboardLayout>
  );
}

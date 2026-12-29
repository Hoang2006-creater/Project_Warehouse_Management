import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Boxes,
  CheckCircle2,
  CreditCard,
  Loader2,
  Plus,
  Receipt,
  Save,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useIngredientsQuery } from '@/features/ingredients/hooks/useIngredients';
import { useProductsQuery, useUnitsQuery } from '@/features/products/hooks/useProducts';
import { useDebounce } from '@/hooks/useDebounce';
import {
  AUTH_ROUTES,
  INVENTORY_ITEM_TYPES,
  PAYMENT_METHODS,
  PRODUCT_TYPES,
  STOCK_RECEIPT_STATUS,
} from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import {
  formatPaymentMethodLabel,
  formatPriceDigits,
  formatQuantity,
  formatUnitCost,
  formatVnd,
  getClientConversionFactor,
  getCompatibleUnits,
  parsePriceDigits,
} from '@/utils/formatters';
import {
  useConfirmStockReceiptMutation,
  useCreateStockReceiptMutation,
  useStockReceiptDetailQuery,
  useUnitConversionsQuery,
  useUpdateStockReceiptMutation,
} from '../hooks/useInventory';

function toLocalDateTimeInput(iso) {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `sr-${crypto.randomUUID()}`;
  }
  return `sr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function StockReceiptFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const location = useLocation();
  const preselect = location.state?.preselect || null;
  const searchInputRef = useRef(null);
  const idempotencyKeyRef = useRef(generateIdempotencyKey());

  const { data: existingReceipt, isLoading: isLoadingReceipt } = useStockReceiptDetailQuery(
    isEditMode ? Number(id) : null
  );
  const { data: ingredientsData } = useIngredientsQuery({ page: 0, size: 100 });
  const { data: productsData } = useProductsQuery({ page: 0, size: 100 });
  const { data: units = [] } = useUnitsQuery();
  const { data: customConversions = [] } = useUnitConversionsQuery();

  const createMutation = useCreateStockReceiptMutation();
  const updateMutation = useUpdateStockReceiptMutation();
  const confirmMutation = useConfirmStockReceiptMutation();

  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [supplierInvoiceNumber, setSupplierInvoiceNumber] = useState('');
  const [receivedAtLocal, setReceivedAtLocal] = useState(() => toLocalDateTimeInput());
  const [paymentMethod, setPaymentMethod] = useState(PAYMENT_METHODS.CASH);
  const [discountText, setDiscountText] = useState('');
  const [note, setNote] = useState('');
  const [rows, setRows] = useState([]);
  const [itemSearch, setItemSearch] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [preselectApplied, setPreselectApplied] = useState(false);

  const debouncedSearch = useDebounce(itemSearch, 180);

  // Keyboard shortcut F3 focuses the quick item search box (per Stitch NH4-21 spec)
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'F3') {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // Warn user before leaving if form has unsaved items
  useEffect(() => {
    if (rows.length === 0) return undefined;
    const onBeforeUnload = (e) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [rows.length]);

  const catalogItems = useMemo(() => {
    const ingList = (ingredientsData?.page?.items ?? []).map((ing) => ({
      key: `INGREDIENT-${ing.id}`,
      itemType: INVENTORY_ITEM_TYPES.INGREDIENT,
      ingredientId: ing.id,
      productId: null,
      code: ing.code,
      name: ing.name,
      baseUnitId: ing.unitId,
      baseUnitCode: ing.unitCode,
      baseUnitName: ing.unitName,
      baseUnitType: ing.unitType,
      currentQuantity: Number(ing.currentQuantity ?? 0),
      currentAverageCost: Number(ing.averageCost ?? 0),
    }));

    const prodList = (productsData?.page?.items ?? [])
      .filter((p) => p.productType === PRODUCT_TYPES.DIRECT_SALE)
      .map((p) => {
        const unitObj = units.find((u) => u.id === p.unitId);
        return {
          key: `PRODUCT-${p.id}`,
          itemType: INVENTORY_ITEM_TYPES.PRODUCT,
          ingredientId: null,
          productId: p.id,
          code: p.sku,
          name: p.name,
          baseUnitId: p.unitId,
          baseUnitCode: p.unitCode,
          baseUnitName: p.unitName,
          baseUnitType: unitObj?.unitType || 'COUNT',
          currentQuantity: 0,
          currentAverageCost: 0,
        };
      });

    return [...ingList, ...prodList];
  }, [ingredientsData, productsData, units]);

  // Populate edit form
  useEffect(() => {
    if (isEditMode && existingReceipt) {
      if (existingReceipt.status !== STOCK_RECEIPT_STATUS.DRAFT) {
        toast.info('Phiếu nhập kho đã xác nhận/hủy không thể chỉnh sửa');
        navigate(`/inventory/receipts/${existingReceipt.id}`, { replace: true });
        return;
      }
      setSupplierName(existingReceipt.supplierName || '');
      setSupplierPhone(existingReceipt.supplierPhone || '');
      setSupplierInvoiceNumber(existingReceipt.supplierInvoiceNumber || '');
      setReceivedAtLocal(toLocalDateTimeInput(existingReceipt.receivedAt));
      setPaymentMethod(existingReceipt.paymentMethod || PAYMENT_METHODS.CASH);
      setDiscountText(
        Number(existingReceipt.discountAmount) > 0
          ? formatPriceDigits(Math.round(Number(existingReceipt.discountAmount)))
          : ''
      );
      setNote(existingReceipt.note || '');
      setRows(
        (existingReceipt.items ?? []).map((it, idx) => {
          const baseUnitObj = units.find((u) => u.id === it.baseUnitId);
          return {
            rowId: `edit-${it.id || idx}`,
            itemType: it.itemType,
            productId: it.productId,
            ingredientId: it.ingredientId,
            name: it.itemNameSnapshot,
            code: '',
            unitId: String(it.unitId),
            baseUnitId: it.baseUnitId,
            baseUnitCode: baseUnitObj?.code || '',
            baseUnitName: it.baseUnitNameSnapshot,
            baseUnitType: baseUnitObj?.unitType || 'COUNT',
            currentQuantity: 0,
            currentAverageCost: 0,
            quantity: String(Number(it.quantity)),
            unitPriceText: formatPriceDigits(Math.round(Number(it.unitPrice))),
          };
        })
      );
    }
  }, [isEditMode, existingReceipt, navigate, units]);

  // Preselect item if navigated from Ingredients or Inventory Overview
  useEffect(() => {
    if (!isEditMode && preselect && !preselectApplied && catalogItems.length > 0) {
      const targetKey = `${preselect.itemType}-${preselect.id}`;
      const match = catalogItems.find((item) => item.key === targetKey);
      if (match) {
        setRows([
          {
            rowId: `row-${Date.now()}`,
            itemType: match.itemType,
            productId: match.productId,
            ingredientId: match.ingredientId,
            name: match.name,
            code: match.code,
            unitId: String(match.baseUnitId),
            baseUnitId: match.baseUnitId,
            baseUnitCode: match.baseUnitCode,
            baseUnitName: match.baseUnitName,
            baseUnitType: match.baseUnitType,
            currentQuantity: match.currentQuantity,
            currentAverageCost: match.currentAverageCost,
            quantity: '1',
            unitPriceText: '',
          },
        ]);
      }
      setPreselectApplied(true);
    }
  }, [isEditMode, preselect, preselectApplied, catalogItems]);

  const filteredCatalog = useMemo(() => {
    const q = debouncedSearch.trim().toLowerCase();
    if (!q) return catalogItems.slice(0, 8);
    return catalogItems
      .filter((item) => item.name.toLowerCase().includes(q) || item.code.toLowerCase().includes(q))
      .slice(0, 10);
  }, [catalogItems, debouncedSearch]);

  const getAllowedUnitsForRow = (row) => {
    const metricUnits = getCompatibleUnits(row.baseUnitCode, row.baseUnitType, units);
    const customIds = new Set(
      customConversions
        .filter((c) =>
          row.itemType === INVENTORY_ITEM_TYPES.INGREDIENT
            ? c.ingredientId === row.ingredientId
            : c.productId === row.productId
        )
        .map((c) => c.fromUnitId)
    );
    const merged = [...metricUnits];
    for (const u of units) {
      if (customIds.has(u.id) && !merged.some((m) => m.id === u.id)) {
        merged.push(u);
      }
    }
    return merged.length > 0 ? merged : units;
  };

  const resolveRowConversionFactor = (row, selectedUnit) => {
    if (!selectedUnit) return 1;
    if (String(selectedUnit.id) === String(row.baseUnitId)) return 1;
    const custom = customConversions.find(
      (c) =>
        (row.itemType === INVENTORY_ITEM_TYPES.INGREDIENT
          ? c.ingredientId === row.ingredientId
          : c.productId === row.productId) &&
        String(c.fromUnitId) === String(selectedUnit.id) &&
        String(c.toUnitId) === String(row.baseUnitId)
    );
    if (custom) {
      return Number(custom.conversionFactor);
    }
    return getClientConversionFactor(selectedUnit.code, row.baseUnitCode);
  };

  const handleAddItem = (item) => {
    const existingIdx = rows.findIndex(
      (r) =>
        r.itemType === item.itemType &&
        r.ingredientId === item.ingredientId &&
        r.productId === item.productId &&
        String(r.unitId) === String(item.baseUnitId)
    );
    if (existingIdx >= 0) {
      setRows((prev) =>
        prev.map((r, idx) =>
          idx === existingIdx
            ? { ...r, quantity: String((Number(r.quantity) || 0) + 1) }
            : r
        )
      );
      toast.info(`Đã tăng số lượng "${item.name}" thêm 1`);
    } else {
      setRows((prev) => [
        ...prev,
        {
          rowId: `row-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          itemType: item.itemType,
          productId: item.productId,
          ingredientId: item.ingredientId,
          name: item.name,
          code: item.code,
          unitId: String(item.baseUnitId),
          baseUnitId: item.baseUnitId,
          baseUnitCode: item.baseUnitCode,
          baseUnitName: item.baseUnitName,
          baseUnitType: item.baseUnitType,
          currentQuantity: item.currentQuantity,
          currentAverageCost: item.currentAverageCost,
          quantity: '1',
          unitPriceText: '',
        },
      ]);
    }
    setItemSearch('');
  };

  const handleUpdateRow = (rowId, patch) => {
    setRows((prev) => prev.map((r) => (r.rowId === rowId ? { ...r, ...patch } : r)));
  };

  const handleRemoveRow = (rowId) => {
    setRows((prev) => prev.filter((r) => r.rowId !== rowId));
  };

  const subtotalAmount = useMemo(() => {
    return rows.reduce((sum, r) => {
      const qty = Number(r.quantity);
      const price = parsePriceDigits(r.unitPriceText);
      if (Number.isNaN(qty) || qty <= 0 || Number.isNaN(price) || price < 0) {
        return sum;
      }
      return sum + qty * price;
    }, 0);
  }, [rows]);

  const discountAmount = useMemo(() => {
    if (!discountText.trim()) return 0;
    const parsed = parsePriceDigits(discountText);
    return Number.isNaN(parsed) ? 0 : parsed;
  }, [discountText]);

  const discountInvalid = discountAmount < 0 || discountAmount > subtotalAmount;
  const computedTotal = Math.max(0, subtotalAmount - (discountInvalid ? 0 : discountAmount));

  const buildPayloadOrNotify = () => {
    if (rows.length === 0) {
      toast.error('Vui lòng thêm ít nhất một mặt hàng vào phiếu nhập kho');
      return null;
    }

    const items = [];
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const qty = Number(r.quantity);
      const unitPrice = parsePriceDigits(r.unitPriceText);
      if (Number.isNaN(qty) || qty <= 0) {
        toast.error(`Dòng ${i + 1} (${r.name}): Số lượng nhập phải lớn hơn 0`);
        return null;
      }
      if (Number.isNaN(unitPrice) || unitPrice < 0) {
        toast.error(`Dòng ${i + 1} (${r.name}): Vui lòng nhập đơn giá hợp lệ (không âm)`);
        return null;
      }
      items.push({
        productId: r.productId,
        ingredientId: r.ingredientId,
        unitId: Number(r.unitId),
        quantity: qty,
        unitPrice,
      });
    }

    if (discountAmount < 0) {
      toast.error('Chiết khấu phiếu nhập không được âm');
      return null;
    }
    if (discountAmount > subtotalAmount) {
      toast.error('Chiết khấu không được lớn hơn tổng tiền hàng');
      return null;
    }

    return {
      supplierName: supplierName.trim() || null,
      supplierPhone: supplierPhone.trim() || null,
      supplierInvoiceNumber: supplierInvoiceNumber.trim() || null,
      receivedAt: receivedAtLocal ? new Date(receivedAtLocal).toISOString() : new Date().toISOString(),
      discountAmount,
      paymentMethod,
      idempotencyKey: isEditMode ? null : idempotencyKeyRef.current,
      note: note.trim() || null,
      items,
    };
  };

  const isBusy =
    createMutation.isPending || updateMutation.isPending || confirmMutation.isPending;

  const handleSaveDraft = async () => {
    const payload = buildPayloadOrNotify();
    if (!payload) return;

    try {
      const res = isEditMode
        ? await updateMutation.mutateAsync({ id: Number(id), payload })
        : await createMutation.mutateAsync(payload);
      toast.success('Đã lưu phiếu nhập kho nháp');
      navigate(`/inventory/receipts/${res.data.id}`, { replace: true });
    } catch (error) {
      toast.error(parseApiError(error, 'Không thể lưu phiếu nhập kho').message);
    }
  };

  const handleRequestConfirm = () => {
    const payload = buildPayloadOrNotify();
    if (!payload) return;
    setConfirmOpen(true);
  };

  const handleConfirmStockIn = async () => {
    const payload = buildPayloadOrNotify();
    if (!payload) {
      setConfirmOpen(false);
      return;
    }
    try {
      const savedRes = isEditMode
        ? await updateMutation.mutateAsync({ id: Number(id), payload })
        : await createMutation.mutateAsync(payload);
      const receiptId = savedRes.data.id;
      await confirmMutation.mutateAsync(receiptId);
      setConfirmOpen(false);
      toast.success('Đã xác nhận nhập kho! Tồn kho và giá vốn bình quân đã được cập nhật.');
      navigate(`/inventory/receipts/${receiptId}`, { replace: true });
    } catch (error) {
      setConfirmOpen(false);
      toast.error(parseApiError(error, 'Không thể xác nhận phiếu nhập kho').message);
    }
  };

  if (isEditMode && isLoadingReceipt) {
    return (
      <DashboardLayout>
        <div className="h-96 animate-pulse rounded-2xl bg-surface-container-low" />
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* Page Header matching Stitch NH4-21 */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(AUTH_ROUTES.STOCK_RECEIPTS)}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại</span>
          </Button>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-headline-lg-mobile font-bold text-on-surface sm:text-[24px]">
                {isEditMode
                  ? `Chỉnh sửa phiếu nhập ${existingReceipt?.receiptCode || ''}`
                  : 'Tạo phiếu nhập kho'}
              </h1>
              <Badge variant="outline">
                {isEditMode ? existingReceipt?.receiptCode : 'Mã phiếu tự sinh (PN...)'}
              </Badge>
            </div>
            <p className="text-label-md text-on-surface-variant">
              Hỗ trợ nhập nguyên liệu và sản phẩm bán trực tiếp kèm quy đổi đơn vị và tính giá vốn
              bình quân gia quyền.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled
            title="Tính năng điền tự động từ đề xuất AI sẽ triển khai ở giai đoạn sau"
            className="border-secondary/30 bg-secondary-fixed/50 text-secondary opacity-70"
          >
            <Sparkles className="h-4 w-4" />
            <span>Điền tự động từ đề xuất AI</span>
          </Button>
          <Button type="button" variant="outline" size="sm" disabled={isBusy} onClick={handleSaveDraft}>
            {isBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Lưu nháp</span>
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={isBusy}
            onClick={() => navigate(AUTH_ROUTES.STOCK_RECEIPTS)}
          >
            Hủy
          </Button>
        </div>
      </section>

      {/* Main 12-Column Grid matching Stitch NH4-21 (8/12 Left, 4/12 Right Sticky) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* LEFT COLUMN (8/12) */}
        <div className="space-y-5 lg:col-span-8">
          {/* Card 1: Thông tin nhà cung cấp & chứng từ */}
          <section className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <Receipt className="h-5 w-5 text-primary" />
              <h2 className="text-headline-sm text-on-surface">
                Thông tin nhà cung cấp &amp; chứng từ
              </h2>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <Label htmlFor="receipt-supplier" className="mb-1.5">
                  Nhà cung cấp
                </Label>
                <Input
                  id="receipt-supplier"
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  disabled={isBusy}
                  placeholder="VD: Đại lý Cà phê Cao Nguyên"
                  className="h-10"
                />
              </div>

              <div>
                <Label htmlFor="receipt-date" className="mb-1.5">
                  Thời gian nhập kho
                </Label>
                <Input
                  id="receipt-date"
                  type="datetime-local"
                  value={receivedAtLocal}
                  onChange={(e) => setReceivedAtLocal(e.target.value)}
                  disabled={isBusy}
                  className="h-10 tabular-nums"
                />
              </div>

              <div>
                <Label htmlFor="receipt-invoice" className="mb-1.5">
                  Số hóa đơn NCC
                </Label>
                <Input
                  id="receipt-invoice"
                  value={supplierInvoiceNumber}
                  onChange={(e) => setSupplierInvoiceNumber(e.target.value)}
                  disabled={isBusy}
                  placeholder="VD: HD-2026-001"
                  className="h-10"
                />
              </div>

              <div>
                <Label htmlFor="receipt-phone" className="mb-1.5">
                  SĐT nhà cung cấp
                </Label>
                <Input
                  id="receipt-phone"
                  type="tel"
                  value={supplierPhone}
                  onChange={(e) => setSupplierPhone(e.target.value)}
                  disabled={isBusy}
                  placeholder="0909 123 456"
                  className="h-10 tabular-nums"
                />
              </div>
            </div>
          </section>

          {/* Card 2: Danh sách nguyên liệu nhập kho & quy đổi đơn vị */}
          <section className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm">
            <div className="space-y-3 border-b border-outline-variant/50 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Boxes className="h-5 w-5 text-primary" />
                  <h2 className="text-headline-sm text-on-surface">
                    Danh sách nguyên liệu nhập kho &amp; quy đổi đơn vị
                  </h2>
                  <Badge variant="primary">{rows.length} dòng</Badge>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => navigate(AUTH_ROUTES.INGREDIENTS)}
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Tạo nguyên liệu mới</span>
                </Button>
              </div>

              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
                <Input
                  ref={searchInputRef}
                  aria-label="Tìm nguyên liệu hoặc sản phẩm để thêm vào phiếu nhập"
                  value={itemSearch}
                  onChange={(e) => setItemSearch(e.target.value)}
                  placeholder="Tìm theo tên hoặc mã SKU (Nhấn F3 để focus nhanh)..."
                  className="h-10 pl-9 pr-14"
                />
                <kbd className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-outline-variant bg-surface-container-low px-1.5 py-0.5 text-[11px] font-semibold text-outline">
                  F3
                </kbd>
              </div>

              <div className="flex flex-wrap gap-2">
                {filteredCatalog.length === 0 ? (
                  <p className="text-label-md text-outline">
                    Không tìm thấy mặt hàng phù hợp. Hãy tạo nguyên liệu hoặc sản phẩm bán trực tiếp
                    trước.
                  </p>
                ) : (
                  filteredCatalog.map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      disabled={isBusy}
                      onClick={() => handleAddItem(item)}
                      className="inline-flex items-center gap-2 rounded-xl border border-outline-variant/70 bg-surface-bright px-3 py-1.5 text-label-md text-on-surface transition-colors hover:border-primary hover:bg-primary-fixed/25"
                    >
                      <Plus className="h-3.5 w-3.5 text-primary" />
                      <span className="font-medium">{item.name}</span>
                      <span className="text-[11px] tabular-nums text-outline">
                        ({item.itemType === INVENTORY_ITEM_TYPES.INGREDIENT ? 'NL' : 'SP'} · Tồn:{' '}
                        {formatQuantity(item.currentQuantity)} {item.baseUnitName})
                      </span>
                    </button>
                  ))
                )}
              </div>
            </div>

            {/* Responsive Table (Desktop/Tablet) */}
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase tracking-wider text-outline">
                    <th className="px-4 py-3">Mặt hàng &amp; Quy đổi</th>
                    <th className="px-3 py-3">Đơn vị nhập</th>
                    <th className="px-3 py-3 text-right">Số lượng</th>
                    <th className="px-3 py-3 text-right">Đơn giá nhập (₫)</th>
                    <th className="px-4 py-3 text-right">Thành tiền</th>
                    <th className="px-3 py-3 text-center">Xóa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40 text-body-md">
                  {rows.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-4 py-10 text-center text-outline">
                        Chưa có mặt hàng nào. Hãy chọn nguyên liệu hoặc sản phẩm bán trực tiếp ở
                        khung tìm kiếm phía trên.
                      </td>
                    </tr>
                  ) : (
                    rows.map((row) => {
                      const allowedUnits = getAllowedUnitsForRow(row);
                      const selectedUnit = units.find((u) => String(u.id) === String(row.unitId));
                      const factor = resolveRowConversionFactor(row, selectedUnit);
                      const qtyNum = Number(row.quantity);
                      const priceNum = parsePriceDigits(row.unitPriceText);
                      const qtyInvalid = Number.isNaN(qtyNum) || qtyNum <= 0;
                      const priceInvalid =
                        row.unitPriceText.trim() !== '' && (Number.isNaN(priceNum) || priceNum < 0);
                      const lineTotal =
                        !qtyInvalid && !Number.isNaN(priceNum) && priceNum >= 0
                          ? qtyNum * priceNum
                          : 0;
                      const convertedQty =
                        factor && !qtyInvalid ? qtyNum * factor : null;
                      const projectedAvgCost =
                        convertedQty && convertedQty > 0 && lineTotal >= 0
                          ? (row.currentQuantity * row.currentAverageCost + lineTotal) /
                            (row.currentQuantity + convertedQty)
                          : null;

                      return (
                        <tr key={row.rowId} className="align-top">
                          <td className="px-4 py-3">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <p className="font-semibold text-on-surface">{row.name}</p>
                              <Badge
                                variant={
                                  row.itemType === INVENTORY_ITEM_TYPES.INGREDIENT
                                    ? 'primary'
                                    : 'outline'
                                }
                              >
                                {row.itemType === INVENTORY_ITEM_TYPES.INGREDIENT
                                  ? 'Nguyên liệu'
                                  : 'SP trực tiếp'}
                              </Badge>
                            </div>
                            {row.code && (
                              <p className="mt-0.5 text-label-sm tabular-nums text-outline">
                                {row.code}
                              </p>
                            )}
                            {convertedQty !== null && (
                              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center rounded-md bg-primary-fixed/40 px-2 py-0.5 text-[11px] font-medium tabular-nums text-on-primary-fixed-variant">
                                  {factor && factor !== 1
                                    ? `${formatQuantity(qtyNum)} ${selectedUnit?.name || ''} → ${formatQuantity(convertedQty)} ${row.baseUnitName}`
                                    : `${formatQuantity(convertedQty)} ${row.baseUnitName}`}
                                </span>
                                {projectedAvgCost !== null && priceNum > 0 && (
                                  <span className="text-[11px] tabular-nums text-outline">
                                    Giá vốn BQ dự kiến: {formatUnitCost(projectedAvgCost)}/
                                    {row.baseUnitName}
                                  </span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="px-3 py-3">
                            <select
                              aria-label={`Đơn vị nhập ${row.name}`}
                              value={row.unitId}
                              disabled={isBusy}
                              onChange={(e) =>
                                handleUpdateRow(row.rowId, { unitId: e.target.value })
                              }
                              className="h-9 rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 text-label-md text-on-surface"
                            >
                              {allowedUnits.map((u) => (
                                <option key={u.id} value={u.id}>
                                  {u.name}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="px-3 py-3 text-right">
                            <Input
                              aria-label={`Số lượng ${row.name}`}
                              type="number"
                              step="any"
                              min="0"
                              value={row.quantity}
                              disabled={isBusy}
                              hasError={qtyInvalid}
                              onChange={(e) =>
                                handleUpdateRow(row.rowId, { quantity: e.target.value })
                              }
                              className="ml-auto h-9 w-24 text-right tabular-nums"
                            />
                            {qtyInvalid && (
                              <p className="mt-1 text-[11px] text-error">Phải &gt; 0</p>
                            )}
                          </td>
                          <td className="px-3 py-3 text-right">
                            <Input
                              aria-label={`Đơn giá nhập ${row.name}`}
                              type="text"
                              inputMode="numeric"
                              placeholder="0"
                              value={row.unitPriceText}
                              disabled={isBusy}
                              hasError={priceInvalid}
                              onChange={(e) =>
                                handleUpdateRow(row.rowId, {
                                  unitPriceText: formatPriceDigits(e.target.value),
                                })
                              }
                              className="ml-auto h-9 w-36 text-right tabular-nums"
                            />
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 text-right font-semibold tabular-nums text-on-surface">
                            {formatVnd(lineTotal)}
                          </td>
                          <td className="px-3 py-3 text-center">
                            <button
                              type="button"
                              disabled={isBusy}
                              aria-label={`Xóa dòng ${row.name}`}
                              onClick={() => handleRemoveRow(row.rowId)}
                              className="rounded-lg p-1.5 text-error hover:bg-error-container/50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Note below table */}
            <div className="border-t border-outline-variant/50 bg-surface-bright p-5">
              <Label htmlFor="receipt-note" className="mb-1.5">
                Ghi chú nhập hàng
              </Label>
              <Input
                id="receipt-note"
                value={note}
                onChange={(e) => setNote(e.target.value)}
                disabled={isBusy}
                placeholder="Ghi chú thêm về lô hàng, hạn sử dụng, điều kiện bảo quản..."
                className="h-10 bg-surface-container-lowest"
              />
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN (4/12 Sticky) — Quyết toán phiếu nhập */}
        <aside className="lg:col-span-4">
          <div className="space-y-5 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm lg:sticky lg:top-[88px]">
            <div className="flex items-center justify-between border-b border-outline-variant/50 pb-3.5">
              <h2 className="text-headline-sm text-on-surface">Quyết toán phiếu nhập</h2>
              <Badge variant="outline">{rows.length} mặt hàng</Badge>
            </div>

            <div className="space-y-3 text-body-md">
              <div className="flex items-center justify-between text-on-surface-variant">
                <span>Tổng số mặt hàng</span>
                <span className="font-semibold tabular-nums text-on-surface">{rows.length}</span>
              </div>

              <div className="flex items-center justify-between text-on-surface-variant">
                <span>Tổng tiền hàng</span>
                <span className="whitespace-nowrap font-semibold tabular-nums text-on-surface">
                  {formatVnd(subtotalAmount)}
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="receipt-discount" className="text-on-surface-variant">
                    Chiết khấu (₫)
                  </Label>
                  <Input
                    id="receipt-discount"
                    aria-label="Chiết khấu phiếu nhập"
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    value={discountText}
                    disabled={isBusy}
                    hasError={discountInvalid}
                    onChange={(e) => setDiscountText(formatPriceDigits(e.target.value))}
                    className="h-9 w-36 text-right tabular-nums"
                  />
                </div>
                {discountInvalid && (
                  <p className="text-right text-[11px] text-error">
                    Chiết khấu không được lớn hơn tổng tiền hàng
                  </p>
                )}
              </div>

              <div className="flex items-center justify-between border-t border-outline-variant/60 pt-3">
                <span className="text-title-md font-semibold text-on-surface">Tổng thanh toán</span>
                <span className="whitespace-nowrap text-headline-md font-bold tabular-nums text-primary">
                  {formatVnd(computedTotal)}
                </span>
              </div>
              <p className="text-[11px] text-outline">
                Tổng tiền nhập: {formatVnd(computedTotal)} · Backend sẽ tính toán và phân bổ chiết
                khấu chính thức khi lưu.
              </p>
            </div>

            {/* Hình thức thanh toán */}
            <div className="space-y-2 border-t border-outline-variant/50 pt-4">
              <Label className="flex items-center gap-1.5 text-label-md text-on-surface">
                <CreditCard className="h-4 w-4 text-primary" />
                <span>Hình thức thanh toán</span>
              </Label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  PAYMENT_METHODS.CASH,
                  PAYMENT_METHODS.BANK_TRANSFER,
                  PAYMENT_METHODS.SUPPLIER_DEBT,
                ].map((method) => {
                  const selected = paymentMethod === method;
                  return (
                    <button
                      key={method}
                      type="button"
                      disabled={isBusy}
                      onClick={() => setPaymentMethod(method)}
                      className={`rounded-xl border px-2 py-2 text-center text-label-sm font-medium transition-colors ${
                        selected
                          ? 'border-primary bg-primary-fixed/40 font-semibold text-on-primary-fixed-variant'
                          : 'border-outline-variant/70 bg-surface-bright text-on-surface-variant hover:border-primary/40'
                      }`}
                    >
                      {formatPaymentMethodLabel(method)}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Primary CTA matching Stitch NH4-21 */}
            <div className="space-y-2.5 border-t border-outline-variant/50 pt-4">
              <Button
                type="button"
                disabled={isBusy || rows.length === 0 || discountInvalid}
                onClick={handleRequestConfirm}
                className="h-12 w-full rounded-[10px] text-title-md font-semibold"
              >
                {confirmMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" />
                )}
                <span className="whitespace-nowrap">
                  Hoàn tất &amp; Nhập vào kho ({formatVnd(computedTotal)})
                </span>
              </Button>

              <Button
                type="button"
                variant="outline"
                disabled={isBusy || rows.length === 0 || discountInvalid}
                onClick={handleSaveDraft}
                className="h-10 w-full rounded-[10px]"
              >
                <Save className="h-4 w-4" />
                <span>Lưu phiếu nháp (chưa cộng tồn)</span>
              </Button>
            </div>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận nhập kho"
        description={`Bạn có chắc chắn muốn xác nhận nhập kho? Nhà cung cấp: ${supplierName.trim() || 'Chưa nhập'} · ${rows.length} mặt hàng · Tổng thanh toán: ${formatVnd(computedTotal)}. Số lượng tồn kho và giá vốn sẽ được cập nhật.`}
        confirmLabel="Xác nhận nhập kho"
        cancelLabel="Quay lại"
        variant="primary"
        loading={isBusy}
        onConfirm={handleConfirmStockIn}
        onCancel={() => setConfirmOpen(false)}
      />
    </DashboardLayout>
  );
}

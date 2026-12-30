import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Loader2, Plus, Save, Search, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useIngredientsQuery } from '@/features/ingredients/hooks/useIngredients';
import { useProductsQuery, useUnitsQuery } from '@/features/products/hooks/useProducts';
import {
  AUTH_ROUTES,
  INVENTORY_ITEM_TYPES,
  PRODUCT_TYPES,
  STOCK_ISSUE_TYPES,
} from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import {
  formatQuantity,
  formatStockIssueTypeLabel,
  getClientConversionFactor,
  getCompatibleUnits,
} from '@/utils/formatters';
import {
  useConfirmStockIssueMutation,
  useCreateStockIssueMutation,
  useUnitConversionsQuery,
} from '../hooks/useInventory';

export function StockIssueFormPage() {
  const navigate = useNavigate();
  const { data: ingredientsData } = useIngredientsQuery({ page: 0, size: 100 });
  const { data: productsData } = useProductsQuery({ page: 0, size: 100 });
  const { data: units = [] } = useUnitsQuery();
  const { data: customConversions = [] } = useUnitConversionsQuery();

  const createMutation = useCreateStockIssueMutation();
  const confirmMutation = useConfirmStockIssueMutation();

  const [issueType, setIssueType] = useState(STOCK_ISSUE_TYPES.MANUAL_OUT);
  const [note, setNote] = useState('');
  const [search, setSearch] = useState('');
  const [rows, setRows] = useState([]);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const catalogItems = useMemo(() => {
    const ingList = (ingredientsData?.page?.items ?? []).map((i) => ({
      key: `INGREDIENT-${i.id}`,
      itemType: INVENTORY_ITEM_TYPES.INGREDIENT,
      ingredientId: i.id,
      productId: null,
      code: i.code,
      name: i.name,
      baseUnitId: i.unitId,
      baseUnitCode: i.unitCode,
      baseUnitName: i.unitName,
      baseUnitType: i.unitType,
      currentQuantity: Number(i.currentQuantity ?? 0),
    }));
    const prodList = (productsData?.page?.items ?? [])
      .filter((p) => p.productType === PRODUCT_TYPES.DIRECT_SALE)
      .map((p) => {
        const u = units.find((unit) => unit.id === p.unitId);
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
          baseUnitType: u?.unitType || 'COUNT',
          currentQuantity: 0,
        };
      });
    return [...ingList, ...prodList];
  }, [ingredientsData, productsData, units]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return catalogItems.slice(0, 8);
    return catalogItems
      .filter((i) => i.name.toLowerCase().includes(q) || i.code.toLowerCase().includes(q))
      .slice(0, 10);
  }, [catalogItems, search]);

  const handleAdd = (item) => {
    setRows((prev) => [
      ...prev,
      {
        rowId: `iss-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ...item,
        unitId: String(item.baseUnitId),
        quantity: '1',
      },
    ]);
    setSearch('');
  };

  const buildPayload = () => {
    if (rows.length === 0) {
      toast.error('Vui lòng thêm ít nhất một mặt hàng cần xuất kho');
      return null;
    }
    const items = [];
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const qty = Number(r.quantity);
      if (Number.isNaN(qty) || qty <= 0) {
        toast.error(`Dòng ${i + 1} (${r.name}): Số lượng xuất phải lớn hơn 0`);
        return null;
      }
      items.push({
        productId: r.productId,
        ingredientId: r.ingredientId,
        unitId: Number(r.unitId),
        quantity: qty,
      });
    }
    return { issueType, note: note.trim() || null, items };
  };

  const isBusy = createMutation.isPending || confirmMutation.isPending;

  const handleSaveDraft = async () => {
    const payload = buildPayload();
    if (!payload) return;
    try {
      await createMutation.mutateAsync(payload);
      toast.success('Đã lưu phiếu xuất kho nháp');
      navigate(AUTH_ROUTES.STOCK_ISSUES, { replace: true });
    } catch (err) {
      toast.error(parseApiError(err, 'Không thể tạo phiếu xuất kho').message);
    }
  };

  const handleConfirm = async () => {
    const payload = buildPayload();
    if (!payload) {
      setConfirmOpen(false);
      return;
    }
    try {
      const created = await createMutation.mutateAsync(payload);
      await confirmMutation.mutateAsync(created.data.id);
      setConfirmOpen(false);
      toast.success('Đã xác nhận xuất kho & trừ tồn kho thành công');
      navigate(AUTH_ROUTES.STOCK_ISSUES, { replace: true });
    } catch (err) {
      setConfirmOpen(false);
      toast.error(parseApiError(err, 'Không thể xác nhận xuất kho').message);
    }
  };

  return (
    <DashboardLayout>
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(AUTH_ROUTES.STOCK_ISSUES)}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại</span>
          </Button>
          <div>
            <h1 className="text-headline-lg-mobile font-bold text-on-surface sm:text-[24px]">
              Tạo phiếu xuất kho
            </h1>
            <p className="text-label-md text-on-surface-variant">
              Xuất nguyên liệu hoặc hàng bán trực tiếp (hao hụt, hết hạn, sử dụng nội bộ).
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm sm:grid-cols-2">
        <div>
          <Label htmlFor="issue-type" className="mb-1.5">
            Lý do xuất kho
          </Label>
          <select
            id="issue-type"
            value={issueType}
            onChange={(e) => setIssueType(e.target.value)}
            className="h-10 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface"
          >
            {Object.values(STOCK_ISSUE_TYPES).map((t) => (
              <option key={t} value={t}>
                {formatStockIssueTypeLabel(t)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label htmlFor="issue-note" className="mb-1.5">
            Ghi chú xuất kho
          </Label>
          <Input
            id="issue-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="VD: Hao hụt khi pha chế ca sáng..."
            className="h-10"
          />
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm nguyên liệu hoặc sản phẩm bán trực tiếp để xuất kho..."
            className="h-10 pl-9"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {filtered.map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => handleAdd(item)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-outline-variant/70 bg-surface-bright px-3 py-1.5 text-label-md hover:border-primary hover:bg-primary-fixed/25"
            >
              <Plus className="h-3.5 w-3.5 text-primary" />
              <span className="font-medium">{item.name}</span>
              <span className="text-[11px] text-outline">
                ({item.baseUnitName})
              </span>
            </button>
          ))}
        </div>

        <div className="overflow-x-auto rounded-xl border border-outline-variant/60">
          <table className="w-full min-w-[640px] text-left">
            <thead>
              <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase text-outline">
                <th className="px-4 py-3">Mặt hàng</th>
                <th className="px-3 py-3">Loại</th>
                <th className="px-3 py-3">Đơn vị xuất</th>
                <th className="px-3 py-3 text-right">Số lượng</th>
                <th className="px-3 py-3 text-right">Quy đổi trừ kho</th>
                <th className="px-3 py-3 text-center">Xóa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant/40 text-body-md">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-outline">
                    Chưa chọn mặt hàng nào để xuất kho.
                  </td>
                </tr>
              ) : (
                rows.map((r) => {
                  const metric = getCompatibleUnits(r.baseUnitCode, r.baseUnitType, units);
                  const customIds = new Set(
                    customConversions
                      .filter((c) =>
                        r.itemType === INVENTORY_ITEM_TYPES.INGREDIENT
                          ? c.ingredientId === r.ingredientId
                          : c.productId === r.productId
                      )
                      .map((c) => c.fromUnitId)
                  );
                  const allowed = [...metric];
                  for (const u of units) {
                    if (customIds.has(u.id) && !allowed.some((m) => m.id === u.id)) allowed.push(u);
                  }
                  const selUnit = units.find((u) => String(u.id) === String(r.unitId));
                  const custom = customConversions.find(
                    (c) =>
                      (r.itemType === INVENTORY_ITEM_TYPES.INGREDIENT
                        ? c.ingredientId === r.ingredientId
                        : c.productId === r.productId) &&
                      String(c.fromUnitId) === String(r.unitId)
                  );
                  const factor = custom
                    ? Number(custom.conversionFactor)
                    : (getClientConversionFactor(selUnit?.code, r.baseUnitCode) ?? 1);
                  const qty = Number(r.quantity);
                  return (
                    <tr key={r.rowId}>
                      <td className="px-4 py-3 font-semibold text-on-surface">{r.name}</td>
                      <td className="px-3 py-3">
                        <Badge variant="outline">
                          {r.itemType === INVENTORY_ITEM_TYPES.INGREDIENT ? 'Nguyên liệu' : 'SP trực tiếp'}
                        </Badge>
                      </td>
                      <td className="px-3 py-3">
                        <select
                          value={r.unitId}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((x) =>
                                x.rowId === r.rowId ? { ...x, unitId: e.target.value } : x
                              )
                            )
                          }
                          className="h-9 rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 text-label-md"
                        >
                          {(allowed.length > 0 ? allowed : units).map((u) => (
                            <option key={u.id} value={u.id}>
                              {u.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-3 py-3 text-right">
                        <Input
                          type="number"
                          step="any"
                          min="0"
                          value={r.quantity}
                          onChange={(e) =>
                            setRows((prev) =>
                              prev.map((x) =>
                                x.rowId === r.rowId ? { ...x, quantity: e.target.value } : x
                              )
                            )
                          }
                          className="ml-auto h-9 w-24 text-right tabular-nums"
                        />
                      </td>
                      <td className="px-3 py-3 text-right text-label-sm tabular-nums text-error">
                        -{!Number.isNaN(qty) && qty > 0 ? formatQuantity(qty * factor) : 0}{' '}
                        {r.baseUnitName}
                      </td>
                      <td className="px-3 py-3 text-center">
                        <button
                          type="button"
                          onClick={() => setRows((prev) => prev.filter((x) => x.rowId !== r.rowId))}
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

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <Button type="button" variant="outline" disabled={isBusy} onClick={handleSaveDraft}>
            <Save className="h-4 w-4" />
            <span>Lưu nháp</span>
          </Button>
          <Button
            type="button"
            disabled={isBusy || rows.length === 0}
            onClick={() => {
              if (buildPayload()) setConfirmOpen(true);
            }}
          >
            {isBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            <span>Xác nhận xuất kho</span>
          </Button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmOpen}
        title="Xác nhận xuất kho"
        description="Bạn có chắc chắn muốn xác nhận xuất kho? Số lượng tồn kho sẽ được trừ ngay và ghi nhận lịch sử STOCK_OUT."
        confirmLabel="Xác nhận xuất kho"
        variant="primary"
        loading={isBusy}
        onConfirm={handleConfirm}
        onCancel={() => setConfirmOpen(false)}
      />
    </DashboardLayout>
  );
}

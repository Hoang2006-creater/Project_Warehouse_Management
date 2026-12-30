import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bean,
  ChefHat,
  Coffee,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useIngredientsQuery } from '@/features/ingredients/hooks/useIngredients';
import { useUnitConversionsQuery } from '@/features/inventory/hooks/useInventory';
import { useUnitsQuery } from '@/features/products/hooks/useProducts';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';
import { AUTH_ROUTES } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import {
  formatQuantity,
  formatUnitCost,
  formatVnd,
  getClientConversionFactor,
  getCompatibleUnits,
} from '@/utils/formatters';
import { useRecipesQuery, useUpsertRecipeMutation } from '../hooks/useRecipes';

export function RecipesPage() {
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounce(searchInput, 250);

  const { data: recipeProducts = [], isLoading, isError, refetch } = useRecipesQuery(debouncedSearch);
  const { data: ingredientsData } = useIngredientsQuery({ page: 0, size: 100 });
  const { data: units = [] } = useUnitsQuery();
  const { data: customConversions = [] } = useUnitConversionsQuery();
  const upsertMutation = useUpsertRecipeMutation();

  const ingredients = useMemo(() => ingredientsData?.page?.items ?? [], [ingredientsData]);
  const [selectedProductId, setSelectedProductId] = useState(null);
  const [rows, setRows] = useState([]);

  const selectedProduct = useMemo(
    () => recipeProducts.find((p) => p.productId === selectedProductId) || recipeProducts[0] || null,
    [recipeProducts, selectedProductId]
  );

  useEffect(() => {
    if (selectedProduct) {
      setSelectedProductId(selectedProduct.productId);
      setRows(
        (selectedProduct.items ?? []).map((item, idx) => ({
          rowId: `r-${item.id || idx}-${item.ingredientId}`,
          ingredientId: String(item.ingredientId),
          unitId: String(item.unitId),
          quantity: String(Number(item.quantity)),
          note: item.note || '',
        }))
      );
    } else {
      setRows([]);
    }
  }, [selectedProduct]);

  const getAllowedUnitsForIngredient = (ing) => {
    if (!ing) return units;
    const metric = getCompatibleUnits(ing.unitCode, ing.unitType, units);
    const customIds = new Set(
      customConversions.filter((c) => c.ingredientId === ing.id).map((c) => c.fromUnitId)
    );
    const merged = [...metric];
    for (const u of units) {
      if (customIds.has(u.id) && !merged.some((m) => m.id === u.id)) {
        merged.push(u);
      }
    }
    return merged.length > 0 ? merged : units;
  };

  const resolveFactor = (ing, selectedUnit) => {
    if (!ing || !selectedUnit) return 1;
    if (String(selectedUnit.id) === String(ing.unitId)) return 1;
    const custom = customConversions.find(
      (c) =>
        c.ingredientId === ing.id &&
        String(c.fromUnitId) === String(selectedUnit.id) &&
        String(c.toUnitId) === String(ing.unitId)
    );
    if (custom) return Number(custom.conversionFactor);
    return getClientConversionFactor(selectedUnit.code, ing.unitCode) ?? 1;
  };

  const handleAddRow = () => {
    const usedIds = new Set(rows.map((r) => Number(r.ingredientId)));
    const nextIng = ingredients.find((i) => !usedIds.has(i.id));
    if (!nextIng) {
      toast.info('Đã chọn tất cả nguyên liệu hiện có hoặc chưa tạo nguyên liệu nào');
      return;
    }
    setRows((prev) => [
      ...prev,
      {
        rowId: `new-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        ingredientId: String(nextIng.id),
        unitId: String(nextIng.unitId),
        quantity: '1',
        note: '',
      },
    ]);
  };

  const handleUpdateRow = (rowId, patch) => {
    setRows((prev) =>
      prev.map((r) => {
        if (r.rowId !== rowId) return r;
        if (patch.ingredientId && patch.ingredientId !== r.ingredientId) {
          const newIng = ingredients.find((i) => String(i.id) === String(patch.ingredientId));
          return {
            ...r,
            ...patch,
            unitId: newIng ? String(newIng.unitId) : r.unitId,
          };
        }
        return { ...r, ...patch };
      })
    );
  };

  const handleRemoveRow = (rowId) => {
    setRows((prev) => prev.filter((r) => r.rowId !== rowId));
  };

  const liveTotalCost = useMemo(() => {
    return rows.reduce((sum, r) => {
      const ing = ingredients.find((i) => String(i.id) === String(r.ingredientId));
      const unitObj = units.find((u) => String(u.id) === String(r.unitId));
      const qty = Number(r.quantity);
      if (!ing || Number.isNaN(qty) || qty <= 0) return sum;
      const factor = resolveFactor(ing, unitObj);
      return sum + qty * factor * Number(ing.averageCost ?? 0);
    }, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rows, ingredients, units, customConversions]);

  const sellingPrice = Number(selectedProduct?.sellingPrice ?? 0);
  const liveGrossProfit = sellingPrice - liveTotalCost;
  const liveMargin = sellingPrice > 0 ? (liveGrossProfit / sellingPrice) * 100 : 0;

  const handleSave = async () => {
    if (!selectedProduct) return;
    const seen = new Set();
    const items = [];
    for (let i = 0; i < rows.length; i += 1) {
      const r = rows[i];
      const ingId = Number(r.ingredientId);
      const qty = Number(r.quantity);
      if (!ingId) {
        toast.error(`Dòng ${i + 1}: Vui lòng chọn nguyên liệu`);
        return;
      }
      if (seen.has(ingId)) {
        toast.error('Mỗi nguyên liệu chỉ được xuất hiện một lần trong công thức');
        return;
      }
      seen.add(ingId);
      if (Number.isNaN(qty) || qty <= 0) {
        toast.error(`Dòng ${i + 1}: Định lượng phải lớn hơn 0`);
        return;
      }
      items.push({
        ingredientId: ingId,
        unitId: Number(r.unitId),
        quantity: qty,
        note: r.note?.trim() || null,
      });
    }

    try {
      await upsertMutation.mutateAsync({
        productId: selectedProduct.productId,
        payload: { items },
      });
      toast.success(`Đã lưu công thức định lượng cho "${selectedProduct.productName}"`);
    } catch (err) {
      toast.error(parseApiError(err, 'Không thể lưu công thức').message);
    }
  };

  return (
    <DashboardLayout>
      {/* Header matching Stitch NH3-19 */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
            Công thức &amp; Định lượng món
          </h1>
          <p className="mt-0.5 text-body-md text-on-surface-variant">
            Thiết lập định lượng nguyên liệu cho từng món pha chế để tự động tính giá vốn và trừ kho
            khi bán hàng.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button type="button" variant="outline" onClick={() => navigate(AUTH_ROUTES.INGREDIENTS)}>
            <Bean className="h-4 w-4" />
            <span>Quản lý nguyên liệu</span>
          </Button>
          <Button type="button" onClick={() => navigate(AUTH_ROUTES.PRODUCTS_CREATE)}>
            <Plus className="h-4 w-4" />
            <span>Thêm món pha chế</span>
          </Button>
        </div>
      </section>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-96 animate-pulse rounded-2xl bg-surface-container-low lg:col-span-4" />
          <div className="h-96 animate-pulse rounded-2xl bg-surface-container-low lg:col-span-8" />
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-error/30 bg-error-container/30 p-10 text-center">
          <AlertCircle className="h-9 w-9 text-error" />
          <p className="text-title-lg text-on-surface">Không thể tải danh sách công thức món</p>
          <Button type="button" variant="outline" onClick={() => refetch()}>
            <RefreshCw className="h-4 w-4" />
            <span>Thử lại</span>
          </Button>
        </div>
      ) : recipeProducts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-outline-variant bg-surface-container-lowest p-12 text-center">
          <ChefHat className="h-11 w-11 text-primary" />
          <h2 className="text-headline-sm text-on-surface">Chưa có món pha chế (MADE_TO_ORDER)</h2>
          <p className="max-w-md text-body-md text-on-surface-variant">
            Hãy tạo sản phẩm với loại &quot;Pha chế / Chế biến&quot; để thiết lập định lượng nguyên
            liệu và tự động trừ kho khi bán.
          </p>
          <Button type="button" onClick={() => navigate(AUTH_ROUTES.PRODUCTS_CREATE)}>
            <Plus className="h-4 w-4" />
            <span>Tạo sản phẩm pha chế</span>
          </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Panel (4/12): Made-to-order products list */}
          <aside className="space-y-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm lg:col-span-4">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                aria-label="Tìm món pha chế"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm tên món hoặc SKU..."
                className="h-10 pl-9"
              />
            </div>

            <ul className="max-h-[540px] space-y-2 overflow-y-auto pr-0.5">
              {recipeProducts.map((prod) => {
                const active = selectedProduct?.productId === prod.productId;
                return (
                  <li key={prod.productId}>
                    <button
                      type="button"
                      onClick={() => setSelectedProductId(prod.productId)}
                      className={cn(
                        'flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all',
                        active
                          ? 'border-primary bg-primary-fixed/30 shadow-sm'
                          : 'border-outline-variant/50 bg-surface-bright hover:border-primary/40'
                      )}
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-on-surface">{prod.productName}</p>
                        <p className="mt-0.5 text-label-sm tabular-nums text-outline">
                          Giá bán: {formatVnd(prod.sellingPrice)} · Giá vốn:{' '}
                          {formatVnd(prod.estimatedUnitCost)}
                        </p>
                      </div>
                      <Badge variant={prod.ingredientCount > 0 ? 'primary' : 'outline'}>
                        {prod.ingredientCount > 0 ? `${prod.ingredientCount} NL` : 'Chưa thiết lập'}
                      </Badge>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Right Panel (8/12): Recipe Editor + Live COGS & Margin */}
          {selectedProduct && (
            <section className="space-y-5 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm lg:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-outline-variant/50 pb-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary-fixed/50 text-primary">
                    <Coffee className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-headline-sm text-on-surface">
                      {selectedProduct.productName}
                    </h2>
                    <p className="text-label-md text-outline">
                      SKU: {selectedProduct.productSku} · Đơn vị bán: {selectedProduct.unitName}
                    </p>
                  </div>
                </div>
                <Button type="button" onClick={handleSave} disabled={upsertMutation.isPending}>
                  {upsertMutation.isPending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>Lưu công thức</span>
                </Button>
              </div>

              {/* Live Cost & Margin KPI Strip */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-outline-variant/50 bg-surface-bright p-3.5">
                  <p className="text-label-sm text-outline">Giá bán hiện tại</p>
                  <p className="mt-1 text-title-lg font-bold tabular-nums text-on-surface">
                    {formatVnd(sellingPrice)}
                  </p>
                </div>
                <div className="rounded-xl border border-outline-variant/50 bg-surface-bright p-3.5">
                  <p className="text-label-sm text-outline">Giá vốn định lượng (COGS)</p>
                  <p className="mt-1 text-title-lg font-bold tabular-nums text-tertiary">
                    {formatVnd(liveTotalCost)}
                  </p>
                </div>
                <div className="rounded-xl border border-primary/30 bg-primary-fixed/20 p-3.5">
                  <p className="text-label-sm text-on-primary-fixed-variant">
                    Lãi gộp ước tính ({liveMargin.toFixed(1)}%)
                  </p>
                  <p className="mt-1 text-title-lg font-bold tabular-nums text-primary">
                    {formatVnd(liveGrossProfit)}
                  </p>
                </div>
              </div>

              {/* Recipe Ingredients Table */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-title-md font-semibold text-on-surface">
                    Định lượng nguyên liệu cho 1 {selectedProduct.unitName}
                  </h3>
                  <Button type="button" variant="outline" size="sm" onClick={handleAddRow}>
                    <Plus className="h-4 w-4" />
                    <span>Thêm nguyên liệu</span>
                  </Button>
                </div>

                <div className="overflow-x-auto rounded-xl border border-outline-variant/60">
                  <table className="w-full min-w-[640px] text-left">
                    <thead>
                      <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase text-outline">
                        <th className="px-3.5 py-2.5">Nguyên liệu</th>
                        <th className="px-3 py-2.5">Đơn vị</th>
                        <th className="px-3 py-2.5 text-right">Định lượng</th>
                        <th className="px-3 py-2.5 text-right">Quy đổi &amp; Giá vốn</th>
                        <th className="px-3 py-2.5 text-center">Xóa</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant/40 text-body-md">
                      {rows.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="px-4 py-8 text-center text-outline">
                            Chưa có nguyên liệu nào trong công thức. Nhấn &quot;Thêm nguyên
                            liệu&quot; để khai báo định lượng.
                          </td>
                        </tr>
                      ) : (
                        rows.map((row) => {
                          const ing = ingredients.find(
                            (i) => String(i.id) === String(row.ingredientId)
                          );
                          const allowedUnits = getAllowedUnitsForIngredient(ing);
                          const unitObj = units.find((u) => String(u.id) === String(row.unitId));
                          const factor = resolveFactor(ing, unitObj);
                          const qty = Number(row.quantity);
                          const baseQty = !Number.isNaN(qty) && qty > 0 ? qty * factor : 0;
                          const cost = baseQty * Number(ing?.averageCost ?? 0);

                          return (
                            <tr key={row.rowId}>
                              <td className="px-3.5 py-2.5">
                                <select
                                  aria-label="Chọn nguyên liệu công thức"
                                  value={row.ingredientId}
                                  onChange={(e) =>
                                    handleUpdateRow(row.rowId, { ingredientId: e.target.value })
                                  }
                                  className="h-9 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 text-label-md text-on-surface"
                                >
                                  {ingredients.map((i) => (
                                    <option key={i.id} value={i.id}>
                                      {i.name} ({i.code})
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td className="px-3 py-2.5">
                                <select
                                  aria-label="Đơn vị định lượng"
                                  value={row.unitId}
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
                              <td className="px-3 py-2.5 text-right">
                                <Input
                                  aria-label="Số lượng định lượng"
                                  type="number"
                                  step="any"
                                  min="0"
                                  value={row.quantity}
                                  onChange={(e) =>
                                    handleUpdateRow(row.rowId, { quantity: e.target.value })
                                  }
                                  className="ml-auto h-9 w-24 text-right tabular-nums"
                                />
                              </td>
                              <td className="px-3 py-2.5 text-right text-label-sm tabular-nums">
                                <p className="font-semibold text-on-surface">{formatVnd(cost)}</p>
                                <p className="text-outline">
                                  {formatQuantity(baseQty)} {ing?.unitName || ''} ×{' '}
                                  {formatUnitCost(ing?.averageCost ?? 0)}
                                </p>
                              </td>
                              <td className="px-3 py-2.5 text-center">
                                <button
                                  type="button"
                                  aria-label="Xóa dòng công thức"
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
              </div>
            </section>
          )}
        </div>
      )}
    </DashboardLayout>
  );
}

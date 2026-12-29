import { useState } from 'react';
import { Bean, History, Pencil, Plus, Trash2, Truck, X } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  useDeleteUnitConversionMutation,
  useUnitConversionsQuery,
  useUpsertUnitConversionMutation,
} from '@/features/inventory/hooks/useInventory';
import { useUnitsQuery } from '@/features/products/hooks/useProducts';
import { STOCK_LEVEL_STATUS } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import {
  formatQuantity,
  formatStockLevelLabel,
  formatUnitCost,
  formatVietnamDateTime,
  formatVnd,
} from '@/utils/formatters';

export function IngredientDetailModal({
  ingredient,
  onClose,
  onEdit,
  onStockIn,
  onViewHistory,
}) {
  const { data: units = [] } = useUnitsQuery();
  const { data: allConversions = [] } = useUnitConversionsQuery();
  const upsertConversion = useUpsertUnitConversionMutation();
  const deleteConversion = useDeleteUnitConversionMutation();

  const [fromUnitId, setFromUnitId] = useState('');
  const [factorInput, setFactorInput] = useState('');

  if (!ingredient) return null;

  const itemConversions = allConversions.filter((c) => c.ingredientId === ingredient.id);
  const selectableUnits = units.filter((u) => u.id !== ingredient.unitId);

  const handleAddConversion = async (e) => {
    e.preventDefault();
    const factor = Number(factorInput);
    if (!fromUnitId || Number.isNaN(factor) || factor <= 0) {
      toast.error('Vui lòng chọn đơn vị nhập và hệ số quy đổi lớn hơn 0');
      return;
    }
    try {
      await upsertConversion.mutateAsync({
        ingredientId: ingredient.id,
        fromUnitId: Number(fromUnitId),
        conversionFactor: factor,
      });
      toast.success('Đã lưu quy đổi đơn vị nhập kho');
      setFromUnitId('');
      setFactorInput('');
    } catch (err) {
      toast.error(parseApiError(err, 'Không thể lưu quy đổi đơn vị').message);
    }
  };

  const handleDeleteConversion = async (convId) => {
    try {
      await deleteConversion.mutateAsync(convId);
      toast.success('Đã xóa quy đổi đơn vị');
    } catch (err) {
      toast.error(parseApiError(err, 'Không thể xóa quy đổi đơn vị').message);
    }
  };

  const stockBadgeClass =
    ingredient.stockStatus === STOCK_LEVEL_STATUS.IN_STOCK
      ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
      : ingredient.stockStatus === STOCK_LEVEL_STATUS.LOW_STOCK
        ? 'bg-amber-100 text-amber-800 border-amber-200'
        : 'bg-red-100 text-red-800 border-red-200';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ingredient-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-on-surface/45 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-xl bg-primary-fixed/40 text-primary">
              {ingredient.imageUrl ? (
                <img
                  src={ingredient.imageUrl}
                  alt={ingredient.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Bean className="h-6 w-6" />
              )}
            </div>
            <div>
              <h3 id="ingredient-detail-title" className="text-headline-sm text-on-surface">
                {ingredient.name}
              </h3>
              <p className="text-label-md tabular-nums text-outline">
                Mã: {ingredient.code} · Đơn vị gốc: {ingredient.unitName}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-outline hover:bg-surface-container-low"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 text-body-md">
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Số lượng tồn hiện tại</dt>
            <dd className="mt-0.5 text-headline-sm font-bold tabular-nums text-on-surface">
              {formatQuantity(ingredient.currentQuantity)} {ingredient.unitSymbol || ingredient.unitName}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Tình trạng kho</dt>
            <dd className="mt-1">
              <span
                className={`inline-flex rounded-full border px-2.5 py-0.5 text-label-sm font-semibold ${stockBadgeClass}`}
              >
                {formatStockLevelLabel(ingredient.stockStatus)}
              </span>
            </dd>
          </div>
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Giá vốn bình quân</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-primary">
              {formatUnitCost(ingredient.averageCost)} / {ingredient.unitSymbol || ingredient.unitName}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Tổng giá trị tồn</dt>
            <dd className="mt-0.5 font-semibold tabular-nums text-on-surface">
              {formatVnd(ingredient.totalValue)}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Ngưỡng tồn tối thiểu</dt>
            <dd className="mt-0.5 tabular-nums text-on-surface">
              {formatQuantity(ingredient.minimumStock)} {ingredient.unitSymbol || ingredient.unitName}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Cập nhật gần nhất</dt>
            <dd className="mt-0.5 text-label-md tabular-nums text-on-surface">
              {formatVietnamDateTime(ingredient.updatedAt)}
            </dd>
          </div>
        </dl>

        {ingredient.description && (
          <div className="mt-4 rounded-xl border border-outline-variant/50 p-3.5">
            <p className="text-label-sm font-semibold text-outline">Mô tả</p>
            <p className="mt-1 text-body-md text-on-surface-variant">{ingredient.description}</p>
          </div>
        )}

        {/* Per-item Custom Unit Conversions (e.g., 1 Hộp = 1000 ml) */}
        <div className="mt-4 space-y-2.5 rounded-xl border border-outline-variant/50 bg-surface-bright p-3.5">
          <p className="text-label-sm font-semibold text-on-surface">
            Quy đổi đơn vị nhập kho riêng (VD: 1 Hộp = 1000 {ingredient.unitName})
          </p>
          {itemConversions.length > 0 && (
            <ul className="space-y-1.5">
              {itemConversions.map((conv) => (
                <li
                  key={conv.id}
                  className="flex items-center justify-between rounded-lg bg-surface-container-lowest px-3 py-1.5 text-label-md"
                >
                  <span className="tabular-nums text-on-surface">
                    1 <strong>{conv.fromUnitName}</strong> ={' '}
                    <strong>{formatQuantity(conv.conversionFactor)}</strong> {conv.toUnitName}
                  </span>
                  <button
                    type="button"
                    aria-label={`Xóa quy đổi ${conv.fromUnitName}`}
                    onClick={() => handleDeleteConversion(conv.id)}
                    className="rounded p-1 text-error hover:bg-error-container/50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <form onSubmit={handleAddConversion} className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Đơn vị nhập quy đổi"
              value={fromUnitId}
              onChange={(e) => setFromUnitId(e.target.value)}
              className="h-9 flex-1 rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 text-label-md text-on-surface"
            >
              <option value="">Chọn đơn vị nhập...</option>
              {selectableUnits.map((u) => (
                <option key={u.id} value={u.id}>
                  1 {u.name} =
                </option>
              ))}
            </select>
            <Input
              aria-label="Hệ số quy đổi"
              type="number"
              step="any"
              min="0"
              placeholder={`SL (${ingredient.unitSymbol || ingredient.unitName})`}
              value={factorInput}
              onChange={(e) => setFactorInput(e.target.value)}
              className="h-9 w-28 tabular-nums"
            />
            <Button type="submit" size="sm" disabled={upsertConversion.isPending}>
              <Plus className="h-3.5 w-3.5" />
              <span>Lưu</span>
            </Button>
          </form>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-end gap-2">
          {ingredient.inventoryId && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onViewHistory(ingredient.inventoryId)}
            >
              <History className="h-4 w-4" />
              <span>Lịch sử kho</span>
            </Button>
          )}
          <Button type="button" variant="outline" size="sm" onClick={() => onStockIn(ingredient)}>
            <Truck className="h-4 w-4" />
            <span>Nhập thêm</span>
          </Button>
          <Button type="button" size="sm" onClick={() => onEdit(ingredient)}>
            <Pencil className="h-4 w-4" />
            <span>Chỉnh sửa</span>
          </Button>
          <Badge variant="outline" className="hidden" />
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  Bean,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Eye,
  PackageX,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useUnitsQuery } from '@/features/products/hooks/useProducts';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';
import { AUTH_ROUTES, CATALOG_STATUS, STOCK_LEVEL_STATUS } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import {
  formatQuantity,
  formatStockLevelLabel,
  formatUnitCost,
  formatVnd,
} from '@/utils/formatters';
import { IngredientDetailModal } from '../components/IngredientDetailModal';
import { IngredientFormModal } from '../components/IngredientFormModal';
import {
  useCreateIngredientMutation,
  useDeleteIngredientMutation,
  useIngredientDetailQuery,
  useIngredientsQuery,
  useUpdateIngredientMutation,
  useUpdateIngredientStatusMutation,
} from '../hooks/useIngredients';

function StockBadge({ status }) {
  const cls =
    status === STOCK_LEVEL_STATUS.IN_STOCK
      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
      : status === STOCK_LEVEL_STATUS.LOW_STOCK
        ? 'bg-amber-50 text-amber-800 border-amber-200'
        : 'bg-red-50 text-red-700 border-red-200';
  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-label-sm font-medium ${cls}`}>
      {formatStockLevelLabel(status)}
    </span>
  );
}

export function IngredientsPage() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [unitFilter, setUnitFilter] = useState('');
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [page, setPage] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [detailTarget, setDetailTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const debouncedSearch = useDebounce(searchInput, 300);
  const [sortBy, sortDir] = sortOption.split(':');

  const { data, isLoading, isFetching, isError, refetch } = useIngredientsQuery({
    q: debouncedSearch.trim() || undefined,
    status: statusFilter || undefined,
    unitId: unitFilter || undefined,
    page,
    size: 10,
    sortBy,
    sortDir,
  });

  const { data: units = [] } = useUnitsQuery();
  const { data: editingDetail } = useIngredientDetailQuery(editingId);

  const createMutation = useCreateIngredientMutation();
  const updateMutation = useUpdateIngredientMutation();
  const statusMutation = useUpdateIngredientStatusMutation();
  const deleteMutation = useDeleteIngredientMutation();

  const items = data?.page?.items ?? [];
  const totalPages = data?.page?.totalPages ?? 0;

  const handleOpenCreate = () => {
    setEditingId(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (item) => {
    setDetailTarget(null);
    setEditingId(item.id);
    setFormOpen(true);
  };

  const handleFormSubmit = async (payload) => {
    try {
      if (editingId) {
        await updateMutation.mutateAsync({ id: editingId, payload });
        toast.success('Đã cập nhật nguyên liệu thành công');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Đã thêm nguyên liệu mới thành công');
      }
      setFormOpen(false);
      setEditingId(null);
    } catch (error) {
      toast.error(parseApiError(error, 'Không thể lưu nguyên liệu').message);
    }
  };

  const handleToggleStatus = async (item) => {
    const nextStatus =
      item.status === CATALOG_STATUS.ACTIVE ? CATALOG_STATUS.INACTIVE : CATALOG_STATUS.ACTIVE;
    try {
      await statusMutation.mutateAsync({ id: item.id, status: nextStatus });
      toast.success(
        nextStatus === CATALOG_STATUS.ACTIVE
          ? `Đã kích hoạt lại "${item.name}"`
          : `Đã ngừng sử dụng "${item.name}"`
      );
    } catch (error) {
      toast.error(parseApiError(error, 'Không thể thay đổi trạng thái nguyên liệu').message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success(`Đã xóa nguyên liệu "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(parseApiError(error, 'Không thể xóa nguyên liệu').message);
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      {/* Header matching Stitch NH3-18 */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
            Quản lý nguyên liệu
          </h1>
          <p className="mt-0.5 text-body-md text-on-surface-variant">
            Danh mục nguyên liệu pha chế/chế biến, ngưỡng tồn kho tối thiểu và giá vốn bình quân.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            type="button"
            variant="outline"
            onClick={() => navigate(AUTH_ROUTES.STOCK_RECEIPTS_CREATE)}
            className="h-11 rounded-xl"
          >
            <Truck className="h-4 w-4 text-primary" />
            <span>Nhập kho</span>
          </Button>
          <Button type="button" onClick={handleOpenCreate} className="h-11 rounded-xl px-5">
            <Plus className="h-4 w-4" />
            <span>Thêm nguyên liệu</span>
          </Button>
        </div>
      </section>

      {/* 4 KPI Summary Cards */}
      <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Tổng nguyên liệu</span>
            <Bean className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-2 text-display-lg-mobile font-bold tabular-nums text-on-surface">
            {data?.totalIngredients ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Đang sử dụng</span>
            <CheckCircle2 className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-2 text-display-lg-mobile font-bold tabular-nums text-primary">
            {data?.activeIngredients ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Sắp hết hàng</span>
            <AlertTriangle className="h-5 w-5 text-amber-600" />
          </div>
          <p className="mt-2 text-display-lg-mobile font-bold tabular-nums text-amber-700">
            {data?.lowStockIngredients ?? 0}
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Hết hàng</span>
            <PackageX className="h-5 w-5 text-error" />
          </div>
          <p className="mt-2 text-display-lg-mobile font-bold tabular-nums text-error">
            {data?.outOfStockIngredients ?? 0}
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="grid grid-cols-1 gap-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm md:grid-cols-12">
        <div className="relative md:col-span-5">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
          <Input
            aria-label="Tìm nguyên liệu theo tên hoặc mã"
            value={searchInput}
            onChange={(e) => {
              setSearchInput(e.target.value);
              setPage(0);
            }}
            placeholder="Tìm theo tên hoặc mã nguyên liệu (VD: NL000001)..."
            className="h-10 pl-9"
          />
        </div>

        <select
          aria-label="Lọc trạng thái nguyên liệu"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(0);
          }}
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none md:col-span-2"
        >
          <option value="">Tất cả trạng thái</option>
          <option value={CATALOG_STATUS.ACTIVE}>Đang sử dụng</option>
          <option value={CATALOG_STATUS.INACTIVE}>Ngừng sử dụng</option>
        </select>

        <select
          aria-label="Lọc theo đơn vị"
          value={unitFilter}
          onChange={(e) => {
            setUnitFilter(e.target.value);
            setPage(0);
          }}
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none md:col-span-3"
        >
          <option value="">Tất cả đơn vị</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.name} {u.symbol ? `(${u.symbol})` : ''}
            </option>
          ))}
        </select>

        <select
          aria-label="Sắp xếp nguyên liệu"
          value={sortOption}
          onChange={(e) => {
            setSortOption(e.target.value);
            setPage(0);
          }}
          className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none md:col-span-2"
        >
          <option value="createdAt:desc">Mới nhất</option>
          <option value="name:asc">Tên A → Z</option>
          <option value="code:asc">Mã tăng dần</option>
        </select>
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
            <p className="text-title-lg text-on-surface">Không thể tải danh sách nguyên liệu</p>
            <Button type="button" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              <span>Thử lại</span>
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-fixed/40 text-primary">
              <Bean className="h-7 w-7" />
            </div>
            <h2 className="text-headline-sm text-on-surface">Chưa có nguyên liệu nào</h2>
            <p className="max-w-md text-body-md text-on-surface-variant">
              Thêm nguyên liệu đầu tiên (như Cà phê hạt, Sữa đặc, Sữa tươi...) để bắt đầu nhập kho
              và tính giá vốn bình quân.
            </p>
            <Button type="button" onClick={handleOpenCreate}>
              <Plus className="h-4 w-4" />
              <span>Thêm nguyên liệu đầu tiên</span>
            </Button>
          </div>
        ) : (
          <>
            <div className={cn('overflow-x-auto transition-opacity', isFetching && 'opacity-70')}>
              <table className="w-full min-w-[920px] text-left">
                <thead>
                  <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase tracking-wider text-outline">
                    <th className="px-4 py-3.5">Mã &amp; Tên nguyên liệu</th>
                    <th className="px-3 py-3.5">Đơn vị</th>
                    <th className="px-3 py-3.5 text-right">Số lượng tồn</th>
                    <th className="px-3 py-3.5 text-right">Giá vốn BQ</th>
                    <th className="px-3 py-3.5 text-right">Giá trị tồn</th>
                    <th className="px-3 py-3.5 text-right">Tối thiểu</th>
                    <th className="px-3 py-3.5">Tình trạng</th>
                    <th className="px-4 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40 text-body-md">
                  {items.map((item) => {
                    const isActive = item.status === CATALOG_STATUS.ACTIVE;
                    return (
                      <tr
                        key={item.id}
                        className="transition-colors hover:bg-surface-container-low/40"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container-low text-primary">
                              {item.imageUrl ? (
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Bean className="h-5 w-5" />
                              )}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-on-surface">{item.name}</p>
                              <p className="text-label-sm tabular-nums text-outline">
                                {item.code}
                                {!isActive && ' · Ngừng sử dụng'}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-on-surface-variant">{item.unitName}</td>
                        <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                          {formatQuantity(item.currentQuantity)}
                        </td>
                        <td className="px-3 py-3.5 text-right tabular-nums text-on-surface-variant">
                          {formatUnitCost(item.averageCost)}
                        </td>
                        <td className="px-3 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                          {formatVnd(item.totalValue)}
                        </td>
                        <td className="px-3 py-3.5 text-right tabular-nums text-outline">
                          {formatQuantity(item.minimumStock)}
                        </td>
                        <td className="px-3 py-3.5">
                          <StockBadge status={item.stockStatus} />
                        </td>
                        <td className="px-4 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              title="Xem chi tiết"
                              aria-label={`Xem chi tiết ${item.name}`}
                              onClick={() => setDetailTarget(item)}
                              className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-low"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Chỉnh sửa"
                              aria-label={`Chỉnh sửa ${item.name}`}
                              onClick={() => handleOpenEdit(item)}
                              className="rounded-lg p-1.5 text-tertiary hover:bg-tertiary-fixed/50"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title={isActive ? 'Ngừng sử dụng' : 'Kích hoạt lại'}
                              aria-label={
                                isActive ? `Ngừng sử dụng ${item.name}` : `Kích hoạt ${item.name}`
                              }
                              onClick={() => handleToggleStatus(item)}
                              className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-low"
                            >
                              {isActive ? (
                                <PauseCircle className="h-4 w-4" />
                              ) : (
                                <PlayCircle className="h-4 w-4 text-primary" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Xóa nguyên liệu"
                              aria-label={`Xóa ${item.name}`}
                              onClick={() => {
                                if (Number(item.currentQuantity) > 0) {
                                  toast.error(
                                    `Không thể xóa "${item.name}" vì đang còn tồn kho (${formatQuantity(item.currentQuantity)} ${item.unitName}).`
                                  );
                                } else {
                                  setDeleteTarget(item);
                                }
                              }}
                              className="rounded-lg p-1.5 text-error hover:bg-error-container/50"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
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
                    disabled={!data?.page?.hasPrevious}
                    onClick={() => setPage((p) => Math.max(0, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" />
                    <span>Trước</span>
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={!data?.page?.hasNext}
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

      <IngredientFormModal
        open={formOpen}
        ingredient={editingId ? editingDetail : null}
        loading={createMutation.isPending || updateMutation.isPending}
        onClose={() => {
          setFormOpen(false);
          setEditingId(null);
        }}
        onSubmit={handleFormSubmit}
      />

      <IngredientDetailModal
        ingredient={detailTarget}
        onClose={() => setDetailTarget(null)}
        onEdit={handleOpenEdit}
        onStockIn={(ing) => {
          setDetailTarget(null);
          navigate(AUTH_ROUTES.STOCK_RECEIPTS_CREATE, {
            state: { preselect: { itemType: 'INGREDIENT', id: ing.id } },
          });
        }}
        onViewHistory={(invId) => {
          setDetailTarget(null);
          navigate(`${AUTH_ROUTES.INVENTORY_HISTORY}?inventoryId=${invId}`);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa nguyên liệu"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa nguyên liệu "${deleteTarget.name}" (${deleteTarget.code}) không?`
            : ''
        }
        confirmLabel="Xóa nguyên liệu"
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}

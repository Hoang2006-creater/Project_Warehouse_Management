import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  DollarSign,
  Eye,
  Package,
  PackagePlus,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useDebounce } from '@/hooks/useDebounce';
import { cn } from '@/lib/utils';
import { AUTH_ROUTES, CATALOG_STATUS } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import {
  formatCatalogStatusLabel,
  formatProductTypeLabel,
  formatVnd,
  parsePriceDigits,
} from '@/utils/formatters';
import { ProductDetailModal } from '../components/ProductDetailModal';
import { QuickPriceModal } from '../components/QuickPriceModal';
import { useCategoriesQuery } from '../hooks/useCategories';
import {
  useDeleteProductMutation,
  useProductsQuery,
  useUpdateProductPriceMutation,
  useUpdateProductStatusMutation,
} from '../hooks/useProducts';

function ProductThumbnail({ src, alt }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container-low">
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      ) : (
        <Package className="h-5 w-5 text-outline" />
      )}
    </div>
  );
}

export function ProductsListPage() {
  const navigate = useNavigate();

  const [searchInput, setSearchInput] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [minPriceText, setMinPriceText] = useState('');
  const [maxPriceText, setMaxPriceText] = useState('');
  const [sortOption, setSortOption] = useState('createdAt:desc');
  const [page, setPage] = useState(0);

  const [detailProduct, setDetailProduct] = useState(null);
  const [quickPriceProduct, setQuickPriceProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const debouncedSearch = useDebounce(searchInput, 300);
  const debouncedMinPrice = useDebounce(minPriceText, 300);
  const debouncedMaxPrice = useDebounce(maxPriceText, 300);

  const [sortBy, sortDir] = sortOption.split(':');
  const parsedMin = parsePriceDigits(debouncedMinPrice);
  const parsedMax = parsePriceDigits(debouncedMaxPrice);

  const queryParams = {
    q: debouncedSearch.trim() || undefined,
    categoryId: categoryId || undefined,
    status: statusFilter || undefined,
    minPrice: !Number.isNaN(parsedMin) ? parsedMin : undefined,
    maxPrice: !Number.isNaN(parsedMax) ? parsedMax : undefined,
    page,
    size: 10,
    sortBy,
    sortDir,
  };

  const { data, isLoading, isFetching, isError, refetch } = useProductsQuery(queryParams);
  const { data: categories = [] } = useCategoriesQuery();

  const updatePriceMutation = useUpdateProductPriceMutation();
  const updateStatusMutation = useUpdateProductStatusMutation();
  const deleteProductMutation = useDeleteProductMutation();

  const items = data?.page?.items ?? [];
  const totalPages = data?.page?.totalPages ?? 0;
  const totalProducts = data?.totalProducts ?? 0;
  const activeProducts = data?.activeProducts ?? 0;
  const inactiveProducts = data?.inactiveProducts ?? 0;

  const hasActiveFilters = Boolean(
    debouncedSearch.trim() || categoryId || statusFilter || debouncedMinPrice || debouncedMaxPrice
  );

  const handleResetFilters = () => {
    setSearchInput('');
    setCategoryId('');
    setStatusFilter('');
    setMinPriceText('');
    setMaxPriceText('');
    setSortOption('createdAt:desc');
    setPage(0);
  };

  const handleSaveQuickPrice = async (id, sellingPrice) => {
    try {
      await updatePriceMutation.mutateAsync({ id, sellingPrice });
      toast.success('Đã cập nhật giá bán sản phẩm');
      setQuickPriceProduct(null);
    } catch (error) {
      toast.error(parseApiError(error, 'Không thể cập nhật giá bán').message);
    }
  };

  const handleToggleStatus = async (product) => {
    const nextStatus =
      product.status === CATALOG_STATUS.ACTIVE ? CATALOG_STATUS.INACTIVE : CATALOG_STATUS.ACTIVE;
    try {
      await updateStatusMutation.mutateAsync({ id: product.id, status: nextStatus });
      toast.success(
        nextStatus === CATALOG_STATUS.ACTIVE
          ? `Đã kích hoạt lại "${product.name}"`
          : `Đã ngừng kinh doanh "${product.name}"`
      );
    } catch (error) {
      toast.error(parseApiError(error, 'Không thể thay đổi trạng thái sản phẩm').message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteProductMutation.mutateAsync(deleteTarget.id);
      toast.success(`Đã xóa sản phẩm "${deleteTarget.name}"`);
      setDeleteTarget(null);
    } catch (error) {
      toast.error(parseApiError(error, 'Không thể xóa sản phẩm').message);
    }
  };

  return (
    <DashboardLayout>
      {/* Page Header matching Stitch NH3-15 */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
            Quản lý sản phẩm
          </h1>
          <p className="mt-0.5 text-body-md text-on-surface-variant">
            Thiết lập danh mục sản phẩm, đơn vị tính và bảng giá bán tại quầy.
          </p>
        </div>

        <Button
          type="button"
          onClick={() => navigate(AUTH_ROUTES.PRODUCTS_CREATE)}
          className="h-11 rounded-xl px-5"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm sản phẩm</span>
        </Button>
      </section>

      {/* Summary KPI Cards (Real Database Counts) */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Tổng số sản phẩm</span>
            <Package className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-2 text-display-lg-mobile font-bold tabular-nums text-on-surface">
            {totalProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Đang kinh doanh</span>
            <CheckCircle2 className="h-5 w-5 text-primary" />
          </div>
          <p className="mt-2 text-display-lg-mobile font-bold tabular-nums text-primary">
            {activeProducts}
          </p>
        </div>

        <div className="rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-label-md text-on-surface-variant">Ngừng kinh doanh</span>
            <PauseCircle className="h-5 w-5 text-outline" />
          </div>
          <p className="mt-2 text-display-lg-mobile font-bold tabular-nums text-on-surface-variant">
            {inactiveProducts}
          </p>
        </div>
      </section>

      {/* Filter & Search Bar */}
      <section className="space-y-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm sm:p-5">
        {/* Status Pill Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {[
            { value: '', label: `Tất cả (${totalProducts})` },
            { value: CATALOG_STATUS.ACTIVE, label: `Đang kinh doanh (${activeProducts})` },
            { value: CATALOG_STATUS.INACTIVE, label: `Ngừng kinh doanh (${inactiveProducts})` },
          ].map((tab) => (
            <button
              key={tab.value || 'ALL'}
              type="button"
              onClick={() => {
                setStatusFilter(tab.value);
                setPage(0);
              }}
              className={cn(
                'rounded-full px-3.5 py-1.5 text-label-md font-medium transition-colors',
                statusFilter === tab.value
                  ? 'bg-primary text-on-primary shadow-sm'
                  : 'bg-surface-container-low text-on-surface-variant hover:bg-surface-container'
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-12">
          <div className="relative lg:col-span-4">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
            <Input
              aria-label="Tìm kiếm sản phẩm theo tên hoặc SKU"
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setPage(0);
              }}
              placeholder="Tìm theo tên sản phẩm hoặc mã SKU..."
              className="h-10 pl-9"
            />
          </div>

          <select
            aria-label="Lọc theo danh mục"
            value={categoryId}
            onChange={(e) => {
              setCategoryId(e.target.value);
              setPage(0);
            }}
            className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 lg:col-span-2"
          >
            <option value="">Tất cả danh mục</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <Input
            aria-label="Giá tối thiểu"
            type="text"
            inputMode="numeric"
            value={minPriceText}
            onChange={(e) => {
              setMinPriceText(e.target.value.replace(/[^\d]/g, ''));
              setPage(0);
            }}
            placeholder="Giá từ (₫)"
            className="h-10 tabular-nums lg:col-span-2"
          />

          <Input
            aria-label="Giá tối đa"
            type="text"
            inputMode="numeric"
            value={maxPriceText}
            onChange={(e) => {
              setMaxPriceText(e.target.value.replace(/[^\d]/g, ''));
              setPage(0);
            }}
            placeholder="Giá đến (₫)"
            className="h-10 tabular-nums lg:col-span-2"
          />

          <select
            aria-label="Sắp xếp sản phẩm"
            value={sortOption}
            onChange={(e) => {
              setSortOption(e.target.value);
              setPage(0);
            }}
            className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 lg:col-span-2"
          >
            <option value="createdAt:desc">Mới nhất</option>
            <option value="name:asc">Tên A → Z</option>
            <option value="sellingPrice:asc">Giá tăng dần</option>
            <option value="sellingPrice:desc">Giá giảm dần</option>
          </select>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-end">
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-label-sm font-medium text-primary hover:underline"
            >
              Xóa bộ lọc đang chọn
            </button>
          </div>
        )}
      </section>

      {/* Product Table / Cards Section */}
      <section className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm">
        {isLoading ? (
          <div className="space-y-3 p-6">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-14 animate-pulse rounded-xl bg-surface-container-low" />
            ))}
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 p-10 text-center">
            <AlertCircle className="h-9 w-9 text-error" />
            <p className="text-title-lg text-on-surface">Không thể tải danh sách sản phẩm</p>
            <Button type="button" variant="outline" onClick={() => refetch()}>
              <RefreshCw className="h-4 w-4" />
              <span>Thử lại</span>
            </Button>
          </div>
        ) : items.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-fixed/40 text-primary">
              <PackagePlus className="h-7 w-7" />
            </div>
            <h2 className="text-headline-sm text-on-surface">
              {hasActiveFilters ? 'Không tìm thấy sản phẩm phù hợp' : 'Chưa có sản phẩm nào'}
            </h2>
            <p className="max-w-md text-body-md text-on-surface-variant">
              {hasActiveFilters
                ? 'Hãy thử thay đổi từ khóa tìm kiếm hoặc nới rộng bộ lọc.'
                : 'Bắt đầu tạo bảng giá sản phẩm đầu tiên cho cửa hàng của bạn.'}
            </p>
            {hasActiveFilters ? (
              <Button type="button" variant="outline" onClick={handleResetFilters}>
                Đặt lại bộ lọc
              </Button>
            ) : (
              <Button type="button" onClick={() => navigate(AUTH_ROUTES.PRODUCTS_CREATE)}>
                <Plus className="h-4 w-4" />
                <span>Thêm sản phẩm đầu tiên</span>
              </Button>
            )}
          </div>
        ) : (
          <>
            <div
              className={cn(
                'overflow-x-auto transition-opacity',
                isFetching && 'opacity-70'
              )}
            >
              <table className="w-full min-w-[760px] text-left">
                <thead>
                  <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase tracking-wider text-outline">
                    <th className="px-5 py-3.5">Sản phẩm &amp; SKU</th>
                    <th className="px-4 py-3.5">Danh mục</th>
                    <th className="px-4 py-3.5">Đơn vị tính</th>
                    <th className="px-4 py-3.5 text-right">Giá bán</th>
                    <th className="px-4 py-3.5">Trạng thái</th>
                    <th className="px-5 py-3.5 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant/40 text-body-md">
                  {items.map((product) => {
                    const isActive = product.status === CATALOG_STATUS.ACTIVE;
                    return (
                      <tr
                        key={product.id}
                        className="transition-colors hover:bg-surface-container-low/40"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <ProductThumbnail src={product.imageUrl} alt={product.name} />
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-on-surface">
                                {product.name}
                              </p>
                              <p className="text-label-sm tabular-nums text-outline">
                                {product.sku} · {formatProductTypeLabel(product.productType)}
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-on-surface-variant">
                          {product.categoryName || 'Chưa phân loại'}
                        </td>
                        <td className="px-4 py-3.5 text-on-surface-variant">{product.unitName}</td>
                        <td className="px-4 py-3.5 text-right font-semibold tabular-nums text-on-surface">
                          {formatVnd(product.sellingPrice)}
                        </td>
                        <td className="px-4 py-3.5">
                          <Badge variant={isActive ? 'primary' : 'outline'}>
                            {formatCatalogStatusLabel(product.status)}
                          </Badge>
                        </td>
                        <td className="px-5 py-3.5">
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              title="Xem chi tiết"
                              aria-label={`Xem chi tiết ${product.name}`}
                              onClick={() => setDetailProduct(product)}
                              className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                            >
                              <Eye className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Chỉnh giá nhanh"
                              aria-label={`Chỉnh giá nhanh ${product.name}`}
                              onClick={() => setQuickPriceProduct(product)}
                              className="rounded-lg p-1.5 text-primary hover:bg-primary-fixed/40"
                            >
                              <DollarSign className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title="Chỉnh sửa"
                              aria-label={`Chỉnh sửa ${product.name}`}
                              onClick={() => navigate(`/products/${product.id}/edit`)}
                              className="rounded-lg p-1.5 text-tertiary hover:bg-tertiary-fixed/50"
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              title={isActive ? 'Ngừng kinh doanh' : 'Kích hoạt lại'}
                              aria-label={
                                isActive
                                  ? `Ngừng kinh doanh ${product.name}`
                                  : `Kích hoạt lại ${product.name}`
                              }
                              disabled={updateStatusMutation.isPending}
                              onClick={() => handleToggleStatus(product)}
                              className="rounded-lg p-1.5 text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface"
                            >
                              {isActive ? (
                                <PauseCircle className="h-4 w-4" />
                              ) : (
                                <PlayCircle className="h-4 w-4 text-primary" />
                              )}
                            </button>
                            <button
                              type="button"
                              title="Xóa sản phẩm"
                              aria-label={`Xóa ${product.name}`}
                              onClick={() => setDeleteTarget(product)}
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

            {/* Backend Pagination Controls */}
            {totalPages > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-outline-variant/50 px-5 py-3.5 text-label-md">
                <span className="tabular-nums text-on-surface-variant">
                  Trang {page + 1} / {totalPages} · Tổng {data?.page?.totalElements ?? 0} kết quả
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

      <ProductDetailModal
        product={detailProduct}
        onClose={() => setDetailProduct(null)}
        onEdit={(id) => {
          setDetailProduct(null);
          navigate(`/products/${id}/edit`);
        }}
      />

      <QuickPriceModal
        product={quickPriceProduct}
        loading={updatePriceMutation.isPending}
        onClose={() => setQuickPriceProduct(null)}
        onSave={handleSaveQuickPrice}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa sản phẩm"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa sản phẩm "${deleteTarget.name}" (${deleteTarget.sku})? Sản phẩm sẽ bị ẩn khỏi danh sách kinh doanh.`
            : ''
        }
        confirmLabel="Xóa sản phẩm"
        loading={deleteProductMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}

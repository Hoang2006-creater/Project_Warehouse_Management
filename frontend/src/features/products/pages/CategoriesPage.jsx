import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  AlertCircle,
  FolderTree,
  Loader2,
  PauseCircle,
  Pencil,
  PlayCircle,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebounce } from '@/hooks/useDebounce';
import { CATALOG_STATUS } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import { formatCatalogStatusLabel } from '@/utils/formatters';
import {
  useCategoriesQuery,
  useCreateCategoryMutation,
  useDeleteCategoryMutation,
  useUpdateCategoryMutation,
  useUpdateCategoryStatusMutation,
} from '../hooks/useCategories';
import { categoryFormSchema } from '../schemas/productSchemas';

export function CategoriesPage() {
  const [searchInput, setSearchInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editingCategory, setEditingCategory] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const debouncedSearch = useDebounce(searchInput, 300);

  const {
    data: categories = [],
    isLoading,
    isError,
    refetch,
  } = useCategoriesQuery({
    q: debouncedSearch.trim() || undefined,
    status: statusFilter || undefined,
  });

  const createMutation = useCreateCategoryMutation();
  const updateMutation = useUpdateCategoryMutation();
  const statusMutation = useUpdateCategoryStatusMutation();
  const deleteMutation = useDeleteCategoryMutation();

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: '',
      description: '',
      sortOrder: '0',
      status: CATALOG_STATUS.ACTIVE,
    },
  });

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const handleSelectForEdit = (category) => {
    setEditingCategory(category);
    reset({
      name: category.name || '',
      description: category.description || '',
      sortOrder: String(category.sortOrder ?? 0),
      status: category.status || CATALOG_STATUS.ACTIVE,
    });
  };

  const handleResetForm = () => {
    setEditingCategory(null);
    reset({
      name: '',
      description: '',
      sortOrder: '0',
      status: CATALOG_STATUS.ACTIVE,
    });
  };

  const onSubmit = async (values) => {
    const payload = {
      name: values.name.trim(),
      description: values.description?.trim() || null,
      sortOrder: values.sortOrder ? Number(values.sortOrder) : 0,
      status: values.status,
    };

    try {
      if (editingCategory) {
        await updateMutation.mutateAsync({ id: editingCategory.id, payload });
        toast.success('Đã cập nhật danh mục thành công');
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Đã thêm danh mục mới thành công');
      }
      handleResetForm();
    } catch (error) {
      const parsed = parseApiError(error, 'Không thể lưu danh mục. Vui lòng thử lại.');
      if (parsed.fieldErrors?.name) {
        setError('name', { type: 'server', message: parsed.fieldErrors.name });
      }
      toast.error(parsed.message);
    }
  };

  const handleToggleStatus = async (cat) => {
    const nextStatus =
      cat.status === CATALOG_STATUS.ACTIVE ? CATALOG_STATUS.INACTIVE : CATALOG_STATUS.ACTIVE;
    try {
      await statusMutation.mutateAsync({ id: cat.id, status: nextStatus });
      toast.success(
        nextStatus === CATALOG_STATUS.ACTIVE
          ? `Đã kích hoạt danh mục "${cat.name}"`
          : `Đã ngừng hoạt động danh mục "${cat.name}"`
      );
    } catch (error) {
      toast.error(parseApiError(error, 'Không thể đổi trạng thái danh mục').message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await deleteMutation.mutateAsync(deleteTarget.id);
      toast.success(`Đã xóa danh mục "${deleteTarget.name}"`);
      if (editingCategory?.id === deleteTarget.id) {
        handleResetForm();
      }
      setDeleteTarget(null);
    } catch (error) {
      toast.error(parseApiError(error, 'Không thể xóa danh mục').message);
      setDeleteTarget(null);
    }
  };

  return (
    <DashboardLayout>
      <section>
        <h1 className="text-headline-lg-mobile font-bold tracking-tight text-on-surface sm:text-[26px]">
          Quản lý danh mục sản phẩm
        </h1>
        <p className="mt-0.5 text-body-md text-on-surface-variant">
          Sắp xếp nhóm sản phẩm khoa học giúp tìm kiếm và lập bảng giá nhanh chóng hơn.
        </p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left List Card matching Stitch NH3-17 */}
        <section className="space-y-4 lg:col-span-7">
          <div className="flex flex-col gap-3 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-4 shadow-sm sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                aria-label="Tìm kiếm danh mục"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Tìm danh mục theo tên..."
                className="h-10 pl-9"
              />
            </div>
            <select
              aria-label="Lọc trạng thái danh mục"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-10 rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="">Tất cả trạng thái</option>
              <option value={CATALOG_STATUS.ACTIVE}>Đang hoạt động</option>
              <option value={CATALOG_STATUS.INACTIVE}>Ngừng hoạt động</option>
            </select>
          </div>

          <div className="overflow-hidden rounded-2xl border border-outline-variant/60 bg-surface-container-lowest shadow-sm">
            {isLoading ? (
              <div className="space-y-3 p-5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="h-12 animate-pulse rounded-xl bg-surface-container-low" />
                ))}
              </div>
            ) : isError ? (
              <div className="flex flex-col items-center gap-3 p-8 text-center">
                <AlertCircle className="h-8 w-8 text-error" />
                <p className="text-title-md text-on-surface">Không thể tải danh sách danh mục</p>
                <Button type="button" variant="outline" onClick={() => refetch()}>
                  <RefreshCw className="h-4 w-4" />
                  <span>Thử lại</span>
                </Button>
              </div>
            ) : categories.length === 0 ? (
              <div className="flex flex-col items-center gap-2.5 p-10 text-center">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-fixed/40 text-primary">
                  <FolderTree className="h-6 w-6" />
                </div>
                <p className="text-title-lg text-on-surface">Chưa có danh mục nào</p>
                <p className="text-body-md text-on-surface-variant">
                  Sử dụng biểu mẫu bên cạnh để thêm danh mục sản phẩm đầu tiên cho cửa hàng.
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left">
                  <thead>
                    <tr className="border-b border-outline-variant/60 bg-surface-bright text-label-sm uppercase tracking-wider text-outline">
                      <th className="px-4 py-3">Thứ tự</th>
                      <th className="px-4 py-3">Tên danh mục</th>
                      <th className="px-4 py-3 text-center">Số sản phẩm</th>
                      <th className="px-4 py-3">Trạng thái</th>
                      <th className="px-4 py-3 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant/40 text-body-md">
                    {categories.map((cat) => {
                      const isActive = cat.status === CATALOG_STATUS.ACTIVE;
                      const isSelected = editingCategory?.id === cat.id;
                      return (
                        <tr
                          key={cat.id}
                          className={
                            isSelected
                              ? 'bg-primary-fixed/20'
                              : 'transition-colors hover:bg-surface-container-low/40'
                          }
                        >
                          <td className="px-4 py-3 tabular-nums text-outline">{cat.sortOrder}</td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-on-surface">{cat.name}</p>
                            {cat.description && (
                              <p className="truncate text-label-sm text-outline">
                                {cat.description}
                              </p>
                            )}
                          </td>
                          <td className="px-4 py-3 text-center font-semibold tabular-nums text-on-surface">
                            {cat.productCount}
                          </td>
                          <td className="px-4 py-3">
                            <Badge variant={isActive ? 'primary' : 'outline'}>
                              {formatCatalogStatusLabel(cat.status)}
                            </Badge>
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center justify-end gap-1">
                              <button
                                type="button"
                                title="Sửa danh mục"
                                aria-label={`Sửa ${cat.name}`}
                                onClick={() => handleSelectForEdit(cat)}
                                className="rounded-lg p-1.5 text-tertiary hover:bg-tertiary-fixed/50"
                              >
                                <Pencil className="h-4 w-4" />
                              </button>
                              <button
                                type="button"
                                title={isActive ? 'Ngừng hoạt động' : 'Kích hoạt lại'}
                                aria-label={
                                  isActive ? `Ngừng hoạt động ${cat.name}` : `Kích hoạt ${cat.name}`
                                }
                                disabled={statusMutation.isPending}
                                onClick={() => handleToggleStatus(cat)}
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
                                title={
                                  cat.productCount > 0
                                    ? 'Không thể xóa danh mục đang có sản phẩm'
                                    : 'Xóa danh mục'
                                }
                                aria-label={`Xóa ${cat.name}`}
                                onClick={() => {
                                  if (cat.productCount > 0) {
                                    toast.error(
                                      `Không thể xóa "${cat.name}" vì đang có ${cat.productCount} sản phẩm. Hãy chuyển hoặc xóa sản phẩm trước.`
                                    );
                                  } else {
                                    setDeleteTarget(cat);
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
            )}
          </div>
        </section>

        {/* Right Form Panel matching Stitch NH3-17 */}
        <aside className="lg:col-span-5">
          <form
            noValidate
            onSubmit={handleSubmit(onSubmit)}
            className="sticky top-24 space-y-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-headline-sm text-on-surface">
                {editingCategory ? `Chỉnh sửa danh mục: ${editingCategory.name}` : 'Thêm danh mục mới'}
              </h2>
              {editingCategory && (
                <button
                  type="button"
                  onClick={handleResetForm}
                  className="text-label-sm font-medium text-primary hover:underline"
                >
                  Tạo mới
                </button>
              )}
            </div>

            <div>
              <Label htmlFor="category-name" className="mb-1.5">
                Tên danh mục <span className="text-error">*</span>
              </Label>
              <Input
                id="category-name"
                placeholder="VD: Cà phê, Trà trái cây, Giò lụa..."
                disabled={isSubmitting}
                hasError={Boolean(errors.name)}
                className="h-11"
                {...register('name')}
              />
              {errors.name && (
                <p className="mt-1 text-label-sm text-error" role="alert">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="category-sort" className="mb-1.5">
                  Thứ tự hiển thị
                </Label>
                <Input
                  id="category-sort"
                  type="number"
                  min={0}
                  disabled={isSubmitting}
                  hasError={Boolean(errors.sortOrder)}
                  className="h-11 tabular-nums"
                  {...register('sortOrder')}
                />
                {errors.sortOrder && (
                  <p className="mt-1 text-label-sm text-error" role="alert">
                    {errors.sortOrder.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="category-status" className="mb-1.5">
                  Trạng thái
                </Label>
                <select
                  id="category-status"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  {...register('status')}
                >
                  <option value={CATALOG_STATUS.ACTIVE}>Đang hoạt động</option>
                  <option value={CATALOG_STATUS.INACTIVE}>Ngừng hoạt động</option>
                </select>
              </div>
            </div>

            <div>
              <Label htmlFor="category-desc" className="mb-1.5">
                Mô tả / Ghi chú
              </Label>
              <textarea
                id="category-desc"
                rows={3}
                disabled={isSubmitting}
                placeholder="Mô tả ngắn về nhóm sản phẩm này..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                {...register('description')}
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 border-t border-outline-variant/50 pt-4">
              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={handleResetForm}
              >
                <RotateCcw className="h-4 w-4" />
                <span>Đặt lại</span>
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>{editingCategory ? 'Lưu thay đổi' : 'Lưu danh mục'}</span>
                  </>
                )}
              </Button>
            </div>
          </form>
        </aside>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa danh mục"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa danh mục "${deleteTarget.name}" không?`
            : ''
        }
        confirmLabel="Xóa danh mục"
        loading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
}

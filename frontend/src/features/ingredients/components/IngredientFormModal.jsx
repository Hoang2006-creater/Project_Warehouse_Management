import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Image as ImageIcon, Loader2, Lock, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useUnitsQuery } from '@/features/products/hooks/useProducts';
import { CATALOG_STATUS } from '@/utils/constants';
import { ingredientFormSchema } from '../schemas/ingredientSchema';

export function IngredientFormModal({
  open,
  ingredient,
  loading,
  onClose,
  onSubmit,
}) {
  const isEdit = Boolean(ingredient);
  const { data: units = [] } = useUnitsQuery();
  const [imgError, setImgError] = useState(false);

  const {
    register,
    watch,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(ingredientFormSchema),
    defaultValues: {
      name: '',
      code: '',
      unitId: '',
      minimumStock: '0',
      status: CATALOG_STATUS.ACTIVE,
      imageUrl: '',
      description: '',
    },
  });

  useEffect(() => {
    if (!open) return;
    if (ingredient) {
      reset({
        name: ingredient.name || '',
        code: ingredient.code || '',
        unitId: ingredient.unitId ? String(ingredient.unitId) : '',
        minimumStock:
          ingredient.minimumStock !== null && ingredient.minimumStock !== undefined
            ? String(Number(ingredient.minimumStock))
            : '0',
        status: ingredient.status || CATALOG_STATUS.ACTIVE,
        imageUrl: ingredient.imageUrl || '',
        description: ingredient.description || '',
      });
    } else {
      reset({
        name: '',
        code: '',
        unitId: '',
        minimumStock: '0',
        status: CATALOG_STATUS.ACTIVE,
        imageUrl: '',
        description: '',
      });
    }
    setImgError(false);
  }, [open, ingredient, reset]);

  const imageUrlVal = watch('imageUrl');
  useEffect(() => {
    setImgError(false);
  }, [imageUrlVal]);

  if (!open) return null;

  const unitLocked = Boolean(isEdit && ingredient?.hasReceiptHistory);

  const handleFormSubmit = (values) => {
    onSubmit({
      name: values.name.trim(),
      code: values.code?.trim() || null,
      unitId: Number(values.unitId),
      minimumStock: values.minimumStock ? Number(values.minimumStock) : 0,
      status: values.status,
      imageUrl: values.imageUrl?.trim() || null,
      description: values.description?.trim() || null,
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="ingredient-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={loading ? undefined : onClose}
        className="fixed inset-0 bg-on-surface/45 backdrop-blur-[1px]"
      />
      <div className="relative z-10 max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="ingredient-modal-title" className="text-headline-sm text-on-surface">
              {isEdit ? `Chỉnh sửa nguyên liệu: ${ingredient.name}` : 'Thêm nguyên liệu mới'}
            </h2>
            <p className="mt-1 text-label-md text-on-surface-variant">
              Số lượng tồn kho và giá vốn chỉ được cập nhật thông qua phiếu nhập kho.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-outline hover:bg-surface-container-low hover:text-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit(handleFormSubmit)} noValidate>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Label htmlFor="ing-name" className="mb-1.5">
                Tên nguyên liệu <span className="text-error">*</span>
              </Label>
              <Input
                id="ing-name"
                placeholder="VD: Cà phê hạt, Sữa đặc, Sữa tươi..."
                disabled={loading}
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

            <div>
              <Label htmlFor="ing-code" className="mb-1.5">
                Mã nguyên liệu
              </Label>
              <Input
                id="ing-code"
                placeholder="Để trống tự sinh NL000001"
                disabled={loading}
                hasError={Boolean(errors.code)}
                className="h-11 uppercase"
                {...register('code')}
              />
              {errors.code && (
                <p className="mt-1 text-label-sm text-error" role="alert">
                  {errors.code.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="ing-unit" className="mb-1.5 flex items-center gap-1.5">
                <span>
                  Đơn vị tính gốc <span className="text-error">*</span>
                </span>
                {unitLocked && <Lock className="h-3.5 w-3.5 text-outline" />}
              </Label>
              <select
                id="ing-unit"
                disabled={loading || unitLocked}
                className={`h-11 w-full rounded-lg border bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:bg-surface-container-low disabled:text-outline ${
                  errors.unitId ? 'border-error' : 'border-outline-variant'
                }`}
                {...register('unitId')}
              >
                <option value="">Chọn đơn vị tính</option>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} {u.symbol ? `(${u.symbol})` : ''}
                  </option>
                ))}
              </select>
              {unitLocked && (
                <p className="mt-1 text-[11px] text-outline">
                  Đơn vị bị khóa vì nguyên liệu đã có lịch sử nhập kho.
                </p>
              )}
              {errors.unitId && (
                <p className="mt-1 text-label-sm text-error" role="alert">
                  {errors.unitId.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="ing-min-stock" className="mb-1.5">
                Ngưỡng tồn tối thiểu
              </Label>
              <Input
                id="ing-min-stock"
                type="number"
                step="any"
                min={0}
                placeholder="VD: 1000"
                disabled={loading}
                hasError={Boolean(errors.minimumStock)}
                className="h-11 tabular-nums"
                {...register('minimumStock')}
              />
              {errors.minimumStock && (
                <p className="mt-1 text-label-sm text-error" role="alert">
                  {errors.minimumStock.message}
                </p>
              )}
            </div>

            <div>
              <Label htmlFor="ing-status" className="mb-1.5">
                Trạng thái
              </Label>
              <select
                id="ing-status"
                disabled={loading}
                className="h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                {...register('status')}
              >
                <option value={CATALOG_STATUS.ACTIVE}>Đang sử dụng</option>
                <option value={CATALOG_STATUS.INACTIVE}>Ngừng sử dụng</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="ing-image" className="mb-1.5">
                Hình ảnh (URL)
              </Label>
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <ImageIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
                  <Input
                    id="ing-image"
                    type="url"
                    placeholder="https://example.com/coffee-bean.jpg"
                    disabled={loading}
                    hasError={Boolean(errors.imageUrl)}
                    className="h-10 pl-9"
                    {...register('imageUrl')}
                  />
                </div>
                {imageUrlVal && !imgError && (
                  <img
                    src={imageUrlVal}
                    alt="Xem trước"
                    onError={() => setImgError(true)}
                    className="h-10 w-10 rounded-lg border border-outline-variant object-cover"
                  />
                )}
              </div>
              {errors.imageUrl && (
                <p className="mt-1 text-label-sm text-error" role="alert">
                  {errors.imageUrl.message}
                </p>
              )}
            </div>

            <div className="sm:col-span-2">
              <Label htmlFor="ing-desc" className="mb-1.5">
                Mô tả / Ghi chú bảo quản
              </Label>
              <textarea
                id="ing-desc"
                rows={3}
                disabled={loading}
                placeholder="VD: Cà phê Robusta rang mộc, bảo quản nơi khô ráo..."
                className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                {...register('description')}
              />
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-outline-variant/50 pt-4">
            <Button type="button" variant="outline" disabled={loading} onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isEdit ? 'Lưu thay đổi' : 'Thêm nguyên liệu'}</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

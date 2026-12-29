import { useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Image as ImageIcon, Loader2, Package, Plus, Save } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebounce } from '@/hooks/useDebounce';
import { AUTH_ROUTES, CATALOG_STATUS, PRODUCT_TYPES } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import { formatPriceDigits, parsePriceDigits } from '@/utils/formatters';
import { PriceDuplicateAlert } from '../components/PriceDuplicateAlert';
import { useCategoriesQuery } from '../hooks/useCategories';
import {
  useCreateProductMutation,
  useProductDetailQuery,
  useSamePriceProductsQuery,
  useUnitsQuery,
  useUpdateProductMutation,
} from '../hooks/useProducts';
import { productFormSchema } from '../schemas/productSchemas';

export function ProductFormPage() {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const priceInputRef = useRef(null);
  const [imgError, setImgError] = useState(false);
  const [saveAndCreateAnother, setSaveAndCreateAnother] = useState(false);

  const { data: existingProduct, isLoading: isLoadingDetail } = useProductDetailQuery(
    isEditMode ? Number(id) : null
  );
  const { data: categories = [] } = useCategoriesQuery();
  const { data: units = [] } = useUnitsQuery();

  const createMutation = useCreateProductMutation();
  const updateMutation = useUpdateProductMutation();

  const {
    register,
    watch,
    setValue,
    setError,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: '',
      sku: '',
      categoryId: '',
      unitId: '',
      sellingPriceText: '',
      productType: PRODUCT_TYPES.DIRECT_SALE,
      status: CATALOG_STATUS.ACTIVE,
      imageUrl: '',
      minimumStock: '0',
      description: '',
    },
  });

  useEffect(() => {
    if (isEditMode && existingProduct) {
      reset({
        name: existingProduct.name || '',
        sku: existingProduct.sku || '',
        categoryId: existingProduct.categoryId ? String(existingProduct.categoryId) : '',
        unitId: existingProduct.unitId ? String(existingProduct.unitId) : '',
        sellingPriceText: formatPriceDigits(Math.round(Number(existingProduct.sellingPrice || 0))),
        productType: existingProduct.productType || PRODUCT_TYPES.DIRECT_SALE,
        status: existingProduct.status || CATALOG_STATUS.ACTIVE,
        imageUrl: existingProduct.imageUrl || '',
        minimumStock:
          existingProduct.minimumStock !== null && existingProduct.minimumStock !== undefined
            ? String(Number(existingProduct.minimumStock))
            : '0',
        description: existingProduct.description || '',
      });
    }
  }, [isEditMode, existingProduct, reset]);

  const sellingPriceText = watch('sellingPriceText');
  const imageUrlValue = watch('imageUrl');
  const productTypeValue = watch('productType');

  useEffect(() => {
    setImgError(false);
  }, [imageUrlValue]);

  const parsedSellingPrice = parsePriceDigits(sellingPriceText);
  const debouncedPrice = useDebounce(parsedSellingPrice, 250);

  // Exclude self when editing so the product never triggers a duplicate warning against itself
  const { data: samePriceProducts = [] } = useSamePriceProductsQuery(
    debouncedPrice,
    isEditMode ? Number(id) : undefined
  );

  const isSubmitting = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values) => {
    const numericPrice = parsePriceDigits(values.sellingPriceText);
    const payload = {
      name: values.name.trim(),
      sku: values.sku?.trim() || null,
      categoryId: values.categoryId ? Number(values.categoryId) : null,
      unitId: Number(values.unitId),
      sellingPrice: numericPrice,
      minimumStock: values.minimumStock ? Number(values.minimumStock) : 0,
      productType: values.productType,
      status: values.status,
      imageUrl: values.imageUrl?.trim() || null,
      description: values.description?.trim() || null,
    };

    try {
      if (isEditMode) {
        await updateMutation.mutateAsync({ id: Number(id), payload });
        toast.success('Đã cập nhật sản phẩm thành công');
        navigate(AUTH_ROUTES.PRODUCTS);
      } else {
        await createMutation.mutateAsync(payload);
        toast.success('Đã thêm sản phẩm mới thành công');
        if (saveAndCreateAnother) {
          setSaveAndCreateAnother(false);
          reset({
            name: '',
            sku: '',
            categoryId: values.categoryId,
            unitId: values.unitId,
            sellingPriceText: '',
            productType: values.productType,
            status: CATALOG_STATUS.ACTIVE,
            imageUrl: '',
            description: '',
          });
        } else {
          navigate(AUTH_ROUTES.PRODUCTS);
        }
      }
    } catch (error) {
      const parsed = parseApiError(error, 'Không thể lưu sản phẩm. Vui lòng kiểm tra lại.');
      if (parsed.fieldErrors) {
        Object.entries(parsed.fieldErrors).forEach(([field, message]) => {
          const targetField = field === 'sellingPrice' ? 'sellingPriceText' : field;
          setError(targetField, { type: 'server', message });
        });
      }
      toast.error(parsed.message);
    }
  };

  if (isEditMode && isLoadingDetail) {
    return (
      <DashboardLayout>
        <div className="space-y-4">
          <div className="h-10 w-64 animate-pulse rounded-xl bg-surface-container-low" />
          <div className="h-96 animate-pulse rounded-2xl bg-surface-container-low" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      {/* Header matching Stitch NH3-16 */}
      <section className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(AUTH_ROUTES.PRODUCTS)}
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Quay lại</span>
          </Button>
          <div>
            <h1 className="text-headline-lg-mobile font-bold text-on-surface sm:text-[24px]">
              {isEditMode
                ? `Chỉnh sửa sản phẩm${existingProduct ? `: ${existingProduct.name}` : ''}`
                : 'Thêm sản phẩm mới'}
            </h1>
            <p className="text-label-md text-on-surface-variant">
              Điền thông tin cơ bản và mức giá bán để hiển thị trên bảng giá cửa hàng.
            </p>
          </div>
        </div>
      </section>

      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        className="grid grid-cols-1 gap-6 lg:grid-cols-3"
      >
        {/* Left 2 Columns: General Info + Pricing & Duplicate Alert */}
        <div className="space-y-6 lg:col-span-2">
          <section className="space-y-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
            <h2 className="text-headline-sm text-on-surface">Thông tin chung</h2>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <Label htmlFor="product-name" className="mb-1.5">
                  Tên sản phẩm <span className="text-error">*</span>
                </Label>
                <Input
                  id="product-name"
                  placeholder="VD: Cà phê sữa đá, Bạc xỉu, Giò lụa..."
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

              <div>
                <Label htmlFor="product-sku" className="mb-1.5">
                  Mã sản phẩm (SKU)
                </Label>
                <Input
                  id="product-sku"
                  placeholder="Để trống để tự động sinh mã"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.sku)}
                  className="h-11 uppercase"
                  {...register('sku')}
                />
                {errors.sku && (
                  <p className="mt-1 text-label-sm text-error" role="alert">
                    {errors.sku.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="product-category" className="mb-1.5">
                  Danh mục
                </Label>
                <select
                  id="product-category"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  {...register('categoryId')}
                >
                  <option value="">Chưa phân loại</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <Label htmlFor="product-unit" className="mb-1.5">
                  Đơn vị tính <span className="text-error">*</span>
                </Label>
                <select
                  id="product-unit"
                  disabled={isSubmitting}
                  className={`h-11 w-full rounded-lg border bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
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
                {errors.unitId && (
                  <p className="mt-1 text-label-sm text-error" role="alert">
                    {errors.unitId.message}
                  </p>
                )}
              </div>

              <div>
                <Label htmlFor="product-type" className="mb-1.5">
                  Loại sản phẩm <span className="text-error">*</span>
                </Label>
                <select
                  id="product-type"
                  disabled={isSubmitting}
                  className="h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  {...register('productType')}
                >
                  <option value={PRODUCT_TYPES.DIRECT_SALE}>
                    Bán trực tiếp (VD: Coca, Giò lụa)
                  </option>
                  <option value={PRODUCT_TYPES.MADE_TO_ORDER}>
                    Pha chế / Chế biến (VD: Cà phê sữa, Trà đào)
                  </option>
                </select>
              </div>

              {productTypeValue === PRODUCT_TYPES.DIRECT_SALE && (
                <div>
                  <Label htmlFor="product-min-stock" className="mb-1.5">
                    Ngưỡng tồn tối thiểu (cảnh báo sắp hết)
                  </Label>
                  <Input
                    id="product-min-stock"
                    type="number"
                    step="any"
                    min={0}
                    placeholder="VD: 10"
                    disabled={isSubmitting}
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
              )}

              <div className="sm:col-span-2">
                <Label htmlFor="product-description" className="mb-1.5">
                  Mô tả sản phẩm
                </Label>
                <textarea
                  id="product-description"
                  rows={3}
                  disabled={isSubmitting}
                  placeholder="Ghi chú ngắn gọn về hương vị, quy cách đóng gói..."
                  className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  {...register('description')}
                />
              </div>
            </div>
          </section>

          {/* Pricing & Duplicate Price Warning matching Stitch NH3-16 */}
          <section className="space-y-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
            <div>
              <h2 className="text-headline-sm text-on-surface">
                Định giá bán &amp; Cảnh báo trùng giá QR chung
              </h2>
              <p className="mt-0.5 text-label-sm text-on-surface-variant">
                Hệ thống cho phép nhiều sản phẩm cùng giá bán và chỉ cảnh báo nhẹ để bạn chủ động
                khi đối soát chuyển khoản QR.
              </p>
            </div>

            <div>
              <Label htmlFor="product-price" className="mb-1.5">
                Giá bán tại quầy (VND) <span className="text-error">*</span>
              </Label>
              <div className="relative max-w-sm">
                <Input
                  id="product-price"
                  ref={priceInputRef}
                  type="text"
                  inputMode="numeric"
                  placeholder="30.000"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.sellingPriceText)}
                  value={sellingPriceText}
                  onChange={(e) => {
                    setValue('sellingPriceText', formatPriceDigits(e.target.value), {
                      shouldValidate: true,
                    });
                  }}
                  className="h-12 pr-10 text-headline-sm font-semibold tabular-nums"
                />
                <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-title-md font-semibold text-outline">
                  ₫
                </span>
              </div>
              {errors.sellingPriceText && (
                <p className="mt-1 text-label-sm text-error" role="alert">
                  {errors.sellingPriceText.message}
                </p>
              )}

              <PriceDuplicateAlert
                amount={debouncedPrice}
                matchingProducts={samePriceProducts}
                onFocusPrice={() => priceInputRef.current?.focus()}
              />
            </div>
          </section>
        </div>

        {/* Right Column: Image URL Preview, Status, and Actions */}
        <div className="space-y-6">
          <section className="space-y-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
            <h2 className="text-headline-sm text-on-surface">Ảnh đại diện sản phẩm</h2>

            <div className="flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-outline-variant bg-surface-bright">
              {imageUrlValue && !imgError ? (
                <img
                  src={imageUrlValue}
                  alt="Xem trước sản phẩm"
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex flex-col items-center gap-2 text-center text-outline">
                  <Package className="h-9 w-9" />
                  <span className="text-label-sm">
                    {imgError ? 'Không tải được ảnh từ URL này' : 'Chưa có ảnh xem trước'}
                  </span>
                </div>
              )}
            </div>

            <div>
              <Label htmlFor="product-image-url" className="mb-1.5">
                Đường dẫn ảnh (URL)
              </Label>
              <div className="relative">
                <ImageIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
                <Input
                  id="product-image-url"
                  type="url"
                  placeholder="https://example.com/product.jpg"
                  disabled={isSubmitting}
                  hasError={Boolean(errors.imageUrl)}
                  className="h-10 pl-9"
                  {...register('imageUrl')}
                />
              </div>
              {errors.imageUrl && (
                <p className="mt-1 text-label-sm text-error" role="alert">
                  {errors.imageUrl.message}
                </p>
              )}
            </div>
          </section>

          <section className="space-y-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
            <h2 className="text-headline-sm text-on-surface">Trạng thái kinh doanh</h2>
            <select
              aria-label="Trạng thái kinh doanh"
              disabled={isSubmitting}
              className="h-11 w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3 text-body-md text-on-surface focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
              {...register('status')}
            >
              <option value={CATALOG_STATUS.ACTIVE}>Đang kinh doanh</option>
              <option value={CATALOG_STATUS.INACTIVE}>Ngừng kinh doanh</option>
            </select>

            <div className="flex flex-col gap-2.5 border-t border-outline-variant/50 pt-4">
              <Button
                type="submit"
                disabled={isSubmitting}
                onClick={() => setSaveAndCreateAnother(false)}
                className="h-11 w-full"
              >
                {isSubmitting && !saveAndCreateAnother ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4" />
                    <span>{isEditMode ? 'Lưu thay đổi' : 'Lưu sản phẩm'}</span>
                  </>
                )}
              </Button>

              {!isEditMode && (
                <Button
                  type="submit"
                  variant="outline"
                  disabled={isSubmitting}
                  onClick={() => setSaveAndCreateAnother(true)}
                  className="h-11 w-full"
                >
                  <Plus className="h-4 w-4" />
                  <span>Lưu &amp; Thêm món mới</span>
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                disabled={isSubmitting}
                onClick={() => navigate(AUTH_ROUTES.PRODUCTS)}
                className="h-10 w-full"
              >
                Hủy bỏ
              </Button>
            </div>
          </section>
        </div>
      </form>
    </DashboardLayout>
  );
}

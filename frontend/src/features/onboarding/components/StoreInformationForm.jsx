import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowRight, Building2, Image as ImageIcon, Loader2, Mail, MapPin, Phone, Store } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { storeInformationSchema } from '../schemas/onboardingSchemas';

export function StoreInformationForm({ initialStore, ownerEmail, isSubmitting, onSubmit }) {
  const [logoError, setLogoError] = useState(false);

  const {
    register,
    watch,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(storeInformationSchema),
    defaultValues: {
      name: initialStore?.name || '',
      phone: initialStore?.phone || '',
      email: initialStore?.email || ownerEmail || '',
      address: initialStore?.address || '',
      logoUrl: initialStore?.logoUrl || '',
      description: initialStore?.description || '',
    },
  });

  useEffect(() => {
    if (initialStore) {
      reset({
        name: initialStore.name || '',
        phone: initialStore.phone || '',
        email: initialStore.email || ownerEmail || '',
        address: initialStore.address || '',
        logoUrl: initialStore.logoUrl || '',
        description: initialStore.description || '',
      });
    }
  }, [initialStore, ownerEmail, reset]);

  const previewName = watch('name');
  const previewAddress = watch('address');
  const previewPhone = watch('phone');
  const previewLogoUrl = watch('logoUrl');

  useEffect(() => {
    setLogoError(false);
  }, [previewLogoUrl]);

  const handleFormSubmit = (values) => {
    onSubmit({
      name: values.name.trim(),
      phone: values.phone?.trim() || null,
      email: values.email?.trim() || null,
      address: values.address?.trim() || null,
      logoUrl: values.logoUrl?.trim() || null,
      description: values.description?.trim() || null,
    });
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Main Form Card matching Stitch NH1-04 */}
      <form
        noValidate
        onSubmit={handleSubmit(handleFormSubmit)}
        className="space-y-5 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm sm:p-8 lg:col-span-8"
      >
        <div>
          <h1 className="text-headline-lg-mobile font-bold text-on-surface sm:text-headline-lg">
            Thiết lập thông tin cửa hàng
          </h1>
          <p className="mt-1.5 text-body-md text-on-surface-variant">
            Thông tin này sẽ hiển thị trên bảng điều khiển và danh mục bảng giá của cửa hàng bạn.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <Label htmlFor="store-name" className="mb-1.5">
              Tên cửa hàng <span className="text-error">*</span>
            </Label>
            <div className="relative">
              <Store className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                id="store-name"
                placeholder="VD: Cà phê Mộc, Giò Chả Hoàng..."
                disabled={isSubmitting}
                hasError={Boolean(errors.name)}
                className="h-11 pl-10"
                {...register('name')}
              />
            </div>
            {errors.name && (
              <p className="mt-1 text-label-sm text-error" role="alert">
                {errors.name.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="store-phone" className="mb-1.5">
              Số điện thoại cửa hàng
            </Label>
            <div className="relative">
              <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                id="store-phone"
                type="tel"
                placeholder="0987 654 321"
                disabled={isSubmitting}
                hasError={Boolean(errors.phone)}
                className="h-11 pl-10 tabular-nums"
                {...register('phone')}
              />
            </div>
            {errors.phone && (
              <p className="mt-1 text-label-sm text-error" role="alert">
                {errors.phone.message}
              </p>
            )}
          </div>

          <div>
            <Label htmlFor="store-email" className="mb-1.5">
              Email cửa hàng
            </Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                id="store-email"
                type="email"
                placeholder="lienhe@cuahang.vn"
                disabled={isSubmitting}
                hasError={Boolean(errors.email)}
                className="h-11 pl-10"
                {...register('email')}
              />
            </div>
            {errors.email && (
              <p className="mt-1 text-label-sm text-error" role="alert">
                {errors.email.message}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="store-address" className="mb-1.5">
              Địa chỉ cửa hàng
            </Label>
            <div className="relative">
              <MapPin className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                id="store-address"
                placeholder="Số nhà, đường, phường/xã, quận/huyện, tỉnh/thành phố"
                disabled={isSubmitting}
                hasError={Boolean(errors.address)}
                className="h-11 pl-10"
                {...register('address')}
              />
            </div>
            {errors.address && (
              <p className="mt-1 text-label-sm text-error" role="alert">
                {errors.address.message}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="store-logo-url" className="mb-1.5">
              Logo cửa hàng (URL ảnh)
            </Label>
            <div className="relative">
              <ImageIcon className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-outline" />
              <Input
                id="store-logo-url"
                type="url"
                placeholder="https://example.com/logo.png (không bắt buộc)"
                disabled={isSubmitting}
                hasError={Boolean(errors.logoUrl)}
                className="h-11 pl-10"
                {...register('logoUrl')}
              />
            </div>
            {errors.logoUrl && (
              <p className="mt-1 text-label-sm text-error" role="alert">
                {errors.logoUrl.message}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <Label htmlFor="store-description" className="mb-1.5">
              Mô tả ngắn về cửa hàng
            </Label>
            <textarea
              id="store-description"
              rows={3}
              disabled={isSubmitting}
              placeholder="VD: Quán cà phê rang xay nguyên chất, phục vụ tại chỗ và mang đi..."
              className="w-full rounded-lg border border-outline-variant bg-surface-container-lowest px-3.5 py-2.5 text-body-md text-on-surface placeholder:text-outline focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
              {...register('description')}
            />
            {errors.description && (
              <p className="mt-1 text-label-sm text-error" role="alert">
                {errors.description.message}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end border-t border-outline-variant/50 pt-5">
          <Button type="submit" disabled={isSubmitting} className="h-11 min-w-[180px] px-6">
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>Đang lưu...</span>
              </>
            ) : (
              <>
                <span>Tiếp tục</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      </form>

      {/* Right Live Store Preview Card matching Stitch NH1-04 */}
      <aside className="lg:col-span-4">
        <div className="sticky top-24 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm">
          <p className="text-label-sm font-semibold uppercase tracking-wider text-outline">
            Xem trước hồ sơ cửa hàng
          </p>

          <div className="mt-4 rounded-xl bg-gradient-to-br from-primary via-primary to-on-primary-fixed-variant p-5 text-on-primary">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-on-primary/25 bg-on-primary/15">
                {previewLogoUrl && !logoError ? (
                  <img
                    src={previewLogoUrl}
                    alt="Logo cửa hàng"
                    onError={() => setLogoError(true)}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Building2 className="h-7 w-7 text-primary-fixed" />
                )}
              </div>
              <div className="min-w-0">
                <p className="text-label-sm text-primary-fixed">Sổ Quầy · Cửa hàng</p>
                <h2 className="truncate text-headline-sm font-bold text-on-primary">
                  {previewName?.trim() || 'Tên cửa hàng của bạn'}
                </h2>
              </div>
            </div>

            <div className="mt-4 space-y-1.5 border-t border-on-primary/15 pt-3 text-label-sm text-primary-fixed/90">
              <p className="truncate">
                Địa chỉ: {previewAddress?.trim() || 'Chưa nhập địa chỉ'}
              </p>
              <p className="tabular-nums">
                Hotline: {previewPhone?.trim() || 'Chưa cập nhật'}
              </p>
              <p>Đơn vị tiền tệ: VND (₫) · Múi giờ Việt Nam</p>
            </div>
          </div>

          <p className="mt-4 text-label-sm text-on-surface-variant">
            Bạn có thể cập nhật lại tên, địa chỉ, logo hoặc loại hình cửa hàng bất kỳ lúc nào sau
            khi hoàn tất thiết lập.
          </p>
        </div>
      </aside>
    </div>
  );
}

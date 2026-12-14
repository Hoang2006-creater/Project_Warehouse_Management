import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GoogleIcon } from '@/components/common/GoogleIcon';
import { PasswordStrengthMeter } from '@/components/common/PasswordStrengthMeter';
import { AUTH_ROUTES } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import { useRegisterMutation } from '../hooks/useAuth';
import { registerSchema } from '../schemas/authSchema';

export function RegisterForm() {
  const navigate = useNavigate();

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [apiError, setApiError] = useState(null);

  const registerMutation = useRegisterMutation();

  const {
    register,
    control,
    watch,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      acceptTerms: true,
    },
  });

  const passwordValue = watch('password');
  const confirmPasswordValue = watch('confirmPassword');
  const passwordsMatch =
    Boolean(passwordValue) &&
    passwordValue.length >= 8 &&
    passwordValue === confirmPasswordValue;

  const onSubmit = async (values) => {
    setApiError(null);
    const normalizedEmail = values.email.trim().toLowerCase();
    const cleanedPhone = values.phone?.trim() || undefined;

    try {
      const response = await registerMutation.mutateAsync({
        fullName: values.fullName.trim(),
        email: normalizedEmail,
        phone: cleanedPhone,
        password: values.password,
        confirmPassword: values.confirmPassword,
      });

      toast.success(
        response.message || 'Đăng ký tài khoản thành công! Vui lòng đăng nhập để tiếp tục.'
      );
      navigate(AUTH_ROUTES.LOGIN, {
        replace: true,
        state: { registeredEmail: response.data?.email ?? normalizedEmail },
      });
    } catch (error) {
      const parsed = parseApiError(error, 'Đăng ký không thành công. Vui lòng thử lại.');
      setApiError(parsed.message);
      if (parsed.fieldErrors) {
        const allowedFields = new Set([
          'fullName',
          'email',
          'phone',
          'password',
          'confirmPassword',
        ]);
        Object.entries(parsed.fieldErrors).forEach(([field, message]) => {
          if (allowedFields.has(field)) {
            setError(field, { type: 'server', message });
          }
        });
      }
      toast.error(parsed.message);
    }
  };

  const isSubmitting = registerMutation.isPending;

  return (
    <div className="w-full max-w-[560px] rounded-xl border border-outline-variant/60 bg-surface-container-lowest p-5 shadow-sm sm:p-8 lg:p-9">
      {/* Form Header */}
      <div className="mb-6 lg:mb-7">
        <h2 className="text-headline-lg-mobile text-on-surface lg:text-display-lg-mobile">
          Tạo tài khoản Sổ Quầy
        </h2>
        <p className="mt-1.5 text-body-md text-on-surface-variant">
          Dùng thử miễn phí trọn bộ tính năng POS, Kho và AI.
        </p>
      </div>

      {/* API Error Alert */}
      {apiError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-error/30 bg-error-container/60 px-3.5 py-3 text-body-md text-on-error-container"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
          <span>{apiError}</span>
        </div>
      )}

      {/* Registration Form */}
      <form className="space-y-4" noValidate onSubmit={handleSubmit(onSubmit)}>
        {/* Row 1: 2 Columns (Full Name & Optional Phone) matching Stitch NH1-02 */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label className="mb-1.5" htmlFor="register-fullname">
              Họ và tên <span className="text-error">*</span>
            </Label>
            <Input
              id="register-fullname"
              type="text"
              autoComplete="name"
              placeholder="Nguyễn Văn A"
              disabled={isSubmitting}
              hasError={Boolean(errors.fullName)}
              className="h-12 lg:h-10"
              {...register('fullName')}
            />
            {errors.fullName && (
              <p className="mt-1 text-label-sm text-error" role="alert">
                {errors.fullName.message}
              </p>
            )}
          </div>

          <div>
            <Label className="mb-1.5" htmlFor="register-phone">
              Số điện thoại <span className="font-normal text-outline">(không bắt buộc)</span>
            </Label>
            <Input
              id="register-phone"
              type="tel"
              autoComplete="tel"
              placeholder="0987 654 321"
              disabled={isSubmitting}
              hasError={Boolean(errors.phone)}
              className="h-12 tabular-nums lg:h-10"
              {...register('phone')}
            />
            {errors.phone && (
              <p className="mt-1 text-label-sm text-error" role="alert">
                {errors.phone.message}
              </p>
            )}
          </div>
        </div>

        {/* Row 2: Full Width Email */}
        <div>
          <Label className="mb-1.5" htmlFor="register-email">
            Email <span className="text-error">*</span>
          </Label>
          <Input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="hoang@example.com"
            disabled={isSubmitting}
            hasError={Boolean(errors.email)}
            className="h-12 lg:h-10"
            {...register('email')}
          />
          {errors.email && (
            <p className="mt-1 text-label-sm text-error" role="alert">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Row 3: Password + 4-bar Strength Meter */}
        <div>
          <Label className="mb-1.5" htmlFor="register-password">
            Mật khẩu <span className="text-error">*</span>
          </Label>
          <div className="relative">
            <Input
              id="register-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Tối thiểu 8 ký tự"
              disabled={isSubmitting}
              hasError={Boolean(errors.password)}
              className="h-12 pr-11 lg:h-10"
              {...register('password')}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={isSubmitting}
              className="absolute inset-y-0 right-0 flex items-center px-3 text-on-surface-variant transition-colors hover:text-on-surface"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1 text-label-sm text-error" role="alert">
              {errors.password.message}
            </p>
          )}
          <PasswordStrengthMeter password={passwordValue ?? ''} />
        </div>

        {/* Row 4: Confirm Password */}
        <div>
          <Label className="mb-1.5" htmlFor="register-confirm-password">
            Xác nhận mật khẩu <span className="text-error">*</span>
          </Label>
          <div className="relative">
            <Input
              id="register-confirm-password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu"
              disabled={isSubmitting}
              hasError={Boolean(errors.confirmPassword)}
              className="h-12 pr-16 lg:h-10"
              {...register('confirmPassword')}
            />
            <div className="absolute inset-y-0 right-0 flex items-center gap-1 pr-2.5">
              {passwordsMatch && (
                <CheckCircle2 aria-label="Mật khẩu khớp" className="h-4 w-4 text-primary" />
              )}
              <button
                type="button"
                aria-label={showConfirmPassword ? 'Ẩn mật khẩu xác nhận' : 'Hiện mật khẩu xác nhận'}
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                disabled={isSubmitting}
                className="flex items-center p-1 text-on-surface-variant transition-colors hover:text-on-surface"
              >
                {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          {errors.confirmPassword && (
            <p className="mt-1 text-label-sm text-error" role="alert">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>

        {/* Terms Checkbox */}
        <div className="pt-1">
          <div className="flex items-start gap-2.5">
            <Controller
              name="acceptTerms"
              control={control}
              render={({ field }) => (
                <Checkbox
                  id="register-terms"
                  checked={Boolean(field.value)}
                  onCheckedChange={(checked) => field.onChange(checked === true)}
                  disabled={isSubmitting}
                  className="mt-0.5"
                />
              )}
            />
            <label
              htmlFor="register-terms"
              className="cursor-pointer select-none text-body-md leading-snug text-on-surface-variant"
            >
              Tôi đồng ý với{' '}
              <button
                type="button"
                onClick={() => toast.info('Điều khoản sử dụng sẽ được cập nhật sớm.')}
                className="font-medium text-primary hover:underline"
              >
                Điều khoản sử dụng
              </button>{' '}
              và{' '}
              <button
                type="button"
                onClick={() => toast.info('Chính sách bảo mật dữ liệu sẽ được cập nhật sớm.')}
                className="font-medium text-primary hover:underline"
              >
                Chính sách bảo mật dữ liệu
              </button>{' '}
              của Sổ Quầy.
            </label>
          </div>
          {errors.acceptTerms && (
            <p className="mt-1 text-label-sm text-error" role="alert">
              {errors.acceptTerms.message}
            </p>
          )}
        </div>

        {/* Primary CTA Button */}
        <Button type="submit" disabled={isSubmitting} className="h-12 w-full lg:h-11">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang tạo tài khoản...</span>
            </>
          ) : (
            <>
              <span>Tạo tài khoản</span>
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </Button>
      </form>

      {/* Divider */}
      <div className="relative my-6 flex items-center">
        <div className="flex-grow border-t border-outline-variant/60" />
        <span className="bg-surface-container-lowest px-3 text-label-sm text-on-surface-variant">
          Hoặc đăng ký nhanh
        </span>
        <div className="flex-grow border-t border-outline-variant/60" />
      </div>

      {/* Google OAuth Button (Preserved from Stitch, marked coming soon) */}
      <Button
        type="button"
        variant="outline"
        onClick={() => toast.info('Đăng ký với Google chưa khả dụng trong giai đoạn hiện tại.')}
        className="h-12 w-full justify-between px-4 lg:h-10"
      >
        <span className="flex items-center gap-2.5">
          <GoogleIcon />
          <span>Đăng ký với Google</span>
        </span>
        <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-outline">
          Sắp ra mắt
        </span>
      </Button>

      {/* Footer Link */}
      <p className="mt-6 text-center text-body-md text-on-surface-variant">
        Đã có tài khoản?{' '}
        <Link to={AUTH_ROUTES.LOGIN} className="font-semibold text-primary hover:underline">
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}

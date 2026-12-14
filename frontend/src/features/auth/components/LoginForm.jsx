import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail, Smartphone } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { GoogleIcon } from '@/components/common/GoogleIcon';
import { AUTH_ROUTES, SUPPORT_HOTLINE } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import { useLoginMutation } from '../hooks/useAuth';
import { loginSchema } from '../schemas/authSchema';

export function LoginForm() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state || null;

  const [showPassword, setShowPassword] = useState(false);
  const [apiError, setApiError] = useState(null);

  const loginMutation = useLoginMutation();

  const {
    register,
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: state?.registeredEmail ?? '',
      password: '',
      rememberMe: true,
    },
  });

  const onSubmit = async (values) => {
    setApiError(null);
    try {
      const response = await loginMutation.mutateAsync({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      toast.success(response.message || 'Đăng nhập thành công');
      const targetPath =
        state?.from && state.from !== AUTH_ROUTES.LOGIN ? state.from : AUTH_ROUTES.DASHBOARD;
      navigate(targetPath, { replace: true });
    } catch (error) {
      const parsed = parseApiError(error, 'Đăng nhập thất bại. Vui lòng thử lại.');
      setApiError(parsed.message);
      if (parsed.fieldErrors) {
        Object.entries(parsed.fieldErrors).forEach(([field, message]) => {
          if (field === 'email' || field === 'password') {
            setError(field, { type: 'server', message });
          }
        });
      }
      toast.error(parsed.message);
    }
  };

  const handleUnavailableFeature = (featureName) => {
    toast.info(`${featureName} chưa khả dụng trong giai đoạn hiện tại.`);
  };

  const isSubmitting = loginMutation.isPending;

  return (
    <div className="relative z-20 -mt-8 w-full max-w-md rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-sm sm:p-8 lg:mt-0 lg:rounded-xl">
      {/* Heading */}
      <div className="mb-6 lg:mb-7">
        <h2 className="text-headline-lg-mobile tracking-tight text-on-surface lg:text-display-lg-mobile">
          Đăng nhập vào Sổ Quầy
        </h2>
        <p className="mt-1.5 text-body-md text-on-surface-variant">
          Chào mừng trở lại! Nhập thông tin để vào quầy bán hàng.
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

      {/* Login Form */}
      <form className="space-y-5" noValidate onSubmit={handleSubmit(onSubmit)}>
        {/* Email Field */}
        <div>
          <Label className="mb-1.5" htmlFor="login-email">
            Email
          </Label>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-on-surface-variant">
              <Mail className="h-4 w-4" />
            </div>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="nhapemail@cuahang.vn"
              disabled={isSubmitting}
              hasError={Boolean(errors.email)}
              className="h-12 pl-10 pr-3.5 lg:h-[42px]"
              {...register('email')}
            />
          </div>
          {errors.email && (
            <p className="mt-1.5 text-label-sm text-error" role="alert">
              {errors.email.message}
            </p>
          )}
        </div>

        {/* Password Field */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="login-password">Mật khẩu</Label>
            <button
              type="button"
              onClick={() => handleUnavailableFeature('Quên mật khẩu')}
              className="text-label-md text-primary transition-colors hover:text-primary-container"
              title="Tính năng chưa khả dụng"
            >
              Quên mật khẩu?
            </button>
          </div>
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5 text-on-surface-variant">
              <Lock className="h-4 w-4" />
            </div>
            <Input
              id="login-password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Nhập mật khẩu"
              disabled={isSubmitting}
              hasError={Boolean(errors.password)}
              className="h-12 pl-10 pr-11 lg:h-[42px]"
              {...register('password')}
            />
            <button
              type="button"
              aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
              onClick={() => setShowPassword((prev) => !prev)}
              disabled={isSubmitting}
              className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-on-surface-variant transition-colors hover:text-on-surface"
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
          {errors.password && (
            <p className="mt-1.5 text-label-sm text-error" role="alert">
              {errors.password.message}
            </p>
          )}
        </div>

        {/* Remember Me */}
        <div className="flex items-center">
          <Controller
            name="rememberMe"
            control={control}
            render={({ field }) => (
              <Checkbox
                id="login-remember"
                checked={Boolean(field.value)}
                onCheckedChange={(checked) => field.onChange(checked === true)}
                disabled={isSubmitting}
              />
            )}
          />
          <label
            htmlFor="login-remember"
            className="ml-2.5 cursor-pointer select-none text-body-md text-on-surface-variant"
          >
            Ghi nhớ đăng nhập trên thiết bị này
          </label>
        </div>

        {/* Primary CTA */}
        <Button type="submit" disabled={isSubmitting} className="h-12 w-full lg:h-[44px]">
          {isSubmitting ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Đang đăng nhập...</span>
            </>
          ) : (
            <span>Đăng nhập</span>
          )}
        </Button>
      </form>

      {/* Divider */}
      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-outline-variant/60" />
        </div>
        <div className="relative flex justify-center">
          <span className="bg-surface-container-lowest px-3 text-label-sm text-on-surface-variant">
            Hoặc đăng nhập nhanh với
          </span>
        </div>
      </div>

      {/* Quick Auth Buttons (Preserved from Stitch layout, marked unavailable in Phase 1) */}
      <div className="space-y-3">
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => handleUnavailableFeature('Đăng nhập bằng Google')}
          className="h-12 w-full justify-between px-4 lg:h-[42px]"
        >
          <span className="flex items-center gap-2.5">
            <GoogleIcon />
            <span>Đăng nhập bằng Google</span>
          </span>
          <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-outline">
            Sắp ra mắt
          </span>
        </Button>

        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => handleUnavailableFeature('Đăng nhập bằng mã OTP Zalo/SMS')}
          className="h-12 w-full justify-between px-4 lg:h-[42px]"
        >
          <span className="flex items-center gap-2.5">
            <Smartphone className="h-4 w-4 text-primary" />
            <span>Đăng nhập bằng mã OTP Zalo/SMS</span>
          </span>
          <span className="rounded-full bg-surface-container-low px-2 py-0.5 text-[11px] font-medium text-outline">
            Sắp ra mắt
          </span>
        </Button>
      </div>

      {/* Footer Prompt & Support */}
      <div className="mt-7 space-y-2.5 border-t border-outline-variant/50 pt-5 text-center">
        <p className="text-body-md text-on-surface-variant">
          Chưa có tài khoản cửa hàng?
          <Link
            to={AUTH_ROUTES.REGISTER}
            className="ml-1 font-semibold text-primary transition-colors hover:text-primary-container"
          >
            Đăng ký miễn phí →
          </Link>
        </p>
        <p className="text-label-sm text-outline">
          Hỗ trợ 24/7 · <span className="tabular-nums">{SUPPORT_HOTLINE}</span>
        </p>
      </div>
    </div>
  );
}

import { BrandLogo } from '@/components/common/BrandLogo';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { LoginBrandingPanel } from '../components/LoginBrandingPanel';
import { LoginForm } from '../components/LoginForm';

function LoginMobileHeader() {
  return (
    <header className="relative overflow-hidden rounded-b-[28px] bg-gradient-to-br from-primary-container via-primary to-on-primary-fixed-variant px-6 pb-16 pt-12">
      {/* Subtle Decorative Circles & Dot Grid matching Stitch M01 */}
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full border border-on-primary/10 bg-on-primary/5" />
      <div className="pointer-events-none absolute -right-4 top-8 h-24 w-24 rounded-full border border-on-primary/10" />
      <div className="pointer-events-none absolute -bottom-10 -left-10 h-36 w-36 rounded-full bg-on-primary/5" />
      <div className="emerald-dot-bg pointer-events-none absolute inset-0 opacity-10" />

      <div className="relative z-10 flex flex-col items-center text-center">
        <BrandLogo variant="translucent" size="lg" className="mb-2.5" />
        <p className="text-body-md text-on-primary/90">Bán hàng thông minh, quản lý dễ dàng</p>
      </div>
    </header>
  );
}

export function LoginPage() {
  return (
    <AuthLayout
      variant="login"
      brandingPanel={<LoginBrandingPanel />}
      mobileHeader={<LoginMobileHeader />}
    >
      <LoginForm />
    </AuthLayout>
  );
}

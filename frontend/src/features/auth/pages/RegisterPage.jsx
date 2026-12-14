import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';
import { AuthLayout } from '@/components/layout/AuthLayout';
import { AUTH_ROUTES } from '@/utils/constants';
import { RegisterBrandingPanel } from '../components/RegisterBrandingPanel';
import { RegisterForm } from '../components/RegisterForm';

function RegisterMobileHeader() {
  return (
    <header className="sticky top-0 z-10 flex items-center justify-between bg-surface px-4 py-3">
      <div className="flex items-center gap-1.5">
        <Link
          to={AUTH_ROUTES.LOGIN}
          aria-label="Quay lại đăng nhập"
          className="flex h-11 w-11 items-center justify-center rounded-lg text-on-surface transition-all hover:bg-surface-container-low active:scale-95"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <BrandLogo variant="on-light" size="sm" />
      </div>
      <span className="inline-flex items-center rounded-full bg-primary-fixed/60 px-2.5 py-1 text-label-sm text-on-primary-fixed-variant">
        Miễn phí dùng thử
      </span>
    </header>
  );
}

export function RegisterPage() {
  return (
    <AuthLayout
      variant="register"
      brandingPanel={<RegisterBrandingPanel />}
      mobileHeader={<RegisterMobileHeader />}
    >
      <RegisterForm />
    </AuthLayout>
  );
}

import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/common/BrandLogo';
import { AUTH_ROUTES } from '@/utils/constants';

export function ForbiddenPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 text-center">
      <div className="w-full max-w-md rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <BrandLogo variant="on-light" size="md" />
        </div>
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-error-container text-error">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <p className="text-label-md font-semibold text-error">403 · Không có quyền truy cập</p>
        <h1 className="mt-1 text-headline-lg text-on-surface">Truy cập bị từ chối</h1>
        <p className="mt-2 text-body-md text-on-surface-variant">
          Tài khoản của bạn không có quyền xem trang hoặc thực hiện thao tác này.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Button asChild>
            <Link to={AUTH_ROUTES.DASHBOARD}>Quay về Tổng quan</Link>
          </Button>
          <Button asChild variant="outline">
            <Link to={AUTH_ROUTES.LOGIN}>Đăng nhập tài khoản khác</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

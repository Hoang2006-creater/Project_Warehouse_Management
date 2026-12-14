import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { BrandLogo } from '@/components/common/BrandLogo';
import { AUTH_ROUTES } from '@/utils/constants';

export function NotFoundPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-surface px-4 text-center">
      <div className="w-full max-w-md rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-8 shadow-sm">
        <div className="mb-6 flex justify-center">
          <BrandLogo variant="on-light" size="md" />
        </div>
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-fixed/50 text-primary">
          <FileQuestion className="h-7 w-7" />
        </div>
        <p className="text-label-md font-semibold text-primary">404 · Không tìm thấy trang</p>
        <h1 className="mt-1 text-headline-lg text-on-surface">Đường dẫn không tồn tại</h1>
        <p className="mt-2 text-body-md text-on-surface-variant">
          Trang bạn đang tìm kiếm có thể đã được di chuyển hoặc chưa được tạo.
        </p>
        <div className="mt-6 flex justify-center">
          <Button asChild>
            <Link to={AUTH_ROUTES.ROOT}>Về trang chủ</Link>
          </Button>
        </div>
      </div>
    </main>
  );
}

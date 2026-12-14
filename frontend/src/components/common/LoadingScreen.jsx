import { Loader2 } from 'lucide-react';
import { BrandLogo } from './BrandLogo';

export function LoadingScreen({ message = 'Đang kiểm tra phiên đăng nhập...' }) {
  return (
    <div
      className="flex min-h-screen w-full flex-col items-center justify-center bg-surface px-4"
      role="status"
      aria-live="polite"
    >
      <div className="flex flex-col items-center gap-4 rounded-2xl border border-outline-variant/60 bg-surface-container-lowest px-8 py-7 shadow-sm">
        <BrandLogo variant="on-light" size="md" />
        <div className="flex items-center gap-2.5 text-body-md text-on-surface-variant">
          <Loader2 className="h-4 w-4 animate-spin text-primary" />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}

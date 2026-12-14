import { ChevronRight, ShieldCheck, Sparkles, Store } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';

export function LoginBrandingPanel() {
  return (
    <>
      {/* Subtle Geometric Curve Lines Background matching Stitch NH1-01 */}
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full opacity-15"
        fill="none"
        preserveAspectRatio="none"
        viewBox="0 0 600 900"
        xmlns="http://www.w3.org/2000/svg"
      >
        <path d="M-100 180 C 120 80, 320 260, 680 120" stroke="currentColor" strokeWidth="1.5" />
        <path d="M-100 240 C 140 140, 340 320, 680 180" stroke="currentColor" strokeWidth="1" />
        <path d="M-80 680 C 160 540, 360 760, 700 580" stroke="currentColor" strokeWidth="1.5" />
        <path d="M-80 740 C 180 600, 380 820, 700 640" stroke="currentColor" strokeWidth="1" />
        <circle cx="520" cy="140" r="180" stroke="currentColor" strokeDasharray="6 6" strokeWidth="1" />
        <circle cx="80" cy="780" r="220" stroke="currentColor" strokeWidth="1" />
      </svg>

      {/* Top Brand Header */}
      <div className="relative z-10">
        <BrandLogo variant="on-dark" size="md" showTagline />
      </div>

      {/* Center Headline & Floating Mini Preview Illustration */}
      <div className="relative z-10 my-8 space-y-8">
        <h1 className="text-display-lg-mobile leading-snug text-on-primary">
          Quản lý bán hàng, đối soát SePay và tồn kho tự động cho hộ kinh doanh Việt.
        </h1>

        {/* Product Illustration Card from Stitch NH1-01 */}
        <div
          aria-label="Minh họa giao diện quản lý Sổ Quầy"
          className="space-y-4 rounded-xl border border-on-primary/20 bg-surface-container-lowest/95 p-5 text-on-surface shadow-xl backdrop-blur-md"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline-variant/40 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary-fixed/50 text-on-primary-fixed-variant">
                <Store className="h-4 w-4" />
              </div>
              <div>
                <p className="text-title-md text-on-surface">Sổ Quầy · Quầy POS</p>
                <p className="text-label-sm text-on-surface-variant">Minh họa quy trình bán hàng</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-fixed/60 px-2.5 py-1 text-label-sm text-on-primary-fixed-variant">
              <span className="h-1.5 w-1.5 rounded-full bg-primary" />
              SePay · Tự động khớp giao dịch
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-lg bg-surface-container-low/70 p-3">
              <p className="text-label-sm text-on-surface-variant">Thanh toán VietQR</p>
              <p className="mt-1 text-title-md text-on-surface">Tạo mã theo đơn trong 3s</p>
            </div>
            <div className="rounded-lg bg-surface-container-low/70 p-3">
              <p className="text-label-sm text-on-surface-variant">Quản lý kho thông minh</p>
              <p className="mt-1 text-title-md text-on-surface">Tự động trừ tồn theo đơn</p>
            </div>
          </div>

          {/* AI Stock Alert Illustration Row */}
          <div className="flex items-center justify-between gap-3 rounded-lg border border-secondary-fixed-dim/60 bg-secondary-fixed/60 p-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-secondary/10 text-secondary">
                <Sparkles className="h-4 w-4" />
              </div>
              <p className="text-label-md text-on-secondary-fixed">
                Trợ lý AI dự báo tồn kho và gợi ý nhập hàng tự động
              </p>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-secondary" />
          </div>
        </div>
      </div>

      {/* Bottom Trust Footer */}
      <div className="relative z-10 flex items-center gap-2.5 text-primary-fixed/90">
        <ShieldCheck className="h-4 w-4 shrink-0" />
        <p className="text-label-md">
          Hơn 5.000 quán cà phê, quán ăn và cửa hàng bán lẻ tin dùng
        </p>
      </div>
    </>
  );
}

import { CheckCircle2, QrCode, Quote, Sparkles } from 'lucide-react';
import { BrandLogo } from '@/components/common/BrandLogo';

const FEATURES = [
  {
    icon: QrCode,
    text: 'Bán hàng POS & tạo mã VietQR theo đơn chỉ 3 giây',
  },
  {
    icon: CheckCircle2,
    text: 'Tự động đối chiếu tiền vào ngân hàng qua SePay & trừ kho',
  },
  {
    icon: Sparkles,
    text: 'AI dự báo nguyên liệu sắp hết và đề xuất lượng nhập tối ưu',
  },
];

export function RegisterBrandingPanel() {
  return (
    <>
      {/* Subtle Geometric Grid & Curved Lines matching Stitch NH1-02 */}
      <div className="emerald-grid-bg pointer-events-none absolute inset-0" />
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 text-on-primary/10"
        fill="none"
        viewBox="0 0 400 400"
      >
        <circle cx="200" cy="200" r="180" stroke="currentColor" strokeDasharray="6 6" strokeWidth="1.5" />
        <circle cx="200" cy="200" r="130" stroke="currentColor" strokeWidth="1" />
      </svg>
      <svg
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-32 -left-24 h-[420px] w-[420px] text-primary-fixed/10"
        fill="none"
        viewBox="0 0 400 400"
      >
        <path d="M0 300C100 220 220 340 400 180" stroke="currentColor" strokeWidth="1.5" />
        <path d="M0 340C120 260 240 380 400 220" stroke="currentColor" strokeWidth="1" />
      </svg>

      {/* Top Brand Header */}
      <div className="relative z-10">
        <BrandLogo variant="on-dark" size="md" showTagline />
      </div>

      {/* Center Value Proposition */}
      <div className="relative z-10 my-8 space-y-7">
        <h1 className="text-display-lg leading-tight text-on-primary">
          Bắt đầu quản lý cửa hàng thông minh chỉ trong 2 phút.
        </h1>

        <div className="space-y-3.5">
          {FEATURES.map(({ icon: Icon, text }) => (
            <div
              key={text}
              className="flex items-start gap-3.5 rounded-xl border border-on-primary/15 bg-on-primary/10 p-4 backdrop-blur-sm"
            >
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-on-primary/15">
                <Icon className="h-4 w-4 text-primary-fixed" />
              </div>
              <p className="text-body-md leading-relaxed text-on-primary/95">{text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Bottom Customer Quote */}
      <div className="relative z-10 rounded-xl border border-on-primary/15 bg-on-primary-fixed/30 p-5 backdrop-blur-sm">
        <div className="flex items-start gap-3">
          <Quote className="mt-0.5 h-5 w-5 shrink-0 text-primary-fixed" />
          <div className="space-y-2">
            <p className="text-body-md italic leading-relaxed text-on-primary/95">
              &ldquo;Từ ngày dùng Sổ Quầy, quán không còn sót đơn chuyển khoản QR giờ cao điểm.&rdquo;
            </p>
            <p className="text-label-sm text-primary-fixed">
              — Anh Hoàng, Chủ quán Cà phê Mộc (Hà Đông, Hà Nội)
            </p>
          </div>
        </div>
      </div>
    </>
  );
}

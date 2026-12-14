import { Boxes, CreditCard, LayoutDashboard, MoreHorizontal, ReceiptText } from 'lucide-react';
import { toast } from 'sonner';

export function MobileBottomNav({ onOpenMoreMenu }) {
  const notifyUpcoming = (name) => {
    toast.info(`Chức năng "${name}" chưa được triển khai trong giai đoạn này.`);
  };

  return (
    <nav
      aria-label="Điều hướng nhanh di động"
      className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-5 items-end border-t border-outline-variant/40 bg-surface-container-lowest px-2 pb-2 pt-1.5 shadow-[0_-4px_16px_rgba(20,27,44,0.06)] lg:hidden"
    >
      <button
        type="button"
        className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] font-semibold text-primary"
      >
        <LayoutDashboard className="h-5 w-5" />
        <span>Tổng quan</span>
      </button>

      <button
        type="button"
        onClick={() => notifyUpcoming('Đơn hàng')}
        className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] text-on-surface-variant"
      >
        <ReceiptText className="h-5 w-5" />
        <span>Đơn hàng</span>
      </button>

      <div className="-mt-5 flex flex-col items-center justify-end">
        <button
          type="button"
          aria-label="Bán hàng POS"
          onClick={() => notifyUpcoming('Bán hàng tại quầy POS')}
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-on-primary shadow-md transition-transform active:scale-95"
        >
          <CreditCard className="h-5 w-5" />
        </button>
        <span className="mt-1 text-[11px] font-semibold text-on-surface">Bán hàng</span>
      </div>

      <button
        type="button"
        onClick={() => notifyUpcoming('Quản lý kho')}
        className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] text-on-surface-variant"
      >
        <Boxes className="h-5 w-5" />
        <span>Kho</span>
      </button>

      <button
        type="button"
        onClick={onOpenMoreMenu}
        className="flex min-h-[44px] flex-col items-center justify-center gap-1 text-[11px] text-on-surface-variant"
      >
        <MoreHorizontal className="h-5 w-5" />
        <span>Thêm</span>
      </button>
    </nav>
  );
}

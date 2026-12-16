import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { formatVnd } from '@/utils/formatters';

export function PriceDuplicateAlert({ amount, matchingProducts = [], onFocusPrice }) {
  const [expanded, setExpanded] = useState(false);

  if (!matchingProducts || matchingProducts.length === 0) {
    return null;
  }

  return (
    <div
      role="status"
      className="mt-3 rounded-xl border border-amber-300 bg-amber-50/90 p-3.5 text-amber-950"
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-body-md leading-snug">
            Đã có sản phẩm khác cùng mức giá{' '}
            <span className="font-semibold tabular-nums">{formatVnd(amount)}</span>. Khi thanh toán
            bằng QR chung, bạn có thể cần xác nhận sản phẩm đã bán.
          </p>

          <div className="flex flex-wrap items-center gap-3 text-label-sm">
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:underline"
            >
              <span>Xem danh sách sản phẩm cùng giá ({matchingProducts.length})</span>
              {expanded ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
            </button>

            {onFocusPrice && (
              <button
                type="button"
                onClick={onFocusPrice}
                className="font-medium text-amber-900 underline-offset-2 hover:underline"
              >
                Chỉnh sửa giá
              </button>
            )}

            <span className="text-amber-800/80">Bạn vẫn có thể giữ nguyên giá và lưu bình thường.</span>
          </div>

          {expanded && (
            <ul className="mt-2 space-y-1.5 rounded-lg border border-amber-200/80 bg-white/80 p-2.5">
              {matchingProducts.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 text-label-sm text-on-surface"
                >
                  <div className="min-w-0 truncate">
                    <span className="font-medium">{item.name}</span>
                    <span className="ml-1.5 text-outline">({item.sku})</span>
                  </div>
                  <span className="shrink-0 text-outline">
                    {item.categoryName || 'Chưa phân loại'}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

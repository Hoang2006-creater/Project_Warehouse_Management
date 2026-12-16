import { useEffect, useRef, useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useDebounce } from '@/hooks/useDebounce';
import { formatPriceDigits, formatVnd, parsePriceDigits } from '@/utils/formatters';
import { useSamePriceProductsQuery } from '../hooks/useProducts';
import { PriceDuplicateAlert } from './PriceDuplicateAlert';

export function QuickPriceModal({ product, loading, onClose, onSave }) {
  const inputRef = useRef(null);
  const [priceText, setPriceText] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    if (product) {
      setPriceText(formatPriceDigits(Math.round(Number(product.sellingPrice || 0))));
      setError(null);
    }
  }, [product]);

  const numericPrice = parsePriceDigits(priceText);
  const debouncedPrice = useDebounce(numericPrice, 250);
  const { data: samePriceProducts = [] } = useSamePriceProductsQuery(
    product ? debouncedPrice : NaN,
    product?.id
  );

  if (!product) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (Number.isNaN(numericPrice) || numericPrice < 0) {
      setError('Vui lòng nhập giá bán hợp lệ (không âm)');
      return;
    }
    setError(null);
    onSave(product.id, numericPrice);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="quick-price-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={loading ? undefined : onClose}
        className="fixed inset-0 bg-on-surface/45 backdrop-blur-[1px]"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="quick-price-title" className="text-headline-sm text-on-surface">
              Chỉnh giá bán nhanh
            </h3>
            <p className="mt-1 text-body-md text-on-surface-variant">
              {product.name} · <span className="tabular-nums">{product.sku}</span>
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-outline hover:bg-surface-container-low hover:text-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form className="mt-5 space-y-4" onSubmit={handleSubmit} noValidate>
          <div>
            <Label htmlFor="quick-price-input" className="mb-1.5">
              Giá bán mới (VND) <span className="text-error">*</span>
            </Label>
            <div className="relative">
              <Input
                ref={inputRef}
                id="quick-price-input"
                type="text"
                inputMode="numeric"
                value={priceText}
                onChange={(e) => {
                  setPriceText(formatPriceDigits(e.target.value));
                  if (error) setError(null);
                }}
                disabled={loading}
                hasError={Boolean(error)}
                placeholder="30.000"
                className="h-11 pr-10 text-title-md tabular-nums"
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-label-md font-semibold text-outline">
                ₫
              </span>
            </div>
            <p className="mt-1 text-label-sm text-outline">
              Giá hiện tại: <span className="tabular-nums">{formatVnd(product.sellingPrice)}</span>
            </p>
            {error && (
              <p className="mt-1 text-label-sm text-error" role="alert">
                {error}
              </p>
            )}

            <PriceDuplicateAlert
              amount={debouncedPrice}
              matchingProducts={samePriceProducts}
              onFocusPrice={() => inputRef.current?.focus()}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <Button type="button" variant="outline" disabled={loading} onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" disabled={loading}>
              {loading && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>Lưu giá mới</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

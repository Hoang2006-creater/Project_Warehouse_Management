import { useEffect, useState } from 'react';
import { Package, Pencil, X } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CATALOG_STATUS } from '@/utils/constants';
import {
  formatCatalogStatusLabel,
  formatProductTypeLabel,
  formatVietnamDateTime,
  formatVnd,
} from '@/utils/formatters';

export function ProductDetailModal({ product, onClose, onEdit }) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [product]);

  if (!product) return null;

  const isActive = product.status === CATALOG_STATUS.ACTIVE;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="product-detail-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
    >
      <div
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-on-surface/45 backdrop-blur-[1px]"
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-outline-variant/60 bg-surface-container-lowest p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-outline-variant/60 bg-surface-container-low">
              {product.imageUrl && !imgError ? (
                <img
                  src={product.imageUrl}
                  alt={product.name}
                  onError={() => setImgError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <Package className="h-7 w-7 text-outline" />
              )}
            </div>
            <div>
              <h3 id="product-detail-title" className="text-headline-sm text-on-surface">
                {product.name}
              </h3>
              <p className="mt-0.5 text-label-md tabular-nums text-outline">SKU: {product.sku}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-outline hover:bg-surface-container-low hover:text-on-surface"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <dl className="mt-5 grid grid-cols-2 gap-3 text-body-md">
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Giá bán</dt>
            <dd className="mt-0.5 text-headline-sm font-bold tabular-nums text-primary">
              {formatVnd(product.sellingPrice)}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Trạng thái</dt>
            <dd className="mt-1">
              <Badge variant={isActive ? 'primary' : 'outline'}>
                {formatCatalogStatusLabel(product.status)}
              </Badge>
            </dd>
          </div>
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Danh mục</dt>
            <dd className="mt-0.5 font-medium text-on-surface">
              {product.categoryName || 'Chưa phân loại'}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Đơn vị tính</dt>
            <dd className="mt-0.5 font-medium text-on-surface">
              {product.unitName}
              {product.unitSymbol ? ` (${product.unitSymbol})` : ''}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Loại sản phẩm</dt>
            <dd className="mt-0.5 font-medium text-on-surface">
              {formatProductTypeLabel(product.productType)}
            </dd>
          </div>
          <div className="rounded-xl bg-surface-container-low/60 p-3">
            <dt className="text-label-sm text-outline">Cập nhật gần nhất</dt>
            <dd className="mt-0.5 text-label-md tabular-nums text-on-surface">
              {formatVietnamDateTime(product.updatedAt)}
            </dd>
          </div>
        </dl>

        {product.description && (
          <div className="mt-4 rounded-xl border border-outline-variant/50 p-3.5">
            <p className="text-label-sm font-semibold text-outline">Mô tả sản phẩm</p>
            <p className="mt-1 whitespace-pre-line text-body-md text-on-surface-variant">
              {product.description}
            </p>
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <Button type="button" variant="outline" onClick={onClose}>
            Đóng
          </Button>
          <Button type="button" onClick={() => onEdit(product.id)}>
            <Pencil className="h-4 w-4" />
            <span>Chỉnh sửa sản phẩm</span>
          </Button>
        </div>
      </div>
    </div>
  );
}

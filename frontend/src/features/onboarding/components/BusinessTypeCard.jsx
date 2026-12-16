import {
  Beef,
  CakeSlice,
  Check,
  Coffee,
  CupSoda,
  Fish,
  LayoutGrid,
  Shirt,
  ShoppingBasket,
  Sparkles,
  Store,
  Utensils,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const ICON_MAP = {
  coffee: Coffee,
  utensils: Utensils,
  beef: Beef,
  'shopping-basket': ShoppingBasket,
  'cake-slice': CakeSlice,
  'cup-soda': CupSoda,
  fish: Fish,
  shirt: Shirt,
  sparkles: Sparkles,
  store: Store,
  'layout-grid': LayoutGrid,
};

export function BusinessTypeCard({ businessType, selected, onSelect, disabled = false }) {
  const Icon = ICON_MAP[businessType.icon] || Store;

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onSelect(businessType)}
      aria-pressed={selected}
      className={cn(
        'group relative flex h-full w-full flex-col items-start rounded-2xl border p-5 text-left transition-all duration-150 focus:outline-none focus:ring-2 focus:ring-primary/30',
        selected
          ? 'border-primary bg-primary-fixed/20 shadow-md ring-2 ring-primary/25'
          : 'border-outline-variant/60 bg-surface-container-lowest hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-sm',
        disabled && 'cursor-not-allowed opacity-60'
      )}
    >
      <div className="flex w-full items-start justify-between gap-3">
        <div
          className={cn(
            'flex h-12 w-12 items-center justify-center rounded-xl transition-colors',
            selected
              ? 'bg-primary text-on-primary shadow-sm'
              : 'bg-surface-container-low text-primary group-hover:bg-primary-fixed/50'
          )}
        >
          <Icon className="h-6 w-6" />
        </div>

        <span
          className={cn(
            'flex h-6 w-6 items-center justify-center rounded-full border transition-colors',
            selected
              ? 'border-primary bg-primary text-on-primary'
              : 'border-outline-variant bg-surface-container-lowest text-transparent'
          )}
        >
          <Check className="h-3.5 w-3.5" />
        </span>
      </div>

      <h3 className="mt-4 text-title-lg font-semibold text-on-surface">{businessType.name}</h3>
      <p className="mt-1.5 text-body-md text-on-surface-variant">{businessType.description}</p>
    </button>
  );
}

import { cn } from '@/lib/utils';

export function BrandLogo({
  variant = 'on-light',
  size = 'md',
  showTagline = false,
  className,
}) {
  const badgeDimensions =
    size === 'sm' ? 'h-8 w-8 rounded-lg' : size === 'lg' ? 'h-10 w-10 rounded-xl' : 'h-9 w-9 rounded-xl';

  const iconSize = size === 'sm' ? 18 : size === 'lg' ? 24 : 22;

  const badgeStyle =
    variant === 'on-dark'
      ? 'bg-surface-container-lowest shadow-sm'
      : variant === 'translucent'
        ? 'bg-on-primary/15 border border-on-primary/25 backdrop-blur-sm shadow-sm'
        : 'bg-primary shadow-sm';

  const strokePrimary = variant === 'on-dark' ? '#006948' : '#ffffff';
  const strokeAccent = variant === 'on-dark' ? '#00855d' : '#85f8c4';

  const titleColor = variant === 'on-light' ? 'text-on-surface' : 'text-on-primary';
  const taglineColor = variant === 'on-light' ? 'text-on-surface-variant' : 'text-primary-fixed';

  return (
    <div className={cn('flex items-center gap-3', className)}>
      <div className={cn('flex shrink-0 items-center justify-center', badgeDimensions, badgeStyle)}>
        <svg
          aria-hidden="true"
          fill="none"
          height={iconSize}
          viewBox="0 0 24 24"
          width={iconSize}
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M4 6.5C4 5.39543 4.89543 4.5 6 4.5H10.5C11.3284 4.5 12 5.17157 12 6V19.5C12 18.6716 11.3284 18 10.5 18H6C4.89543 18 4 17.1046 4 16V6.5Z"
            stroke={strokePrimary}
            strokeLinejoin="round"
            strokeWidth="2"
          />
          <path
            d="M20 6.5C20 5.39543 19.1046 4.5 18 4.5H13.5C12.6716 4.5 12 5.17157 12 6V19.5C12 18.6716 12.6716 18 13.5 18H18C19.1046 18 20 17.1046 20 16V6.5Z"
            stroke={strokePrimary}
            strokeLinejoin="round"
            strokeWidth="2"
          />
          <path
            d="M15 14V11M17.5 14V9"
            stroke={strokeAccent}
            strokeLinecap="round"
            strokeWidth="2"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <div
          className={cn(
            'font-bold leading-none tracking-tight',
            size === 'lg' ? 'text-display-lg-mobile' : 'text-headline-md',
            titleColor
          )}
        >
          Sổ Quầy
        </div>
        {showTagline && (
          <p className={cn('mt-1 text-label-sm', taglineColor)}>
            Bán hàng thông minh, quản lý dễ dàng
          </p>
        )}
      </div>
    </div>
  );
}

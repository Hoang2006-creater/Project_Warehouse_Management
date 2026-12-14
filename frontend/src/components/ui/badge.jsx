/* eslint-disable react-refresh/only-export-components */
import { cva } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-label-sm font-medium transition-colors',
  {
    variants: {
      variant: {
        primary: 'bg-primary-fixed/60 text-on-primary-fixed-variant',
        secondary: 'bg-secondary-fixed text-on-secondary-fixed-variant',
        tertiary: 'bg-tertiary-fixed text-on-tertiary-fixed-variant',
        outline: 'border border-outline-variant bg-surface-container-lowest text-on-surface-variant',
        error: 'bg-error-container text-on-error-container',
      },
    },
    defaultVariants: {
      variant: 'primary',
    },
  }
);

function Badge({ className, variant, ...props }) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}

export { Badge, badgeVariants };

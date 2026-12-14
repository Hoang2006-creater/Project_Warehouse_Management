import * as React from 'react';
import { cn } from '@/lib/utils';

const Input = React.forwardRef(({ className, type, hasError, ...props }, ref) => {
  return (
    <input
      type={type}
      className={cn(
        'flex h-[42px] w-full rounded-lg border bg-surface-container-lowest px-3.5 text-body-md text-on-surface transition-colors placeholder:text-outline focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-surface-container-low/70 disabled:opacity-60',
        hasError
          ? 'border-error focus:border-error focus:ring-error/20'
          : 'border-outline-variant focus:border-primary focus:ring-primary/25',
        className
      )}
      ref={ref}
      {...props}
    />
  );
});
Input.displayName = 'Input';

export { Input };

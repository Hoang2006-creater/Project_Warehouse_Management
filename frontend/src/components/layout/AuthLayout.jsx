import { cn } from '@/lib/utils';

export function AuthLayout({ brandingPanel, mobileHeader, children, variant }) {
  const isLogin = variant === 'login';

  return (
    <main className="flex min-h-screen w-full flex-col bg-surface lg:flex-row">
      {/* Desktop Left Showcase Panel */}
      <aside
        className={cn(
          'relative hidden flex-col justify-between overflow-hidden text-on-primary lg:flex',
          isLogin
            ? 'bg-gradient-to-br from-primary via-on-primary-fixed-variant to-on-primary-fixed p-10 lg:w-[45%] xl:p-12'
            : 'bg-gradient-to-br from-primary via-primary-container to-on-primary-fixed-variant p-10 lg:w-[44%] xl:p-12'
        )}
      >
        {brandingPanel}
      </aside>

      {/* Mobile Header (< lg) */}
      <div className="lg:hidden">{mobileHeader}</div>

      {/* Right / Main Form Panel */}
      <section
        className={cn(
          'flex flex-1 flex-col items-center justify-center',
          isLogin
            ? 'bg-background px-4 pb-8 lg:w-[55%] lg:bg-surface-container-low lg:p-10 xl:p-12'
            : 'bg-surface px-4 pb-8 pt-2 lg:w-[56%] lg:p-10 xl:p-14'
        )}
      >
        {children}
      </section>
    </main>
  );
}

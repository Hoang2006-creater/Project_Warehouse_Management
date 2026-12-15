import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Link2, Loader2, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { AUTH_ROUTES } from '@/utils/constants';
import { parseApiError } from '@/utils/errorUtils';
import { useGoogleLinkMutation, useGoogleLoginMutation } from '../hooks/useAuth';
import {
  clearGoogleCredentialCallback,
  ensureGoogleInitialized,
  isGoogleReady,
  markGoogleNonceConsumed,
  renderGoogleButton,
  setGoogleCredentialCallback,
} from '../services/googleIdentityService';

export function GoogleLoginButton({
  redirectTo = AUTH_ROUTES.DASHBOARD,
  disabled = false,
  onError,
}) {
  const navigate = useNavigate();
  const containerRef = useRef(null);
  const buttonHostRef = useRef(null);
  const mountedRef = useRef(true);

  const clientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();

  const [sdkStatus, setSdkStatus] = useState(() => {
    if (!clientId) return 'missing_config';
    return isGoogleReady(clientId) ? 'ready' : 'loading';
  });
  const [sdkErrorMessage, setSdkErrorMessage] = useState(
    clientId ? null : 'Đăng nhập bằng Google chưa được cấu hình (thiếu VITE_GOOGLE_CLIENT_ID).'
  );
  const [pendingLink, setPendingLink] = useState(null);
  const [linkPassword, setLinkPassword] = useState('');
  const [showLinkPassword, setShowLinkPassword] = useState(false);
  const [linkError, setLinkError] = useState(null);

  const googleLoginMutation = useGoogleLoginMutation();
  const googleLinkMutation = useGoogleLinkMutation();

  const isBusy = disabled || googleLoginMutation.isPending || googleLinkMutation.isPending;

  const googleLoginMutateRef = useRef(googleLoginMutation.mutateAsync);
  googleLoginMutateRef.current = googleLoginMutation.mutateAsync;

  const onErrorRef = useRef(onError);
  onErrorRef.current = onError;

  const redirectToRef = useRef(redirectTo);
  redirectToRef.current = redirectTo;

  const setupGoogleButton = useCallback(async () => {
    if (!clientId) {
      setSdkStatus('missing_config');
      setSdkErrorMessage('Đăng nhập bằng Google chưa được cấu hình (thiếu VITE_GOOGLE_CLIENT_ID).');
      return;
    }

    if (!isGoogleReady(clientId)) {
      setSdkStatus('loading');
      setSdkErrorMessage(null);
    }

    try {
      await ensureGoogleInitialized(clientId);
      if (!mountedRef.current) {
        return;
      }

      if (buttonHostRef.current) {
        const hostWidth = containerRef.current?.clientWidth || 360;
        renderGoogleButton(buttonHostRef.current, hostWidth);
      }

      setSdkStatus('ready');
    } catch (error) {
      if (!mountedRef.current) {
        return;
      }
      const parsed = parseApiError(
        error,
        'Không thể tải nút đăng nhập Google. Vui lòng kiểm tra kết nối mạng và thử lại.'
      );
      setSdkStatus('error');
      setSdkErrorMessage(parsed.message);
    }
  }, [clientId]);

  const handleCredentialResponse = useCallback(
    async (response) => {
      if (!response?.credential) {
        toast.info('Bạn đã hủy đăng nhập bằng Google hoặc không nhận được thông tin xác thực.');
        return;
      }

      onErrorRef.current?.(null);
      setPendingLink(null);
      setLinkError(null);
      markGoogleNonceConsumed();

      try {
        const res = await googleLoginMutateRef.current({ idToken: response.credential });
        toast.success(res.message || 'Đăng nhập bằng Google thành công');
        navigate(redirectToRef.current || AUTH_ROUTES.DASHBOARD, { replace: true });
      } catch (error) {
        const parsed = parseApiError(
          error,
          'Đăng nhập bằng Google thất bại. Vui lòng thử lại.'
        );

        if (parsed.code === 'GOOGLE_LINK_REQUIRED' && parsed.fieldErrors?.linkToken) {
          setPendingLink({
            linkToken: parsed.fieldErrors.linkToken,
            email: parsed.fieldErrors.email || '',
            message: parsed.message,
          });
          setLinkPassword('');
          setLinkError(null);
          toast.info(parsed.message);
        } else {
          onErrorRef.current?.(parsed.message);
          toast.error(parsed.message);
        }

        // Refresh one-time nonce in background for subsequent Google attempts
        setupGoogleButton();
      }
    },
    [navigate, setupGoogleButton]
  );

  // Register active credential callback without re-initializing Google SDK
  useEffect(() => {
    setGoogleCredentialCallback(handleCredentialResponse);
    return () => {
      clearGoogleCredentialCallback(handleCredentialResponse);
    };
  }, [handleCredentialResponse]);

  // Render Google button on mount (instant when singleton is already initialized)
  useEffect(() => {
    mountedRef.current = true;
    setupGoogleButton();
    return () => {
      mountedRef.current = false;
    };
  }, [setupGoogleButton]);

  const handleLinkSubmit = async (event) => {
    event.preventDefault();
    if (!pendingLink?.linkToken) {
      return;
    }
    if (!linkPassword.trim()) {
      setLinkError('Vui lòng nhập mật khẩu hiện tại của bạn');
      return;
    }

    setLinkError(null);
    try {
      const res = await googleLinkMutation.mutateAsync({
        linkToken: pendingLink.linkToken,
        password: linkPassword,
      });
      setPendingLink(null);
      setLinkPassword('');
      toast.success(res.message || 'Liên kết và đăng nhập bằng Google thành công');
      navigate(redirectToRef.current || AUTH_ROUTES.DASHBOARD, { replace: true });
    } catch (error) {
      const parsed = parseApiError(error, 'Xác thực mật khẩu thất bại. Vui lòng thử lại.');
      setLinkError(parsed.message);
      toast.error(parsed.message);
      if (parsed.code === 'GOOGLE_LINK_TOKEN_INVALID') {
        setPendingLink(null);
        setupGoogleButton();
      }
    }
  };

  const handleCancelLink = () => {
    setPendingLink(null);
    setLinkPassword('');
    setLinkError(null);
  };

  return (
    <div ref={containerRef} className="w-full space-y-3">
      {/* Reserved height container prevents layout shift while Google SDK loads */}
      <div className="relative flex min-h-[44px] w-full items-center justify-center">
        <div
          ref={buttonHostRef}
          aria-label="Tiếp tục với Google"
          className={`flex w-full justify-center transition-opacity ${
            isBusy ? 'pointer-events-none opacity-50' : ''
          } ${sdkStatus === 'ready' ? 'block' : 'hidden'}`}
        />

        {sdkStatus === 'loading' && (
          <div
            role="status"
            aria-label="Đang tải nút đăng nhập Google"
            className="flex h-[44px] w-full animate-pulse items-center justify-center gap-2.5 rounded-md border border-outline-variant/50 bg-surface-container-low/70 px-4"
          >
            <div className="h-4 w-4 rounded-full bg-outline-variant/60" />
            <div className="h-3.5 w-36 rounded bg-outline-variant/60" />
          </div>
        )}

        {(sdkStatus === 'error' || sdkStatus === 'missing_config') && (
          <div
            role="alert"
            className="flex min-h-[44px] w-full items-center justify-between gap-2 rounded-lg border border-outline-variant/60 bg-surface-container-low px-3.5 py-2 text-label-sm text-on-surface-variant"
          >
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-error" />
              <span>{sdkErrorMessage}</span>
            </div>
            {sdkStatus === 'error' && (
              <button
                type="button"
                onClick={() => setupGoogleButton()}
                className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-label-sm font-medium text-primary hover:bg-primary/10"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Thử lại
              </button>
            )}
          </div>
        )}

        {googleLoginMutation.isPending && (
          <div
            role="status"
            className="absolute inset-0 flex items-center justify-center gap-2 rounded-md bg-surface-container-lowest/90 text-body-md font-medium text-on-surface"
          >
            <Loader2 className="h-4 w-4 animate-spin text-primary" />
            <span>Đang xác thực với Google...</span>
          </div>
        )}
      </div>

      {/* Case 3: Existing email account requires password verification before linking Google */}
      {pendingLink && (
        <div
          role="region"
          aria-label="Xác thực liên kết tài khoản Google"
          className="rounded-xl border border-primary/30 bg-primary/5 p-4 text-left"
        >
          <div className="mb-3 flex items-start gap-2">
            <Link2 className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            <div className="space-y-1">
              <p className="text-label-md font-semibold text-on-surface">
                Xác thực để liên kết tài khoản Google
              </p>
              <p className="text-label-sm text-on-surface-variant">
                {pendingLink.message}
                {pendingLink.email ? ` (${pendingLink.email})` : ''}
              </p>
            </div>
          </div>

          <form className="space-y-3" onSubmit={handleLinkSubmit} noValidate>
            <div>
              <Label className="mb-1.5" htmlFor="google-link-password">
                Mật khẩu tài khoản hiện có
              </Label>
              <div className="relative">
                <Input
                  id="google-link-password"
                  type={showLinkPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu để xác nhận"
                  value={linkPassword}
                  onChange={(e) => setLinkPassword(e.target.value)}
                  disabled={googleLinkMutation.isPending}
                  hasError={Boolean(linkError)}
                  className="h-10 pr-10"
                />
                <button
                  type="button"
                  aria-label={showLinkPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  onClick={() => setShowLinkPassword((prev) => !prev)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-on-surface-variant hover:text-on-surface"
                >
                  {showLinkPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {linkError && (
                <p className="mt-1 text-label-sm text-error" role="alert">
                  {linkError}
                </p>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="submit"
                disabled={googleLinkMutation.isPending}
                className="h-10 flex-1"
              >
                {googleLinkMutation.isPending ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Đang liên kết...</span>
                  </>
                ) : (
                  <span>Xác nhận & Liên kết</span>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={googleLinkMutation.isPending}
                onClick={handleCancelLink}
                className="h-10"
              >
                Hủy
              </Button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

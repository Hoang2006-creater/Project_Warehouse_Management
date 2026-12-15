import { authApi } from '../api/authApi';

const GOOGLE_GSI_SCRIPT_URL = 'https://accounts.google.com/gsi/client';
const SDK_LOAD_TIMEOUT_MS = 12_000;
const NONCE_EXPIRY_BUFFER_MS = 15_000;

let scriptPromise = null;
let initPromise = null;
let isInitialized = false;
let initializedClientId = null;
let currentNonce = null;
let nonceExpiresAt = 0;
let nonceConsumed = false;
let activeCredentialCallback = null;

function dispatchCredentialResponse(response) {
  if (typeof activeCredentialCallback === 'function') {
    activeCredentialCallback(response);
  }
}

export function setGoogleCredentialCallback(callback) {
  activeCredentialCallback = callback;
}

export function clearGoogleCredentialCallback(callback) {
  if (activeCredentialCallback === callback) {
    activeCredentialCallback = null;
  }
}

export function markGoogleNonceConsumed() {
  nonceConsumed = true;
  currentNonce = null;
  nonceExpiresAt = 0;
}

export function disableGoogleAutoSelect() {
  try {
    window.google?.accounts?.id?.disableAutoSelect?.();
  } catch {
    // Ignore if Google SDK has not loaded yet
  }
}

export function isGoogleReady(clientId) {
  return (
    Boolean(clientId) &&
    isInitialized &&
    initializedClientId === clientId &&
    !nonceConsumed &&
    Boolean(currentNonce) &&
    Date.now() < nonceExpiresAt - NONCE_EXPIRY_BUFFER_MS &&
    Boolean(window.google?.accounts?.id)
  );
}

/**
 * Loads the Google Identity Services SDK once per application lifetime
 * using a shared Promise singleton. Never removes the script tag on unmount.
 */
export function loadGoogleIdentityScript() {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Window is not available'));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google);
  }
  if (scriptPromise) {
    return scriptPromise;
  }

  scriptPromise = new Promise((resolve, reject) => {
    let settled = false;
    const finishResolve = (google) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      resolve(google);
    };
    const finishReject = (err) => {
      if (settled) return;
      settled = true;
      clearTimeout(timeoutId);
      scriptPromise = null;
      reject(err);
    };

    const timeoutId = window.setTimeout(() => {
      if (window.google?.accounts?.id) {
        finishResolve(window.google);
      } else {
        finishReject(new Error('Tải Google Identity Services SDK quá thời gian chờ'));
      }
    }, SDK_LOAD_TIMEOUT_MS);

    const onLoad = () => {
      if (window.google?.accounts?.id) {
        finishResolve(window.google);
      } else {
        finishReject(new Error('Google Identity Services SDK không khả dụng'));
      }
    };
    const onError = () => {
      finishReject(new Error('Không thể tải Google Identity Services SDK'));
    };

    const existingScript = document.querySelector(`script[src="${GOOGLE_GSI_SCRIPT_URL}"]`);
    if (existingScript) {
      if (window.google?.accounts?.id) {
        finishResolve(window.google);
        return;
      }
      existingScript.addEventListener('load', onLoad, { once: true });
      existingScript.addEventListener('error', onError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = GOOGLE_GSI_SCRIPT_URL;
    script.async = true;
    script.defer = true;
    script.addEventListener('load', onLoad, { once: true });
    script.addEventListener('error', onError, { once: true });
    document.head.appendChild(script);
  });

  return scriptPromise;
}

/**
 * Ensures Google Identity Services is initialized once with a valid server-issued
 * one-time nonce. Deduplicates concurrent calls (including React StrictMode double-mounts
 * and rapid Login <-> Register navigation).
 */
export function ensureGoogleInitialized(clientId) {
  if (!clientId) {
    return Promise.reject(
      new Error('Đăng nhập bằng Google chưa được cấu hình (thiếu VITE_GOOGLE_CLIENT_ID).')
    );
  }

  if (isGoogleReady(clientId)) {
    return Promise.resolve(window.google);
  }

  if (initPromise && initializedClientId === clientId) {
    return initPromise;
  }

  initializedClientId = clientId;
  initPromise = Promise.all([loadGoogleIdentityScript(), authApi.getGoogleNonce()])
    .then(([google, nonceRes]) => {
      const nonce = nonceRes?.data?.nonce;
      const expiresInSec = Number(nonceRes?.data?.expiresIn || 300);

      if (!nonce) {
        throw new Error('Không thể khởi tạo phiên xác thực Google từ máy chủ.');
      }

      google.accounts.id.initialize({
        client_id: clientId,
        nonce,
        callback: dispatchCredentialResponse,
        ux_mode: 'popup',
        cancel_on_tap_outside: true,
        auto_select: false,
      });

      isInitialized = true;
      currentNonce = nonce;
      nonceExpiresAt = Date.now() + expiresInSec * 1000;
      nonceConsumed = false;
      return google;
    })
    .finally(() => {
      initPromise = null;
    });

  return initPromise;
}

/**
 * Renders the official Google Identity Services button into the target element.
 * Separated from initialize() so route transitions never re-initialize GIS.
 */
export function renderGoogleButton(hostElement, width = 360) {
  if (!hostElement || !window.google?.accounts?.id) {
    return;
  }
  const clampedWidth = Math.max(240, Math.min(400, Math.floor(width)));
  hostElement.innerHTML = '';
  window.google.accounts.id.renderButton(hostElement, {
    type: 'standard',
    theme: 'outline',
    size: 'large',
    text: 'continue_with',
    shape: 'rectangular',
    logo_alignment: 'left',
    locale: 'vi',
    width: clampedWidth,
  });
}

/**
 * Resets module singleton state (used exclusively in automated tests).
 */
export function __resetGoogleIdentityServiceForTests() {
  scriptPromise = null;
  initPromise = null;
  isInitialized = false;
  initializedClientId = null;
  currentNonce = null;
  nonceExpiresAt = 0;
  nonceConsumed = false;
  activeCredentialCallback = null;
}

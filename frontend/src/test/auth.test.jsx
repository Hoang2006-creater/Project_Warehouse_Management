import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { authApi } from '@/features/auth/api/authApi';
import { __resetGoogleIdentityServiceForTests } from '@/features/auth/services/googleIdentityService';
import { useAuthStore } from '@/features/auth/store/authStore';
import { inventoryApi } from '@/features/inventory/api/inventoryApi';
import { onboardingApi } from '@/features/onboarding/api/onboardingApi';
import { paymentApi } from '@/features/payments/api/paymentApi';
import { orderApi } from '@/features/pos/api/orderApi';
import { useSessionRestore } from '@/hooks/useSessionRestore';
import { AppRouter } from '@/routes/AppRouter';

vi.mock('@/features/auth/api/authApi', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    getGoogleNonce: vi.fn(),
    googleLogin: vi.fn(),
    googleLink: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
    me: vi.fn(),
  },
}));

vi.mock('@/features/onboarding/api/onboardingApi', () => ({
  onboardingApi: {
    getStatus: vi.fn(),
    saveStore: vi.fn(),
    saveBusinessType: vi.fn(),
    saveCategories: vi.fn(),
    complete: vi.fn(),
    getBusinessTypes: vi.fn(),
    getSuggestedCategories: vi.fn(),
  },
}));

vi.mock('@/features/inventory/api/inventoryApi', () => ({
  inventoryApi: {
    listInventory: vi.fn(),
    getInventoryById: vi.fn(),
    getSummary: vi.fn(),
    getLowStock: vi.fn(),
    getInventoryMovements: vi.fn(),
    listReceipts: vi.fn(),
    getReceiptById: vi.fn(),
    createReceipt: vi.fn(),
    updateReceipt: vi.fn(),
    confirmReceipt: vi.fn(),
    cancelReceipt: vi.fn(),
    listMovements: vi.fn(),
    getMovementById: vi.fn(),
  },
}));

vi.mock('@/features/pos/api/orderApi', () => ({
  orderApi: { list: vi.fn(), getById: vi.fn(), getSummary: vi.fn(), create: vi.fn() },
}));

vi.mock('@/features/payments/api/paymentApi', () => ({
  paymentApi: {
    getQrConfig: vi.fn(),
    upsertQrConfig: vi.fn(),
    listTransactions: vi.fn(),
    simulateTransaction: vi.fn(),
    getSuggestions: vi.fn(),
    matchAmount: vi.fn(),
    confirmTransaction: vi.fn(),
    ignoreTransaction: vi.fn(),
  },
}));

const sampleUser = {
  id: 1,
  fullName: 'Vũ Đức Huy Hoàng',
  email: 'hoang@example.com',
  phone: '0987654321',
  avatarUrl: null,
  role: 'OWNER',
  status: 'ACTIVE',
  createdAt: '2026-12-14T10:00:00Z',
  lastLoginAt: '2026-12-14T10:05:00Z',
};

function SessionRestoreRouter() {
  useSessionRestore();
  return <AppRouter />;
}

function renderWithRouter(initialEntries, withSessionRestore = false) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        {withSessionRestore ? <SessionRestoreRouter /> : <AppRouter />}
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Sổ Quầy Authentication & Routing (JSX)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    __resetGoogleIdentityServiceForTests();
    vi.stubEnv('VITE_GOOGLE_CLIENT_ID', 'test-google-client-id.apps.googleusercontent.com');
    vi.mocked(authApi.getGoogleNonce).mockResolvedValue({
      success: true,
      message: 'OK',
      data: { nonce: 'test-one-time-nonce', expiresIn: 300 },
    });
    vi.mocked(onboardingApi.getStatus).mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        hasStore: true,
        onboardingCompleted: true,
        currentStep: 'COMPLETED',
        store: {
          id: 1,
          name: 'Cà phê Mộc',
          businessType: { id: 1, code: 'COFFEE', name: 'Cà phê và đồ uống' },
          onboardingCompleted: true,
        },
        categoryCount: 2,
        productCount: 3,
      },
    });
    vi.mocked(inventoryApi.getSummary).mockResolvedValue({
      success: true,
      message: 'OK',
      data: {
        totalItems: 0,
        productCount: 0,
        ingredientCount: 0,
        totalInventoryValue: 0,
        inStockCount: 0,
        lowStockCount: 0,
        outOfStockCount: 0,
      },
    });
    vi.mocked(inventoryApi.getLowStock).mockResolvedValue({
      success: true,
      message: 'OK',
      data: [],
    });
    vi.mocked(orderApi.getSummary).mockResolvedValue({
      success: true,
      data: { todayOrderCount: 0, todayRevenue: 0, todayCost: 0, todayGrossProfit: 0, totalOrderCount: 0, totalRevenue: 0, totalGrossProfit: 0 },
    });
    vi.mocked(paymentApi.listTransactions).mockResolvedValue({
      success: true,
      data: { page: { items: [] }, pendingCount: 0, confirmedCount: 0, ignoredCount: 0 },
    });
    window.google = {
      accounts: {
        id: {
          initialize: vi.fn(),
          disableAutoSelect: vi.fn(),
          renderButton: vi.fn((el) => {
            if (el) {
              el.innerHTML = '<button type="button">Tiếp tục với Google</button>';
            }
          }),
        },
      },
    };
    useAuthStore.setState({
      accessToken: null,
      user: null,
      isAuthenticated: false,
      isAuthInitialized: true,
      isLoggingOut: false,
      sessionEpoch: 0,
    });
  });

  it('validates Login form fields in Vietnamese', async () => {
    const user = userEvent.setup();
    renderWithRouter(['/login']);

    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByText('Vui lòng nhập email')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập mật khẩu')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Email'), 'khong-hop-le');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));
    expect(await screen.findByText('Email không đúng định dạng')).toBeInTheDocument();
  });

  it('toggles password visibility on Login form', async () => {
    const user = userEvent.setup();
    renderWithRouter(['/login']);

    const passwordInput = screen.getByLabelText('Mật khẩu');
    expect(passwordInput).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Hiện mật khẩu' }));
    expect(passwordInput).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Ẩn mật khẩu' }));
    expect(passwordInput).toHaveAttribute('type', 'password');
  });

  it('shows backend error message when Login fails', async () => {
    const user = userEvent.setup();
    const axiosError = new AxiosError(
      'Unauthorized',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 401,
        statusText: 'Unauthorized',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: {
          success: false,
          code: 'INVALID_CREDENTIALS',
          message: 'Email hoặc mật khẩu không chính xác',
        },
      }
    );
    vi.mocked(authApi.login).mockRejectedValueOnce(axiosError);

    renderWithRouter(['/login']);

    await user.type(screen.getByLabelText('Email'), 'hoang@example.com');
    await user.type(screen.getByLabelText('Mật khẩu'), 'WrongPassword123!');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    expect(await screen.findByText('Email hoặc mật khẩu không chính xác')).toBeInTheDocument();
  });

  it('shows loading state while logging in and navigates to Dashboard on success', async () => {
    const user = userEvent.setup();
    let resolveLogin;

    vi.mocked(authApi.login).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLogin = resolve;
        })
    );
    vi.mocked(authApi.me).mockResolvedValue({
      success: true,
      message: 'OK',
      data: sampleUser,
      timestamp: '2026-12-14T10:00:00+07:00',
    });

    renderWithRouter(['/login']);

    await user.type(screen.getByLabelText('Email'), 'hoang@example.com');
    await user.type(screen.getByLabelText('Mật khẩu'), 'ExamplePassword123!');
    await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

    const loadingBtn = await screen.findByRole('button', { name: /Đang đăng nhập/i });
    expect(loadingBtn).toBeDisabled();

    resolveLogin({
      success: true,
      message: 'Đăng nhập thành công',
      data: {
        accessToken: 'valid-jwt-token',
        tokenType: 'Bearer',
        expiresIn: 900,
        user: sampleUser,
      },
      timestamp: '2026-12-14T10:00:00+07:00',
    });

    const nameMatches = await screen.findAllByText(/Vũ Đức Huy Hoàng/i);
    expect(nameMatches.length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('hoang@example.com')).toBeInTheDocument();
  });

  it('validates Register form fields including password match and length', async () => {
    const user = userEvent.setup();
    renderWithRouter(['/register']);

    await user.click(screen.getByRole('button', { name: /Tạo tài khoản/i }));

    expect(await screen.findByText('Vui lòng nhập họ và tên')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập email')).toBeInTheDocument();
    expect(screen.getByText('Vui lòng nhập mật khẩu')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Họ và tên/i), 'Vũ Đức Huy Hoàng');
    await user.type(screen.getByLabelText(/^Email/i), 'hoang@example.com');
    await user.type(screen.getByLabelText(/^Mật khẩu/i), 'short');
    await user.type(screen.getByLabelText(/Xác nhận mật khẩu/i), 'different');
    await user.click(screen.getByRole('button', { name: /Tạo tài khoản/i }));

    expect(await screen.findByText('Mật khẩu phải có ít nhất 8 ký tự')).toBeInTheDocument();
    expect(screen.getByText('Mật khẩu xác nhận không khớp')).toBeInTheDocument();
  });

  it('redirects unauthenticated users from ProtectedRoute (/dashboard) to /login', async () => {
    renderWithRouter(['/dashboard']);
    expect(await screen.findByText('Đăng nhập vào Sổ Quầy')).toBeInTheDocument();
  });

  it('logs out user and redirects back to /login', async () => {
    const user = userEvent.setup();
    useAuthStore.setState({
      accessToken: 'active-token',
      user: sampleUser,
      isAuthenticated: true,
      isAuthInitialized: true,
    });
    vi.mocked(authApi.me).mockResolvedValue({
      success: true,
      message: 'OK',
      data: sampleUser,
      timestamp: '2026-12-14T10:00:00+07:00',
    });
    vi.mocked(authApi.logout).mockResolvedValueOnce({
      success: true,
      message: 'Đăng xuất thành công',
      timestamp: '2026-12-14T10:05:00+07:00',
    });

    renderWithRouter(['/dashboard']);

    expect(await screen.findByText('hoang@example.com')).toBeInTheDocument();

    const logoutButtons = screen.getAllByRole('button', { name: /Đăng xuất/i });
    await user.click(logoutButtons[0]);

    expect(await screen.findByText('Đăng nhập vào Sổ Quầy')).toBeInTheDocument();
    expect(useAuthStore.getState().isAuthenticated).toBe(false);
    expect(useAuthStore.getState().accessToken).toBeNull();
  });

  it('restores authenticated session via refresh cookie on page reload before showing Dashboard', async () => {
    useAuthStore.setState({
      accessToken: null,
      user: null,
      isAuthenticated: false,
      isAuthInitialized: false,
    });

    vi.mocked(authApi.refresh).mockResolvedValueOnce({
      success: true,
      message: 'Làm mới phiên đăng nhập thành công',
      data: {
        accessToken: 'restored-token',
        tokenType: 'Bearer',
        expiresIn: 900,
        user: sampleUser,
      },
      timestamp: '2026-12-14T10:10:00+07:00',
    });
    vi.mocked(authApi.me).mockResolvedValue({
      success: true,
      message: 'OK',
      data: sampleUser,
      timestamp: '2026-12-14T10:10:00+07:00',
    });

    renderWithRouter(['/dashboard'], true);

    await waitFor(() => {
      expect(screen.getByText('hoang@example.com')).toBeInTheDocument();
    });
    expect(useAuthStore.getState().accessToken).toBe('restored-token');
  });

  it('initializes Google Identity Services with server nonce and navigates to Dashboard on Google login success', async () => {
    vi.mocked(authApi.googleLogin).mockResolvedValueOnce({
      success: true,
      message: 'Đăng nhập bằng Google thành công',
      data: {
        accessToken: 'google-session-jwt',
        tokenType: 'Bearer',
        expiresIn: 900,
        user: sampleUser,
      },
    });
    vi.mocked(authApi.me).mockResolvedValue({
      success: true,
      message: 'OK',
      data: sampleUser,
    });

    renderWithRouter(['/login']);

    await waitFor(() => {
      expect(window.google.accounts.id.initialize).toHaveBeenCalledWith(
        expect.objectContaining({
          client_id: 'test-google-client-id.apps.googleusercontent.com',
          nonce: 'test-one-time-nonce',
        })
      );
    });

    const { callback } = window.google.accounts.id.initialize.mock.calls[0][0];
    await act(async () => {
      await callback({ credential: 'mock-google-id-token' });
    });

    await waitFor(() => {
      expect(screen.getByText('hoang@example.com')).toBeInTheDocument();
    });
    expect(useAuthStore.getState().accessToken).toBe('google-session-jwt');
    expect(localStorage.getItem('googleIdToken')).toBeNull();
  });

  it('prompts for password verification when Google login hits GOOGLE_LINK_REQUIRED and completes linking', async () => {
    const user = userEvent.setup();
    const conflictError = new AxiosError(
      'Conflict',
      'ERR_BAD_REQUEST',
      undefined,
      undefined,
      {
        status: 409,
        statusText: 'Conflict',
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: {
          success: false,
          code: 'GOOGLE_LINK_REQUIRED',
          message: 'Email này đã được đăng ký bằng mật khẩu.',
          errors: {
            linkToken: 'one-time-link-token',
            email: 'hoang@example.com',
          },
        },
      }
    );

    vi.mocked(authApi.googleLogin).mockRejectedValueOnce(conflictError);
    vi.mocked(authApi.googleLink).mockResolvedValueOnce({
      success: true,
      message: 'Liên kết và đăng nhập bằng Google thành công',
      data: {
        accessToken: 'linked-jwt-token',
        tokenType: 'Bearer',
        expiresIn: 900,
        user: sampleUser,
      },
    });
    vi.mocked(authApi.me).mockResolvedValue({
      success: true,
      message: 'OK',
      data: sampleUser,
    });

    renderWithRouter(['/login']);

    await waitFor(() => {
      expect(window.google.accounts.id.initialize).toHaveBeenCalled();
    });

    const { callback } = window.google.accounts.id.initialize.mock.calls[0][0];
    await act(async () => {
      await callback({ credential: 'mock-google-id-token-existing-email' });
    });

    expect(await screen.findByText('Xác thực để liên kết tài khoản Google')).toBeInTheDocument();

    await user.type(screen.getByLabelText('Mật khẩu tài khoản hiện có'), 'ExistingPass123!');
    await user.click(screen.getByRole('button', { name: /Xác nhận & Liên kết/i }));

    await waitFor(() => {
      expect(screen.getByText('hoang@example.com')).toBeInTheDocument();
    });
    expect(authApi.googleLink).toHaveBeenCalledWith({
      linkToken: 'one-time-link-token',
      password: 'ExistingPass123!',
    });
    expect(useAuthStore.getState().accessToken).toBe('linked-jwt-token');
  });

  it('calls google.accounts.id.initialize() only ONCE across 5 Login -> Register -> Login transitions', async () => {
    const user = userEvent.setup();
    renderWithRouter(['/login']);

    await waitFor(() => {
      expect(window.google.accounts.id.initialize).toHaveBeenCalledTimes(1);
    });

    for (let i = 0; i < 5; i += 1) {
      await user.click(screen.getByRole('link', { name: /Đăng ký miễn phí/i }));
      expect(await screen.findByText('Tạo tài khoản Sổ Quầy')).toBeInTheDocument();
      await user.click(screen.getByRole('link', { name: /^Đăng nhập$/i }));
      expect(await screen.findByText('Đăng nhập vào Sổ Quầy')).toBeInTheDocument();
    }

    expect(window.google.accounts.id.initialize).toHaveBeenCalledTimes(1);
    expect(authApi.getGoogleNonce).toHaveBeenCalledTimes(1);
    expect(authApi.refresh).not.toHaveBeenCalled();
    expect(window.google.accounts.id.renderButton.mock.calls.length).toBeGreaterThanOrEqual(11);
  });

  it('keeps Google SDK initialized once and avoids redundant /me or /refresh across 5 Login -> Dashboard -> Logout cycles', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.login).mockResolvedValue({
      success: true,
      message: 'Đăng nhập thành công',
      data: {
        accessToken: 'jwt-token',
        tokenType: 'Bearer',
        expiresIn: 900,
        user: sampleUser,
      },
    });
    vi.mocked(authApi.logout).mockResolvedValue({
      success: true,
      message: 'Đăng xuất thành công',
    });

    renderWithRouter(['/login']);

    await waitFor(() => {
      expect(window.google.accounts.id.initialize).toHaveBeenCalledTimes(1);
    });

    for (let i = 0; i < 5; i += 1) {
      const emailInput = await screen.findByLabelText('Email');
      const passwordInput = screen.getByLabelText('Mật khẩu');
      await user.clear(emailInput);
      await user.type(emailInput, 'hoang@example.com');
      await user.clear(passwordInput);
      await user.type(passwordInput, 'ExamplePassword123!');
      await user.click(screen.getByRole('button', { name: 'Đăng nhập' }));

      expect(await screen.findByText('hoang@example.com')).toBeInTheDocument();

      const logoutButtons = screen.getAllByRole('button', { name: /Đăng xuất/i });
      await user.click(logoutButtons[0]);

      expect(await screen.findByText('Đăng nhập vào Sổ Quầy')).toBeInTheDocument();
    }

    expect(window.google.accounts.id.initialize).toHaveBeenCalledTimes(1);
    expect(window.google.accounts.id.disableAutoSelect).toHaveBeenCalledTimes(5);
    expect(authApi.me).not.toHaveBeenCalled();
    expect(authApi.refresh).not.toHaveBeenCalled();
  }, 15_000);

  it('shows non-blocking skeleton while Google SDK loads and allows retry when loading fails', async () => {
    const user = userEvent.setup();
    vi.mocked(authApi.getGoogleNonce)
      .mockRejectedValueOnce(new Error('Network error'))
      .mockResolvedValueOnce({
        success: true,
        message: 'OK',
        data: { nonce: 'recovered-nonce', expiresIn: 300 },
      });

    renderWithRouter(['/login']);

    // Email & password form is immediately usable even while Google fails/loads
    expect(screen.getByLabelText('Email')).toBeEnabled();
    expect(screen.getByLabelText('Mật khẩu')).toBeEnabled();

    const retryBtn = await screen.findByRole('button', { name: /Thử lại/i });
    await user.click(retryBtn);

    await waitFor(() => {
      expect(window.google.accounts.id.initialize).toHaveBeenCalledTimes(1);
    });
  });
});

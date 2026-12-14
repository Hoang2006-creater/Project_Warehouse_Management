import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AxiosError, AxiosHeaders } from 'axios';
import { authApi } from '@/features/auth/api/authApi';
import { useAuthStore } from '@/features/auth/store/authStore';
import { useSessionRestore } from '@/hooks/useSessionRestore';
import { AppRouter } from '@/routes/AppRouter';

vi.mock('@/features/auth/api/authApi', () => ({
  authApi: {
    login: vi.fn(),
    register: vi.fn(),
    refresh: vi.fn(),
    logout: vi.fn(),
    me: vi.fn(),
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
    useAuthStore.setState({
      accessToken: null,
      user: null,
      isAuthenticated: false,
      isAuthInitialized: true,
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
});

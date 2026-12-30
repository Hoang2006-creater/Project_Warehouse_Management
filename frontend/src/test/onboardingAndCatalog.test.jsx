import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '@/features/auth/api/authApi';
import { useAuthStore } from '@/features/auth/store/authStore';
import { inventoryApi } from '@/features/inventory/api/inventoryApi';
import { onboardingApi } from '@/features/onboarding/api/onboardingApi';
import { paymentApi } from '@/features/payments/api/paymentApi';
import { orderApi } from '@/features/pos/api/orderApi';
import { categoryApi } from '@/features/products/api/categoryApi';
import { productApi } from '@/features/products/api/productApi';
import { unitApi } from '@/features/products/api/unitApi';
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

vi.mock('@/features/products/api/productApi', () => ({
  productApi: {
    list: vi.fn(),
    getById: vi.fn(),
    findByPrice: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updatePrice: vi.fn(),
    updateStatus: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('@/features/products/api/categoryApi', () => ({
  categoryApi: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    remove: vi.fn(),
  },
}));

vi.mock('@/features/products/api/unitApi', () => ({
  unitApi: {
    list: vi.fn(),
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
  fullName: 'Nguyễn Văn A',
  email: 'owner.a@example.com',
  role: 'OWNER',
  status: 'ACTIVE',
};

const completedStatus = {
  hasStore: true,
  onboardingCompleted: true,
  currentStep: 'COMPLETED',
  store: {
    id: 10,
    name: 'Cà phê Mộc',
    businessType: { id: 1, code: 'COFFEE', name: 'Cà phê và đồ uống' },
    onboardingCompleted: true,
  },
  categoryCount: 2,
  productCount: 3,
};

function renderApp(initialEntries) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={initialEntries}>
        <AppRouter />
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('Sổ Quầy T03 — Onboarding, Categories & Products (JSX)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthStore.setState({
      accessToken: 'valid-jwt',
      user: sampleUser,
      isAuthenticated: true,
      isAuthInitialized: true,
      isLoggingOut: false,
      sessionEpoch: 0,
    });
    vi.mocked(authApi.me).mockResolvedValue({ success: true, data: sampleUser });
    vi.mocked(unitApi.list).mockResolvedValue({
      success: true,
      data: [
        { id: 1, code: 'LY', name: 'Ly', symbol: 'ly', unitType: 'COUNT' },
        { id: 14, code: 'KILOGRAM', name: 'Kilogram', symbol: 'kg', unitType: 'WEIGHT' },
      ],
    });
    vi.mocked(categoryApi.list).mockResolvedValue({
      success: true,
      data: [
        { id: 101, name: 'Cà phê', sortOrder: 1, status: 'ACTIVE', productCount: 3 },
        { id: 102, name: 'Trà', sortOrder: 2, status: 'ACTIVE', productCount: 0 },
      ],
    });
    vi.mocked(inventoryApi.getSummary).mockResolvedValue({
      success: true,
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
  });

  it('redirects un-onboarded owner from /dashboard to /onboarding/store and completes 3-step onboarding', async () => {
    const user = userEvent.setup();
    vi.mocked(onboardingApi.getStatus).mockResolvedValueOnce({
      success: true,
      data: {
        hasStore: false,
        onboardingCompleted: false,
        currentStep: 'STORE_INFO',
        store: null,
        categoryCount: 0,
        productCount: 0,
      },
    });
    vi.mocked(onboardingApi.saveStore).mockResolvedValueOnce({
      success: true,
      data: {
        hasStore: true,
        onboardingCompleted: false,
        currentStep: 'BUSINESS_TYPE',
        store: { id: 10, name: 'Cà phê Mộc', businessType: null, onboardingCompleted: false },
        categoryCount: 0,
        productCount: 0,
      },
    });
    vi.mocked(onboardingApi.getBusinessTypes).mockResolvedValue({
      success: true,
      data: [
        {
          id: 1,
          code: 'COFFEE',
          name: 'Cà phê và đồ uống',
          description: 'Quán cà phê và đồ uống pha chế',
          icon: 'coffee',
        },
      ],
    });
    vi.mocked(onboardingApi.getSuggestedCategories).mockResolvedValue({
      success: true,
      data: [
        { name: 'Cà phê', description: 'Cà phê truyền thống', sortOrder: 1 },
        { name: 'Trà', description: 'Trà trái cây', sortOrder: 2 },
      ],
    });
    vi.mocked(onboardingApi.saveBusinessType).mockResolvedValueOnce({
      success: true,
      data: {
        hasStore: true,
        onboardingCompleted: false,
        currentStep: 'CATEGORIES',
        store: {
          id: 10,
          name: 'Cà phê Mộc',
          businessType: { id: 1, code: 'COFFEE', name: 'Cà phê và đồ uống' },
          onboardingCompleted: false,
        },
        categoryCount: 0,
        productCount: 0,
      },
    });
    vi.mocked(onboardingApi.saveCategories).mockResolvedValueOnce({
      success: true,
      data: {
        hasStore: true,
        onboardingCompleted: false,
        currentStep: 'CATEGORIES',
        store: {
          id: 10,
          name: 'Cà phê Mộc',
          businessType: { id: 1, code: 'COFFEE', name: 'Cà phê và đồ uống' },
          onboardingCompleted: false,
        },
        categoryCount: 2,
        productCount: 0,
      },
    });
    vi.mocked(onboardingApi.complete).mockResolvedValueOnce({
      success: true,
      data: { ...completedStatus, productCount: 0 },
    });

    renderApp(['/dashboard']);

    // Step 1: Store Setup validation & submit
    expect(await screen.findByText('Thiết lập thông tin cửa hàng')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tiếp tục/i }));
    expect(await screen.findByText('Tên cửa hàng phải có ít nhất 2 ký tự')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Tên cửa hàng/i), 'Cà phê Mộc');
    await user.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Step 2: Business Type
    expect(await screen.findByText('Chọn loại hình kinh doanh của cửa hàng')).toBeInTheDocument();
    await user.click(await screen.findByText('Cà phê và đồ uống'));
    await user.click(screen.getByRole('button', { name: /Tiếp tục/i }));

    // Step 3: Suggested Categories & Complete
    expect(await screen.findByText('Khởi tạo danh mục sản phẩm')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Hoàn tất/i }));

    // Arrives at Dashboard showing real store name & Empty State CTA
    expect(await screen.findByText(/Bắt đầu xây dựng bảng giá cho Cà phê Mộc/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Thêm sản phẩm đầu tiên/i })).toBeInTheDocument();
  });

  it('shows non-blocking duplicate price alert on /products/create and still allows saving', async () => {
    const user = userEvent.setup();
    vi.mocked(onboardingApi.getStatus).mockResolvedValue({ success: true, data: completedStatus });
    vi.mocked(productApi.findByPrice).mockResolvedValue({
      success: true,
      data: [
        {
          id: 201,
          sku: 'BX-123456',
          name: 'Bạc xỉu',
          categoryName: 'Cà phê',
          sellingPrice: 30000,
        },
      ],
    });
    vi.mocked(productApi.create).mockResolvedValueOnce({
      success: true,
      data: { id: 202, name: 'Cà phê sữa', sellingPrice: 30000 },
    });
    vi.mocked(productApi.list).mockResolvedValue({
      success: true,
      data: {
        page: { items: [], page: 0, size: 10, totalElements: 0, totalPages: 0, hasNext: false, hasPrevious: false },
        totalProducts: 0,
        activeProducts: 0,
        inactiveProducts: 0,
      },
    });

    renderApp(['/products/create']);

    expect(await screen.findByText('Thêm sản phẩm mới')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/Tên sản phẩm/i), 'Cà phê sữa');
    await user.selectOptions(screen.getByLabelText(/Đơn vị tính/i), '1');
    await user.type(screen.getByLabelText(/Giá bán tại quầy/i), '30000');

    expect(
      await screen.findByText(/Đã có sản phẩm khác cùng mức giá/i)
    ).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Lưu sản phẩm/i }));

    await waitFor(() => {
      expect(productApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Cà phê sữa',
          unitId: 1,
          sellingPrice: 30000,
        })
      );
    });
  });

  it('renders products list with search, filtering, and quick price update', async () => {
    const user = userEvent.setup();
    vi.mocked(onboardingApi.getStatus).mockResolvedValue({ success: true, data: completedStatus });
    vi.mocked(productApi.list).mockResolvedValue({
      success: true,
      data: {
        page: {
          items: [
            {
              id: 201,
              sku: 'CFD-01',
              name: 'Cà phê đen',
              categoryName: 'Cà phê',
              unitName: 'Ly',
              sellingPrice: 25000,
              productType: 'MADE_TO_ORDER',
              status: 'ACTIVE',
            },
          ],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false,
        },
        totalProducts: 1,
        activeProducts: 1,
        inactiveProducts: 0,
      },
    });
    vi.mocked(productApi.findByPrice).mockResolvedValue({ success: true, data: [] });
    vi.mocked(productApi.updatePrice).mockResolvedValueOnce({
      success: true,
      data: { id: 201, sellingPrice: 28000 },
    });

    renderApp(['/products']);

    expect(await screen.findByText('Cà phê đen')).toBeInTheDocument();
    expect(screen.getByText('25.000 ₫')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Chỉnh giá nhanh Cà phê đen/i }));
    const quickInput = await screen.findByLabelText(/Giá bán mới/i);
    await user.clear(quickInput);
    await user.type(quickInput, '28000');
    await user.click(screen.getByRole('button', { name: /Lưu giá mới/i }));

    await waitFor(() => {
      expect(productApi.updatePrice).toHaveBeenCalledWith(201, 28000);
    });
  });

  it('creates a category on /categories and prevents deleting a category that still has products', async () => {
    const user = userEvent.setup();
    vi.mocked(onboardingApi.getStatus).mockResolvedValue({ success: true, data: completedStatus });
    vi.mocked(categoryApi.create).mockResolvedValueOnce({
      success: true,
      data: { id: 103, name: 'Đá xay', sortOrder: 3, status: 'ACTIVE', productCount: 0 },
    });

    renderApp(['/categories']);

    expect(await screen.findByText('Quản lý danh mục sản phẩm')).toBeInTheDocument();
    expect(await screen.findByText('Cà phê')).toBeInTheDocument();

    // Clicking delete on category with productCount = 3 does NOT open confirm dialog or call API
    await user.click(screen.getByRole('button', { name: 'Xóa Cà phê' }));
    expect(categoryApi.remove).not.toHaveBeenCalled();

    // Create new category
    await user.type(screen.getByLabelText(/Tên danh mục/i), 'Đá xay');
    await user.click(screen.getByRole('button', { name: /Lưu danh mục/i }));

    await waitFor(() => {
      expect(categoryApi.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Đá xay' })
      );
    });
  });
});

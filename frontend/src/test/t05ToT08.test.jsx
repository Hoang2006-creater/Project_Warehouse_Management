import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { authApi } from '@/features/auth/api/authApi';
import { useAuthStore } from '@/features/auth/store/authStore';
import { ingredientApi } from '@/features/ingredients/api/ingredientApi';
import { inventoryApi } from '@/features/inventory/api/inventoryApi';
import { onboardingApi } from '@/features/onboarding/api/onboardingApi';
import { paymentApi } from '@/features/payments/api/paymentApi';
import { orderApi } from '@/features/pos/api/orderApi';
import { categoryApi } from '@/features/products/api/categoryApi';
import { productApi } from '@/features/products/api/productApi';
import { unitApi } from '@/features/products/api/unitApi';
import { recipeApi } from '@/features/recipes/api/recipeApi';
import { AppRouter } from '@/routes/AppRouter';

vi.mock('@/features/auth/api/authApi', () => ({
  authApi: { me: vi.fn(), logout: vi.fn(), refresh: vi.fn() },
}));
vi.mock('@/features/onboarding/api/onboardingApi', () => ({
  onboardingApi: { getStatus: vi.fn() },
}));
vi.mock('@/features/products/api/unitApi', () => ({
  unitApi: { list: vi.fn() },
}));
vi.mock('@/features/products/api/categoryApi', () => ({
  categoryApi: { list: vi.fn() },
}));
vi.mock('@/features/products/api/productApi', () => ({
  productApi: { list: vi.fn() },
}));
vi.mock('@/features/ingredients/api/ingredientApi', () => ({
  ingredientApi: { list: vi.fn() },
}));
vi.mock('@/features/inventory/api/inventoryApi', () => ({
  inventoryApi: {
    listUnitConversions: vi.fn(),
    listStockIssues: vi.fn(),
    createStockIssue: vi.fn(),
    confirmStockIssue: vi.fn(),
    cancelStockIssue: vi.fn(),
    getSummary: vi.fn(),
    getLowStock: vi.fn(),
  },
}));
vi.mock('@/features/recipes/api/recipeApi', () => ({
  recipeApi: { list: vi.fn(), getByProduct: vi.fn(), upsert: vi.fn(), remove: vi.fn() },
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

const sampleUser = { id: 1, fullName: 'Nguyễn Văn A', email: 'a@example.com', role: 'OWNER', status: 'ACTIVE' };
const completedStatus = {
  hasStore: true,
  onboardingCompleted: true,
  currentStep: 'COMPLETED',
  store: { id: 10, name: 'Cà phê Mộc', businessType: { id: 1, code: 'COFFEE', name: 'Cà phê' }, onboardingCompleted: true },
  categoryCount: 1,
  productCount: 2,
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

describe('Sổ Quầy T05–T08 — Recipes, Stock Issues, Common QR Reconciliation & POS (JSX)', () => {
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
    vi.mocked(onboardingApi.getStatus).mockResolvedValue({ success: true, data: completedStatus });
    vi.mocked(unitApi.list).mockResolvedValue({
      success: true,
      data: [{ id: 13, code: 'GRAM', name: 'Gram', symbol: 'g', unitType: 'WEIGHT' }],
    });
    vi.mocked(categoryApi.list).mockResolvedValue({ success: true, data: [] });
    vi.mocked(inventoryApi.listUnitConversions).mockResolvedValue({ success: true, data: [] });
  });

  it('T05: renders /recipes, adds ingredient quantity, and saves recipe BOM', async () => {
    const user = userEvent.setup();
    vi.mocked(recipeApi.list).mockResolvedValue({
      success: true,
      data: [
        {
          productId: 201,
          productSku: 'CFS-01',
          productName: 'Cà phê sữa',
          unitName: 'Ly',
          sellingPrice: 30000,
          status: 'ACTIVE',
          ingredientCount: 0,
          estimatedUnitCost: 0,
          estimatedGrossProfit: 30000,
          estimatedMarginPercent: 100,
          items: [],
        },
      ],
    });
    vi.mocked(ingredientApi.list).mockResolvedValue({
      success: true,
      data: {
        page: {
          items: [
            {
              id: 101,
              code: 'NL000001',
              name: 'Cà phê hạt',
              unitId: 13,
              unitCode: 'GRAM',
              unitName: 'Gram',
              unitType: 'WEIGHT',
              averageCost: 200,
              currentQuantity: 1000,
            },
          ],
        },
      },
    });
    vi.mocked(recipeApi.upsert).mockResolvedValueOnce({ success: true, data: {} });

    renderApp(['/recipes']);

    expect(
      await screen.findByRole('heading', { name: /Công thức & Định lượng món/i })
    ).toBeInTheDocument();
    await user.click(await screen.findByRole('button', { name: /Thêm nguyên liệu/i }));
    const qtyInput = await screen.findByLabelText('Số lượng định lượng');
    await user.clear(qtyInput);
    await user.type(qtyInput, '20');
    await user.click(screen.getByRole('button', { name: /Lưu công thức/i }));

    await waitFor(() => {
      expect(recipeApi.upsert).toHaveBeenCalledWith(201, {
        items: [expect.objectContaining({ ingredientId: 101, unitId: 13, quantity: 20 })],
      });
    });
  });

  it('T06 & T07: simulates incoming transfer, loads combination suggestions, and confirms deduction on /payments/qr', async () => {
    const user = userEvent.setup();
    vi.mocked(paymentApi.getQrConfig).mockResolvedValue({
      success: true,
      data: {
        id: 1,
        bankCode: 'MB',
        bankName: 'MB Bank',
        accountNumber: '0987654321',
        accountHolder: 'NGUYEN VAN A',
        qrImageUrl: 'https://img.vietqr.io/image/MB-0987654321-compact2.png',
      },
    });
    vi.mocked(paymentApi.listTransactions).mockResolvedValue({
      success: true,
      data: {
        page: {
          items: [
            {
              id: 501,
              transactionCode: 'GD202612300001',
              amount: 55000,
              senderName: 'Chị Lan',
              transferContent: 'CK ca phe',
              matchStatus: 'PENDING',
              transactionAt: '2026-12-30T08:00:00Z',
            },
          ],
        },
        pendingCount: 1,
        confirmedCount: 0,
        ignoredCount: 0,
      },
    });
    vi.mocked(paymentApi.getSuggestions).mockResolvedValue({
      success: true,
      data: {
        targetAmount: 55000,
        matchType: 'MULTIPLE_CANDIDATES',
        candidateCount: 1,
        candidates: [
          {
            totalQuantity: 2,
            totalAmount: 55000,
            summaryLabel: '1× Cà phê đen + 1× Cà phê sữa',
            items: [
              { productId: 201, name: 'Cà phê đen', quantity: 1, unitPrice: 25000, lineTotal: 25000 },
              { productId: 202, name: 'Cà phê sữa', quantity: 1, unitPrice: 30000, lineTotal: 30000 },
            ],
          },
        ],
      },
    });
    vi.mocked(productApi.list).mockResolvedValue({ success: true, data: { page: { items: [] } } });
    vi.mocked(paymentApi.confirmTransaction).mockResolvedValueOnce({
      success: true,
      data: { id: 501, matchedOrderId: 801, matchedOrderCode: 'DH202612300001', matchStatus: 'CONFIRMED' },
    });
    vi.mocked(orderApi.getById).mockResolvedValue({
      success: true,
      data: {
        id: 801,
        orderCode: 'DH202612300001',
        orderSource: 'COMMON_QR',
        paymentMethod: 'COMMON_QR',
        totalAmount: 55000,
        totalCost: 10500,
        grossProfit: 44500,
        createdByName: 'Nguyễn Văn A',
        orderedAt: '2026-12-30T08:00:00Z',
        items: [],
      },
    });

    renderApp(['/payments/qr']);

    expect(await screen.findByText('GD202612300001')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tìm tổ hợp & Xác nhận/i }));

    expect(await screen.findByText('1× Cà phê đen + 1× Cà phê sữa')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Xác nhận giao dịch & Trừ kho/i }));

    await waitFor(() => {
      expect(paymentApi.confirmTransaction).toHaveBeenCalledWith(501, {
        items: [
          { productId: 201, quantity: 1 },
          { productId: 202, quantity: 1 },
        ],
        note: null,
      });
    });
    expect(await screen.findByText(/DH202612300001/i)).toBeInTheDocument();
  });

  it('T08: adds products to cart on /pos and checks out creating an order with frozen snapshot', async () => {
    const user = userEvent.setup();
    vi.mocked(productApi.list).mockResolvedValue({
      success: true,
      data: {
        page: {
          items: [
            {
              id: 201,
              sku: 'CFD-01',
              name: 'Cà phê đen',
              unitName: 'Ly',
              productType: 'MADE_TO_ORDER',
              sellingPrice: 25000,
              status: 'ACTIVE',
            },
          ],
        },
      },
    });
    vi.mocked(orderApi.create).mockResolvedValueOnce({
      success: true,
      data: {
        id: 802,
        orderCode: 'DH202612300002',
        totalAmount: 50000,
        totalCost: 10000,
        grossProfit: 40000,
      },
    });

    renderApp(['/pos']);

    const prodBtn = await screen.findByRole('button', { name: /Cà phê đen/i });
    await user.click(prodBtn);
    await user.click(prodBtn); // qty = 2 -> 50,000đ

    await user.click(screen.getByRole('button', { name: /Thanh toán & Tạo đơn/i }));

    await waitFor(() => {
      expect(orderApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          paymentMethod: 'CASH',
          items: [{ productId: 201, quantity: 2 }],
        })
      );
    });
    expect(await screen.findByText('DH202612300002')).toBeInTheDocument();
  });
});

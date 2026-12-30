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

vi.mock('@/features/products/api/unitApi', () => ({
  unitApi: {
    list: vi.fn(),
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

vi.mock('@/features/ingredients/api/ingredientApi', () => ({
  ingredientApi: {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    remove: vi.fn(),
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
    listUnitConversions: vi.fn(),
    upsertUnitConversion: vi.fn(),
    deleteUnitConversion: vi.fn(),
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

const unitsFixture = [
  { id: 13, code: 'GRAM', name: 'Gram', symbol: 'g', unitType: 'WEIGHT' },
  { id: 14, code: 'KILOGRAM', name: 'Kilogram', symbol: 'kg', unitType: 'WEIGHT' },
  { id: 16, code: 'MILILIT', name: 'Mililít', symbol: 'ml', unitType: 'VOLUME' },
  { id: 17, code: 'LIT', name: 'Lít', symbol: 'l', unitType: 'VOLUME' },
  { id: 9, code: 'CHAI', name: 'Chai', symbol: 'chai', unitType: 'COUNT' },
];

function renderApp(initialEntries) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return {
    queryClient,
    ...render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={initialEntries}>
          <AppRouter />
        </MemoryRouter>
      </QueryClientProvider>
    ),
  };
}

describe('Sổ Quầy T04 — Ingredients, Inventory Overview, Stock Receipts & History (JSX)', () => {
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
    vi.mocked(unitApi.list).mockResolvedValue({ success: true, data: unitsFixture });
    vi.mocked(inventoryApi.getSummary).mockResolvedValue({
      success: true,
      data: {
        totalItems: 2,
        directSaleProductCount: 1,
        ingredientCount: 1,
        totalInventoryValue: 1650000,
        lowStockCount: 1,
        outOfStockCount: 0,
      },
    });
    vi.mocked(inventoryApi.getLowStock).mockResolvedValue({
      success: true,
      data: [
        {
          id: 501,
          storeId: 10,
          itemType: 'INGREDIENT',
          productId: null,
          ingredientId: 101,
          itemCode: 'NL000001',
          itemName: 'Cà phê hạt Robusta',
          unitId: 13,
          unitCode: 'GRAM',
          unitName: 'Gram',
          unitSymbol: 'g',
          unitType: 'WEIGHT',
          quantity: 500,
          minimumStock: 1000,
          averageCost: 120,
          totalValue: 60000,
          stockStatus: 'LOW_STOCK',
        },
      ],
    });
    vi.mocked(inventoryApi.listUnitConversions).mockResolvedValue({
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

  it('renders /ingredients KPIs, creates an ingredient, and blocks deleting an ingredient with stock > 0', async () => {
    const user = userEvent.setup();
    vi.mocked(ingredientApi.list).mockResolvedValue({
      success: true,
      data: {
        page: {
          items: [
            {
              id: 101,
              code: 'NL000001',
              name: 'Cà phê hạt Robusta',
              unitId: 13,
              unitCode: 'GRAM',
              unitName: 'Gram',
              unitSymbol: 'g',
              unitType: 'WEIGHT',
              minimumStock: 1000,
              currentQuantity: 2000,
              averageCost: 120,
              totalValue: 240000,
              stockStatus: 'IN_STOCK',
              status: 'ACTIVE',
              hasReceiptHistory: true,
            },
          ],
          page: 0,
          size: 10,
          totalElements: 1,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false,
        },
        totalIngredients: 1,
        activeIngredients: 1,
        lowStockIngredients: 0,
        outOfStockIngredients: 0,
      },
    });
    vi.mocked(ingredientApi.create).mockResolvedValueOnce({
      success: true,
      data: { id: 102, code: 'NL000002', name: 'Sữa tươi thanh trùng' },
    });

    renderApp(['/ingredients']);

    expect(await screen.findByText('Cà phê hạt Robusta')).toBeInTheDocument();
    expect(screen.getByText('NL000001')).toBeInTheDocument();

    // Clicking delete on ingredient with currentQuantity > 0 does not call API
    await user.click(screen.getByRole('button', { name: 'Xóa Cà phê hạt Robusta' }));
    expect(ingredientApi.remove).not.toHaveBeenCalled();

    // Open create modal & create ingredient
    await user.click(screen.getByRole('button', { name: /Thêm nguyên liệu/i }));
    await user.type(await screen.findByLabelText(/Tên nguyên liệu/i), 'Sữa tươi thanh trùng');
    await user.selectOptions(screen.getByLabelText(/Đơn vị tính gốc/i), '16');

    const submitButtons = screen.getAllByRole('button', { name: /Thêm nguyên liệu/i });
    await user.click(submitButtons[submitButtons.length - 1]);

    await waitFor(() => {
      expect(ingredientApi.create).toHaveBeenCalledWith(
        expect.objectContaining({
          name: 'Sữa tươi thanh trùng',
          unitId: 16,
        })
      );
    });
  });

  it('renders /inventory overview KPIs, status badges, and switches item type tabs', async () => {
    const user = userEvent.setup();
    vi.mocked(inventoryApi.listInventory).mockResolvedValue({
      success: true,
      data: {
        items: [
          {
            id: 501,
            storeId: 10,
            itemType: 'INGREDIENT',
            productId: null,
            ingredientId: 101,
            itemCode: 'NL000001',
            itemName: 'Cà phê hạt Robusta',
            unitId: 13,
            unitCode: 'GRAM',
            unitName: 'Gram',
            unitSymbol: 'g',
            unitType: 'WEIGHT',
            quantity: 500,
            minimumStock: 1000,
            averageCost: 120,
            totalValue: 60000,
            stockStatus: 'LOW_STOCK',
            updatedAt: '2026-12-17T08:00:00Z',
          },
          {
            id: 502,
            storeId: 10,
            itemType: 'PRODUCT',
            productId: 201,
            ingredientId: null,
            itemCode: 'COCA-01',
            itemName: 'Coca Cola lon',
            unitId: 9,
            unitCode: 'CHAI',
            unitName: 'Chai',
            unitSymbol: 'chai',
            unitType: 'COUNT',
            quantity: 0,
            minimumStock: 10,
            averageCost: 0,
            totalValue: 0,
            stockStatus: 'OUT_OF_STOCK',
            updatedAt: '2026-12-17T08:00:00Z',
          },
        ],
        page: 0,
        size: 10,
        totalElements: 2,
        totalPages: 1,
        hasNext: false,
        hasPrevious: false,
      },
    });

    renderApp(['/inventory']);

    expect(await screen.findByText('Cà phê hạt Robusta')).toBeInTheDocument();
    expect(screen.getByText('Coca Cola lon')).toBeInTheDocument();
    expect(screen.getByText('1.650.000 ₫')).toBeInTheDocument();
    expect(screen.getAllByText('Sắp hết').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText('Hết hàng').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /Nguyên liệu \(1\)/i }));
    await waitFor(() => {
      expect(inventoryApi.listInventory).toHaveBeenCalledWith(
        expect.objectContaining({ itemType: 'INGREDIENT' })
      );
    });
  });

  it('creates and confirms a stock receipt with KG->GRAM conversion preview and confirm dialog', async () => {
    const user = userEvent.setup();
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
              status: 'ACTIVE',
            },
          ],
        },
      },
    });
    vi.mocked(productApi.list).mockResolvedValue({
      success: true,
      data: { page: { items: [] } },
    });
    vi.mocked(inventoryApi.createReceipt).mockResolvedValueOnce({
      success: true,
      data: { id: 901, receiptCode: 'PN202612170001', status: 'DRAFT' },
    });
    vi.mocked(inventoryApi.confirmReceipt).mockResolvedValueOnce({
      success: true,
      data: { id: 901, receiptCode: 'PN202612170001', status: 'CONFIRMED', totalAmount: 240000 },
    });
    vi.mocked(inventoryApi.getReceiptById).mockResolvedValue({
      success: true,
      data: {
        id: 901,
        receiptCode: 'PN202612170001',
        supplierName: 'NCC Cao Nguyên',
        totalAmount: 240000,
        status: 'CONFIRMED',
        receivedAt: '2026-12-17T08:00:00Z',
        confirmedAt: '2026-12-17T08:05:00Z',
        createdByName: 'Nguyễn Văn A',
        items: [
          {
            id: 1,
            itemType: 'INGREDIENT',
            itemNameSnapshot: 'Cà phê hạt',
            unitNameSnapshot: 'Kilogram',
            baseUnitNameSnapshot: 'Gram',
            quantity: 2,
            conversionFactor: 1000,
            baseQuantity: 2000,
            unitPrice: 120000,
            baseUnitPrice: 120,
            totalPrice: 240000,
          },
        ],
      },
    });

    renderApp(['/inventory/receipts/create']);

    // Add ingredient from quick catalog list
    const addBtn = await screen.findByRole('button', { name: /Cà phê hạt/i });
    await user.click(addBtn);

    // Switch unit to Kilogram (id 14), set quantity 2, price 120000, discount 40000
    await user.selectOptions(screen.getByLabelText('Đơn vị nhập Cà phê hạt'), '14');
    const qtyInput = screen.getByLabelText('Số lượng Cà phê hạt');
    await user.clear(qtyInput);
    await user.type(qtyInput, '2');
    const priceInput = screen.getByLabelText('Đơn giá nhập Cà phê hạt');
    await user.type(priceInput, '120000');

    // Live conversion badge & total calculation
    expect(await screen.findByText(/2 Kilogram → 2\.000 Gram/i)).toBeInTheDocument();
    expect(screen.getByText(/Tổng tiền nhập: 240\.000 ₫/i)).toBeInTheDocument();

    // Apply discount 40,000đ -> net payment 200,000đ
    await user.type(screen.getByLabelText('Chiết khấu phiếu nhập'), '40000');
    expect(await screen.findByText(/Tổng tiền nhập: 200\.000 ₫/i)).toBeInTheDocument();

    // Select bank transfer payment method
    await user.click(screen.getByRole('button', { name: 'Chuyển khoản' }));

    // Click primary CTA -> opens confirm dialog with exact business warning
    await user.click(screen.getByRole('button', { name: /Hoàn tất & Nhập vào kho/i }));
    expect(
      await screen.findByText(/Số lượng tồn kho và giá vốn sẽ được cập nhật\./i)
    ).toBeInTheDocument();

    // Confirm inside dialog
    await user.click(screen.getByRole('button', { name: 'Xác nhận nhập kho' }));

    await waitFor(() => {
      expect(inventoryApi.createReceipt).toHaveBeenCalledWith(
        expect.objectContaining({
          discountAmount: 40000,
          paymentMethod: 'BANK_TRANSFER',
          items: [
            expect.objectContaining({
              ingredientId: 101,
              unitId: 14,
              quantity: 2,
              unitPrice: 120000,
            }),
          ],
        })
      );
      expect(inventoryApi.confirmReceipt).toHaveBeenCalledWith(901);
    });

    // Navigates to receipt detail page
    expect(await screen.findByText(/PN202612170001/i)).toBeInTheDocument();
  });

  it('renders /inventory/history movements ledger and /dashboard real inventory KPIs', async () => {
    vi.mocked(inventoryApi.listMovements).mockResolvedValue({
      success: true,
      data: {
        items: [
          {
            id: 701,
            inventoryId: 501,
            itemType: 'INGREDIENT',
            itemCode: 'NL000001',
            itemName: 'Cà phê hạt Robusta',
            unitName: 'Gram',
            unitSymbol: 'g',
            movementType: 'STOCK_IN',
            quantityBefore: 1000,
            quantityChange: 2000,
            quantityAfter: 3000,
            costBefore: 100,
            costAfter: 113.3333,
            referenceType: 'STOCK_RECEIPT',
            referenceId: 901,
            referenceCode: 'PN202612170001',
            createdByName: 'Nguyễn Văn A',
            note: 'Nhập hàng đầu tuần',
            createdAt: '2026-12-17T08:05:00Z',
          },
        ],
        page: 0,
        size: 15,
        totalElements: 1,
        totalPages: 1,
        hasNext: false,
        hasPrevious: false,
      },
    });

    const { unmount } = renderApp(['/inventory/history']);
    expect(await screen.findByText('PN202612170001')).toBeInTheDocument();
    expect(screen.getByText('Cà phê hạt Robusta')).toBeInTheDocument();
    expect(screen.getByText('+2.000')).toBeInTheDocument();
    unmount();

    // Dashboard real KPIs & low-stock list
    renderApp(['/dashboard']);
    expect(await screen.findByText('1.650.000 ₫')).toBeInTheDocument();
    expect(await screen.findByText('Cà phê hạt Robusta')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /Nhập kho nhanh/i }).length).toBeGreaterThanOrEqual(
      1
    );
  });
});

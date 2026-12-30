import { Route, Routes } from 'react-router-dom';
import { LoginPage } from '@/features/auth/pages/LoginPage';
import { RegisterPage } from '@/features/auth/pages/RegisterPage';
import { DashboardPage } from '@/features/dashboard/pages/DashboardPage';
import { IngredientsPage } from '@/features/ingredients/pages/IngredientsPage';
import { InventoryHistoryPage } from '@/features/inventory/pages/InventoryHistoryPage';
import { InventoryOverviewPage } from '@/features/inventory/pages/InventoryOverviewPage';
import { StockIssueFormPage } from '@/features/inventory/pages/StockIssueFormPage';
import { StockIssuesPage } from '@/features/inventory/pages/StockIssuesPage';
import { StockReceiptDetailPage } from '@/features/inventory/pages/StockReceiptDetailPage';
import { StockReceiptFormPage } from '@/features/inventory/pages/StockReceiptFormPage';
import { StockReceiptsListPage } from '@/features/inventory/pages/StockReceiptsListPage';
import { BusinessTypePage } from '@/features/onboarding/pages/BusinessTypePage';
import { CategorySetupPage } from '@/features/onboarding/pages/CategorySetupPage';
import { StoreSetupPage } from '@/features/onboarding/pages/StoreSetupPage';
import { CommonQrPage } from '@/features/payments/pages/CommonQrPage';
import { OrderDetailPage } from '@/features/pos/pages/OrderDetailPage';
import { OrdersListPage } from '@/features/pos/pages/OrdersListPage';
import { PosPage } from '@/features/pos/pages/PosPage';
import { CategoriesPage } from '@/features/products/pages/CategoriesPage';
import { ProductFormPage } from '@/features/products/pages/ProductFormPage';
import { ProductsListPage } from '@/features/products/pages/ProductsListPage';
import { RecipesPage } from '@/features/recipes/pages/RecipesPage';
import { AUTH_ROUTES } from '@/utils/constants';
import { ForbiddenPage } from './ForbiddenPage';
import { GuestRoute } from './GuestRoute';
import { NotFoundPage } from './NotFoundPage';
import { OnboardingGuard } from './OnboardingGuard';
import { ProtectedRoute } from './ProtectedRoute';
import { RootRedirect } from './RootRedirect';

export function AppRouter() {
  return (
    <Routes>
      <Route path={AUTH_ROUTES.ROOT} element={<RootRedirect />} />

      <Route element={<GuestRoute />}>
        <Route path={AUTH_ROUTES.LOGIN} element={<LoginPage />} />
        <Route path={AUTH_ROUTES.REGISTER} element={<RegisterPage />} />
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<OnboardingGuard mode="require_incomplete" />}>
          <Route path={AUTH_ROUTES.ONBOARDING_STORE} element={<StoreSetupPage />} />
          <Route path={AUTH_ROUTES.ONBOARDING_BUSINESS_TYPE} element={<BusinessTypePage />} />
          <Route path={AUTH_ROUTES.ONBOARDING_CATEGORIES} element={<CategorySetupPage />} />
        </Route>

        <Route element={<OnboardingGuard mode="require_completed" />}>
          <Route path={AUTH_ROUTES.DASHBOARD} element={<DashboardPage />} />
          <Route path={AUTH_ROUTES.POS} element={<PosPage />} />
          <Route path={AUTH_ROUTES.ORDERS} element={<OrdersListPage />} />
          <Route path={AUTH_ROUTES.ORDERS_DETAIL} element={<OrderDetailPage />} />
          <Route path={AUTH_ROUTES.PRODUCTS} element={<ProductsListPage />} />
          <Route path={AUTH_ROUTES.PRODUCTS_CREATE} element={<ProductFormPage />} />
          <Route path={AUTH_ROUTES.PRODUCTS_EDIT} element={<ProductFormPage />} />
          <Route path={AUTH_ROUTES.CATEGORIES} element={<CategoriesPage />} />
          <Route path={AUTH_ROUTES.INGREDIENTS} element={<IngredientsPage />} />
          <Route path={AUTH_ROUTES.RECIPES} element={<RecipesPage />} />
          <Route path={AUTH_ROUTES.INVENTORY} element={<InventoryOverviewPage />} />
          <Route path={AUTH_ROUTES.STOCK_RECEIPTS} element={<StockReceiptsListPage />} />
          <Route path={AUTH_ROUTES.STOCK_RECEIPTS_CREATE} element={<StockReceiptFormPage />} />
          <Route path={AUTH_ROUTES.STOCK_RECEIPTS_DETAIL} element={<StockReceiptDetailPage />} />
          <Route path={AUTH_ROUTES.STOCK_RECEIPTS_EDIT} element={<StockReceiptFormPage />} />
          <Route path={AUTH_ROUTES.STOCK_ISSUES} element={<StockIssuesPage />} />
          <Route path={AUTH_ROUTES.STOCK_ISSUES_CREATE} element={<StockIssueFormPage />} />
          <Route path={AUTH_ROUTES.INVENTORY_HISTORY} element={<InventoryHistoryPage />} />
          <Route path={AUTH_ROUTES.INVENTORY_MOVEMENTS} element={<InventoryHistoryPage />} />
          <Route path={AUTH_ROUTES.PAYMENTS_QR} element={<CommonQrPage />} />
        </Route>
      </Route>

      <Route path={AUTH_ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}

export const USER_ROLES = Object.freeze({
  SYSTEM_ADMIN: 'SYSTEM_ADMIN',
  OWNER: 'OWNER',
});

export const USER_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  LOCKED: 'LOCKED',
});

export const ONBOARDING_STEPS = Object.freeze({
  STORE_INFO: 'STORE_INFO',
  BUSINESS_TYPE: 'BUSINESS_TYPE',
  CATEGORIES: 'CATEGORIES',
  COMPLETED: 'COMPLETED',
});

export const PRODUCT_TYPES = Object.freeze({
  DIRECT_SALE: 'DIRECT_SALE',
  MADE_TO_ORDER: 'MADE_TO_ORDER',
});

export const CATALOG_STATUS = Object.freeze({
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
});

export const INVENTORY_ITEM_TYPES = Object.freeze({
  PRODUCT: 'PRODUCT',
  INGREDIENT: 'INGREDIENT',
});

export const STOCK_LEVEL_STATUS = Object.freeze({
  IN_STOCK: 'IN_STOCK',
  LOW_STOCK: 'LOW_STOCK',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
});

export const STOCK_RECEIPT_STATUS = Object.freeze({
  DRAFT: 'DRAFT',
  CONFIRMED: 'CONFIRMED',
  CANCELLED: 'CANCELLED',
});

export const PAYMENT_METHODS = Object.freeze({
  CASH: 'CASH',
  BANK_TRANSFER: 'BANK_TRANSFER',
  SUPPLIER_DEBT: 'SUPPLIER_DEBT',
});

export const MOVEMENT_TYPES = Object.freeze({
  STOCK_IN: 'STOCK_IN',
  STOCK_OUT: 'STOCK_OUT',
  SALE: 'SALE',
  RETURN: 'RETURN',
  ADJUSTMENT: 'ADJUSTMENT',
});

export const AUTH_ROUTES = Object.freeze({
  ROOT: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  DASHBOARD: '/dashboard',
  ONBOARDING_STORE: '/onboarding/store',
  ONBOARDING_BUSINESS_TYPE: '/onboarding/business-type',
  ONBOARDING_CATEGORIES: '/onboarding/categories',
  PRODUCTS: '/products',
  PRODUCTS_CREATE: '/products/create',
  PRODUCTS_EDIT: '/products/:id/edit',
  CATEGORIES: '/categories',
  INGREDIENTS: '/ingredients',
  INVENTORY: '/inventory',
  STOCK_RECEIPTS: '/inventory/receipts',
  STOCK_RECEIPTS_CREATE: '/inventory/receipts/create',
  STOCK_RECEIPTS_DETAIL: '/inventory/receipts/:id',
  STOCK_RECEIPTS_EDIT: '/inventory/receipts/:id/edit',
  INVENTORY_HISTORY: '/inventory/history',
  INVENTORY_MOVEMENTS: '/inventory/movements',
  FORBIDDEN: '/403',
});

export function getOnboardingRouteForStep(step) {
  switch (step) {
    case ONBOARDING_STEPS.BUSINESS_TYPE:
      return AUTH_ROUTES.ONBOARDING_BUSINESS_TYPE;
    case ONBOARDING_STEPS.CATEGORIES:
      return AUTH_ROUTES.ONBOARDING_CATEGORIES;
    case ONBOARDING_STEPS.COMPLETED:
      return AUTH_ROUTES.DASHBOARD;
    case ONBOARDING_STEPS.STORE_INFO:
    default:
      return AUTH_ROUTES.ONBOARDING_STORE;
  }
}

export const SUPPORT_HOTLINE = '1900 6886';

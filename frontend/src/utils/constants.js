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

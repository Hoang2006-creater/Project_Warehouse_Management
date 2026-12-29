import {
  CATALOG_STATUS,
  INVENTORY_ITEM_TYPES,
  MOVEMENT_TYPES,
  PAYMENT_METHODS,
  PRODUCT_TYPES,
  STOCK_LEVEL_STATUS,
  STOCK_RECEIPT_STATUS,
  USER_ROLES,
  USER_STATUS,
} from './constants';

export function getVietnameseGreeting(date = new Date()) {
  const hour = date.getHours();
  if (hour < 12) return 'Chào buổi sáng';
  if (hour < 18) return 'Chào buổi chiều';
  return 'Chào buổi tối';
}

export function getFirstName(fullName = '') {
  const trimmed = String(fullName).trim();
  if (!trimmed) return 'bạn';
  const parts = trimmed.split(/\s+/);
  return parts[parts.length - 1];
}

export function getInitials(fullName = '') {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'SQ';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function formatVietnamDateTime(iso) {
  if (!iso) return 'Chưa có dữ liệu';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Chưa có dữ liệu';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatShortDayMonth(date = new Date()) {
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${day}/${month}`;
}

export function formatVnd(amount) {
  const numeric = Number(amount);
  if (amount === null || amount === undefined || Number.isNaN(numeric)) {
    return '0 ₫';
  }
  const formatted = new Intl.NumberFormat('vi-VN', {
    maximumFractionDigits: 0,
  }).format(Math.round(numeric));
  return `${formatted} ₫`;
}

export function formatUnitCost(amount) {
  const numeric = Number(amount);
  if (amount === null || amount === undefined || Number.isNaN(numeric)) {
    return '0 ₫';
  }
  const hasFraction = Math.abs(numeric - Math.round(numeric)) >= 0.005;
  const formatted = new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: hasFraction ? 2 : 0,
  }).format(numeric);
  return `${formatted} ₫`;
}

export function formatQuantity(value) {
  const numeric = Number(value);
  if (value === null || value === undefined || Number.isNaN(numeric)) {
    return '0';
  }
  return new Intl.NumberFormat('vi-VN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  }).format(numeric);
}

export function formatPriceDigits(value) {
  const digits = String(value ?? '').replace(/[^\d]/g, '');
  if (!digits) return '';
  return new Intl.NumberFormat('vi-VN').format(Number(digits));
}

export function parsePriceDigits(value) {
  if (typeof value === 'number') {
    return Number.isNaN(value) ? NaN : value;
  }
  const digits = String(value ?? '').replace(/[^\d]/g, '');
  if (!digits) return NaN;
  return Number(digits);
}

export function formatRoleLabel(role) {
  switch (role) {
    case USER_ROLES.SYSTEM_ADMIN:
      return 'Quản trị hệ thống';
    case USER_ROLES.OWNER:
      return 'Chủ cửa hàng';
    default:
      return role || 'Người dùng';
  }
}

export function formatStatusLabel(status) {
  switch (status) {
    case USER_STATUS.ACTIVE:
      return 'Đang hoạt động';
    case USER_STATUS.INACTIVE:
      return 'Chưa kích hoạt';
    case USER_STATUS.LOCKED:
      return 'Đã khóa';
    default:
      return status || '';
  }
}

export function formatCatalogStatusLabel(status) {
  switch (status) {
    case CATALOG_STATUS.ACTIVE:
      return 'Đang kinh doanh';
    case CATALOG_STATUS.INACTIVE:
      return 'Ngừng kinh doanh';
    default:
      return status || '';
  }
}

export function formatProductTypeLabel(type) {
  switch (type) {
    case PRODUCT_TYPES.DIRECT_SALE:
      return 'Bán trực tiếp';
    case PRODUCT_TYPES.MADE_TO_ORDER:
      return 'Pha chế / Chế biến';
    default:
      return type || '';
  }
}

export function formatStockLevelLabel(status) {
  switch (status) {
    case STOCK_LEVEL_STATUS.IN_STOCK:
      return 'Còn hàng';
    case STOCK_LEVEL_STATUS.LOW_STOCK:
      return 'Sắp hết';
    case STOCK_LEVEL_STATUS.OUT_OF_STOCK:
      return 'Hết hàng';
    default:
      return status || '';
  }
}

export function formatReceiptStatusLabel(status) {
  switch (status) {
    case STOCK_RECEIPT_STATUS.DRAFT:
      return 'Phiếu nháp';
    case STOCK_RECEIPT_STATUS.CONFIRMED:
      return 'Đã xác nhận';
    case STOCK_RECEIPT_STATUS.CANCELLED:
      return 'Đã hủy';
    default:
      return status || '';
  }
}

export function formatPaymentMethodLabel(method) {
  switch (method) {
    case PAYMENT_METHODS.CASH:
      return 'Tiền mặt';
    case PAYMENT_METHODS.BANK_TRANSFER:
      return 'Chuyển khoản';
    case PAYMENT_METHODS.SUPPLIER_DEBT:
      return 'Công nợ NCC';
    default:
      return method || 'Tiền mặt';
  }
}

export function formatMovementTypeLabel(type) {
  switch (type) {
    case MOVEMENT_TYPES.STOCK_IN:
      return 'Nhập kho';
    case MOVEMENT_TYPES.STOCK_OUT:
      return 'Xuất kho';
    case MOVEMENT_TYPES.SALE:
      return 'Bán hàng';
    case MOVEMENT_TYPES.RETURN:
      return 'Hoàn trả';
    case MOVEMENT_TYPES.ADJUSTMENT:
      return 'Điều chỉnh';
    default:
      return type || '';
  }
}

export function formatInventoryItemTypeLabel(type) {
  return type === INVENTORY_ITEM_TYPES.INGREDIENT ? 'Nguyên liệu' : 'Sản phẩm bán trực tiếp';
}

const WEIGHT_FACTORS = { GRAM: 1, LANG: 100, KILOGRAM: 1000 };
const VOLUME_FACTORS = { MILILIT: 1, LIT: 1000 };

export function getCompatibleUnits(baseUnitCode, baseUnitType, allUnits = []) {
  if (!baseUnitCode) return allUnits;
  const code = String(baseUnitCode).toUpperCase();
  if (baseUnitType === 'WEIGHT' && WEIGHT_FACTORS[code]) {
    return allUnits.filter((u) => WEIGHT_FACTORS[String(u.code).toUpperCase()]);
  }
  if (baseUnitType === 'VOLUME' && VOLUME_FACTORS[code]) {
    return allUnits.filter((u) => VOLUME_FACTORS[String(u.code).toUpperCase()]);
  }
  return allUnits.filter((u) => String(u.code).toUpperCase() === code);
}

export function getClientConversionFactor(fromCode, toCode) {
  if (!fromCode || !toCode) return 1;
  const from = String(fromCode).toUpperCase();
  const to = String(toCode).toUpperCase();
  if (from === to) return 1;
  if (WEIGHT_FACTORS[from] && WEIGHT_FACTORS[to]) {
    return WEIGHT_FACTORS[from] / WEIGHT_FACTORS[to];
  }
  if (VOLUME_FACTORS[from] && VOLUME_FACTORS[to]) {
    return VOLUME_FACTORS[from] / VOLUME_FACTORS[to];
  }
  return null;
}

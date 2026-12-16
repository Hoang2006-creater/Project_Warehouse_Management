import { CATALOG_STATUS, PRODUCT_TYPES, USER_ROLES, USER_STATUS } from './constants';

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

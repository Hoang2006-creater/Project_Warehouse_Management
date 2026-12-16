# Kiến trúc hệ thống — Sổ Quầy (Smart Inventory Management)

## 1. Tổng quan kiến trúc
Sổ Quầy được thiết kế theo mô hình **Monorepo** (`backend/`, `frontend/`, `database/`, `docs/`) chạy trên Docker network nội bộ (`soquay-network`):

```mermaid
flowchart LR
    Browser["Trình duyệt (Desktop / Mobile)"]
    Nginx["soquay-frontend (Nginx :3002)"]
    Backend["soquay-backend (Spring Boot :8084)"]
    MySQL[("soquay-mysql (MySQL 8 :3309)")]

    Browser -->|"HTTP/HTTPS SPA + /api/*"| Nginx
    Nginx -->|"Static React JSX Bundle"| Browser
    Nginx -->|"Reverse Proxy /api/*"| Backend
    Backend -->|"JPA + Flyway (V1..V5) JDBC"| MySQL
```

## 2. Backend — Modular Monolith + Layered Architecture
Base package: `com.soquay`
- `config/`: `AppProperties`, `JpaConfig`, `OpenApiConfig`.
- `common/`: `BaseEntity`, `ApiResponse`, `PageResponse`, `ErrorCode`, `AppException`, `GlobalExceptionHandler`, `TokenHashUtil`, `TimeUtil`.
- `security/`: `SecurityConfig`, `JwtService`, `JwtAuthenticationFilter`, `OriginValidationFilter`, `LoginRateLimiter`, `RestAuthenticationEntryPoint`, `RestAccessDeniedHandler`.
- `modules/auth/`: Email/Password Auth, Refresh Token Rotation & Reuse Detection, Google Identity Services OAuth 2.0 (`GoogleApiTokenVerifier`, `GoogleNonceStore`, `GoogleAuthService`, `UserIdentity`).
- `modules/user/`: `User`, `UserRole`, `UserStatus`, `UserRepository`, `UserResponse`, `UserMapper`, `UserService`.
- `modules/businesstype/`: 11 loại hình kinh doanh (`BusinessType`) và bộ gợi ý danh mục (`SuggestedCategoryCatalog`).
- `modules/unit/`: 20 đơn vị tính chuẩn phân nhóm `COUNT`, `WEIGHT`, `VOLUME`, `LENGTH`.
- `modules/store/`: Quản lý cửa hàng đa hộ kinh doanh (`Store`) và quy trình Onboarding 3 bước (`StoreController`, `OnboardingController`, `StoreService`) với lưu tiến độ và chống tạo trùng cửa hàng.
- `modules/category/`: Danh mục sản phẩm theo cửa hàng (soft delete, unique theo cửa hàng, chặn xóa khi còn sản phẩm, thống kê số sản phẩm không N+1).
- `modules/product/`: Sản phẩm & bảng giá bán (tự sinh SKU không dùng `COUNT(*)`, cho phép trùng giá, tìm theo giá `/by-price`, lọc/tìm kiếm/phân trang với `@EntityGraph` tránh N+1, soft delete).

## 3. Frontend — Feature-based React JSX Architecture
- `src/features/auth/`: Login/Register (Email + Google Identity Services Singleton `googleIdentityService.js`), Zustand `authStore` với `sessionEpoch` chống race-condition khi logout.
- `src/features/onboarding/`: 3 bước thiết lập cửa hàng (`/onboarding/store`, `/onboarding/business-type`, `/onboarding/categories`), `OnboardingGuard` điều hướng thông minh không tạo vòng lặp redirect.
- `src/features/products/`: Quản lý sản phẩm (`/products`, `/products/create`, `/products/:id/edit`), cảnh báo trùng giá QR chung không chặn lưu, chỉnh giá nhanh, quản lý danh mục (`/categories`).
- `src/components/layout/`: `DashboardLayout`, `Sidebar`, `Header`, `MobileBottomNav` hiển thị thông tin cửa hàng thực tế.

## 4. Cách ly dữ liệu đa cửa hàng & Bảo mật
1. Mọi API nghiệp vụ lấy `ownerId` từ JWT (`@AuthenticationPrincipal UserPrincipal`), tuyệt đối không tin `ownerId` gửi từ Frontend.
2. Backend kiểm tra quyền sở hữu `store_id` trên mọi thao tác đọc/ghi của Store, Category và Product; chặn gán `categoryId` thuộc cửa hàng khác (`403 FORBIDDEN`).
3. Khi đăng xuất (`useLogoutMutation`), Frontend hủy toàn bộ query đang chạy, xóa sạch cache TanStack Query (`queryClient.removeQueries()`), xóa Access Token trong RAM, vô hiệu hóa Google Auto-Select và thu hồi Refresh Token HttpOnly Cookie để tài khoản đăng nhập sau không bao giờ thấy dữ liệu cửa hàng trước.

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
    Backend -->|"JPA + Flyway (V1..V13) JDBC"| MySQL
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
- `modules/store/`: Quản lý cửa hàng đa hộ kinh doanh (`Store`), quy trình Onboarding 3 bước và `CodeSequenceService` (sinh mã tuần tự chống trùng `NL000001`, `PNyyyyMMdd0001`).
- `modules/category/`: Danh mục sản phẩm theo cửa hàng (soft delete, unique theo cửa hàng, chặn xóa khi còn sản phẩm, thống kê số sản phẩm không N+1).
- `modules/product/`: Sản phẩm & bảng giá bán (tự sinh SKU không dùng `COUNT(*)`, cho phép trùng giá, tìm theo giá `/by-price`, ngưỡng tồn tối thiểu `minimum_stock` cho `DIRECT_SALE`, lọc/tìm kiếm/phân trang với `@EntityGraph` tránh N+1, soft delete).
- `modules/ingredient/`: Quản lý nguyên liệu theo cửa hàng (CRUD, soft delete chặn khi còn tồn > 0, khóa đổi đơn vị gốc khi đã có lịch sử nhập kho, lọc/phân trang kèm tồn kho & giá vốn hiện tại).
- `modules/inventory/`: Tổng quan tồn kho hợp nhất (Nguyên liệu + Sản phẩm `DIRECT_SALE`), KPI tổng giá trị tồn, cảnh báo ngưỡng tối thiểu (`IN_STOCK` / `LOW_STOCK` / `OUT_OF_STOCK`), `AverageCostService` (tính giá vốn bình quân gia quyền `BigDecimal`) và `UnitConversionService` (`kg↔g`, `lạng↔g`, `lít↔ml`).
- `modules/stockreceipt/`: Quản lý phiếu nhập kho (`DRAFT` / `CONFIRMED` / `CANCELLED`), tính lại thành tiền & tổng tiền tại Backend, xác nhận giao dịch nguyên tử `@Transactional` với khóa `PESSIMISTIC_WRITE` theo thứ tự xác định (chống double-confirm, lost update & deadlock).
- `modules/inventorymovement/`: Sổ cái biến động tồn kho bất biến (`STOCK_IN`, `STOCK_OUT`, `SALE`), hỗ trợ lọc theo mặt hàng, phiếu, khoảng ngày và phân trang.
- `modules/recipe/`: Công thức định lượng nguyên liệu (`ProductRecipe`, `RecipeService`, `RecipeController`) tính tự động COGS & biên lãi gộp cho sản phẩm `MADE_TO_ORDER` (T05).
- `modules/stockissue/`: Phiếu xuất kho thủ công/hao hụt (`PX...`) trừ tồn nguyên tử qua `StockDeductionService` (T05).
- `modules/order/`: Bán hàng tại quầy POS (`DH...`), đóng băng `selling_price_snapshot` & `unit_cost_snapshot`, trừ tồn kho (`DIRECT_SALE` & nguyên liệu theo công thức `MADE_TO_ORDER`) và thống kê doanh thu/lãi gộp (T08).
- `modules/payment/`: Cấu hình VietQR chung (`store_payment_configs`), giao dịch giả lập (`bank_transactions` — T06), bộ giải tìm tổ hợp khớp số tiền (`CombinationMatcherService` — T07) và xác nhận giao dịch tạo đơn + trừ kho nguyên tử.

## 3. Frontend — Feature-based React JSX Architecture
- `src/features/auth/`: Login/Register (Email + Google Identity Services Singleton `googleIdentityService.js`), Zustand `authStore` với `sessionEpoch` chống race-condition khi logout.
- `src/features/onboarding/`: 3 bước thiết lập cửa hàng (`/onboarding/store`, `/onboarding/business-type`, `/onboarding/categories`), `OnboardingGuard` điều hướng thông minh không tạo vòng lặp redirect.
- `src/features/products/`: Quản lý sản phẩm (`/products`, `/products/create`, `/products/:id/edit`), cảnh báo trùng giá QR chung không chặn lưu, chỉnh giá nhanh, quản lý danh mục (`/categories`).
- `src/features/ingredients/`: Quản lý nguyên liệu (`/ingredients`) theo Stitch `NH3-18` & `M18` (4 KPI cards, modal tạo/sửa, xem chi tiết, khóa đơn vị khi đã có lịch sử nhập, chặn xóa khi còn tồn).
- `src/features/inventory/`: Tổng quan tồn kho (`/inventory` — Stitch `NH4-20`), Danh sách & Tạo/Sửa/Chi tiết phiếu nhập kho (`/inventory/receipts`, `/create`, `/:id`, `/:id/edit` — Stitch `NH4-21`) kèm quy đổi đơn vị trực quan và Confirm Dialog xác nhận, Lịch sử biến động kho (`/inventory/history` — Stitch `NH4-23`).
- `src/features/dashboard/`: Dashboard hiển thị tổng giá trị tồn kho thực tế, số mặt hàng sắp hết/hết hàng, danh sách cảnh báo tồn kho thấp và nút Nhập kho nhanh.
- `src/components/layout/`: `DashboardLayout`, `Sidebar`, `Header`, `MobileBottomNav` kết nối đầy đủ menu thực tế của T03 & T04.

## 4. Cách ly dữ liệu đa cửa hàng & Bảo mật
1. Mọi API nghiệp vụ lấy `ownerId` từ JWT (`@AuthenticationPrincipal UserPrincipal`), tuyệt đối không tin `ownerId` gửi từ Frontend.
2. Backend kiểm tra quyền sở hữu `store_id` trên mọi thao tác đọc/ghi của Store, Category và Product; chặn gán `categoryId` thuộc cửa hàng khác (`403 FORBIDDEN`).
3. Khi đăng xuất (`useLogoutMutation`), Frontend hủy toàn bộ query đang chạy, xóa sạch cache TanStack Query (`queryClient.removeQueries()`), xóa Access Token trong RAM, vô hiệu hóa Google Auto-Select và thu hồi Refresh Token HttpOnly Cookie để tài khoản đăng nhập sau không bao giờ thấy dữ liệu cửa hàng trước.

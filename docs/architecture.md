# Kiến trúc hệ thống — Sổ Quầy (Smart Inventory Management)

## 1. Tổng quan kiến trúc
Sổ Quầy được thiết kế theo mô hình **Monorepo** gồm 3 thành phần chính chạy trên Docker network nội bộ (`soquay-network`):

```mermaid
flowchart LR
    Browser["Trình duyệt (Desktop / Mobile)"]
    Nginx["soquay-frontend (Nginx :3002)"]
    Backend["soquay-backend (Spring Boot :8084)"]
    MySQL[("soquay-mysql (MySQL 8 :3309)")]

    Browser -->|"HTTPS/HTTP SPA + /api/*"| Nginx
    Nginx -->|"Static React Bundle"| Browser
    Nginx -->|"Reverse Proxy /api/*"| Backend
    Backend -->|"JPA + Flyway JDBC"| MySQL
```

## 2. Backend — Modular Monolith + Layered Architecture
Base package: `com.soquay`
- `config/`: `AppProperties`, `JpaConfig`, `OpenApiConfig`.
- `common/`: `BaseEntity`, `ApiResponse`, `ErrorCode`, `AppException`, `GlobalExceptionHandler`, `TokenHashUtil`, `TimeUtil`.
- `security/`: `SecurityConfig`, `JwtService`, `JwtAuthenticationFilter`, `OriginValidationFilter`, `LoginRateLimiter`, `RestAuthenticationEntryPoint`, `RestAccessDeniedHandler`.
- `modules/user/`: `User`, `UserRole`, `UserStatus`, `UserRepository`, `UserResponse`, `UserMapper`, `UserService`.
- `modules/auth/`: `RefreshToken`, `RefreshTokenRepository`, `RegisterRequest`, `LoginRequest`, `AuthResponse`, `AuthService`, `AuthController`.

## 3. Luồng bảo mật Authentication
1. **Access Token (JWT HS256, 15 phút):** Chỉ lưu trong bộ nhớ RAM phía Frontend (Zustand), gửi qua header `Authorization: Bearer <token>`.
2. **Refresh Token (7 ngày):** Sinh ngẫu nhiên bằng `SecureRandom`, chỉ lưu bản băm `SHA-256` trong bảng `refresh_tokens` và trả về trình duyệt dưới dạng `HttpOnly Cookie` (`Path=/api/v1/auth`, `SameSite=Lax`, `Secure` theo biến môi trường).
3. **Refresh Token Rotation & Reuse Detection:** Mỗi lần gọi `/api/v1/auth/refresh`, token cũ bị thu hồi và token mới được cấp. Nếu token cũ bị dùng lại, toàn bộ phiên hoạt động của người dùng bị thu hồi ngay lập tức.
4. **Concurrent 401 Queue (Frontend):** Axios Interceptor gom các request 401 đồng thời vào hàng đợi trong khi chỉ thực hiện duy nhất 1 lời gọi `/api/v1/auth/refresh`, tránh vòng lặp vô hạn.
5. **Khôi phục phiên khi reload trang:** `useSessionRestore` gọi `/api/v1/auth/refresh` trước khi `ProtectedRoute` hiển thị Dashboard; nếu cookie hết hạn, người dùng được điều hướng về `/login`.

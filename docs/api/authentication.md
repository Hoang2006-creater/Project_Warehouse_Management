# Tài liệu API Authentication — Sổ Quầy (v1)

Base URL:
- Qua Docker / Nginx proxy: `http://localhost:3002/api/v1/auth`
- Trực tiếp Backend: `http://localhost:8084/api/v1/auth`
- Swagger UI: `http://localhost:8084/swagger-ui.html`

## Chuẩn cấu trúc Response

### Thành công
```json
{
  "success": true,
  "message": "Đăng nhập thành công",
  "data": {},
  "timestamp": "2026-12-14T10:00:00+07:00"
}
```

### Thất bại
```json
{
  "success": false,
  "code": "VALIDATION_ERROR",
  "message": "Dữ liệu không hợp lệ",
  "errors": {
    "email": "Email không đúng định dạng"
  },
  "timestamp": "2026-12-14T10:00:00+07:00"
}
```

### Bảng mã HTTP
| HTTP Status | Ý nghĩa |
| :--- | :--- |
| `200 OK` | Xử lý thành công |
| `201 Created` | Đăng ký tài khoản mới thành công |
| `400 Bad Request` | Dữ liệu đầu vào không hợp lệ |
| `401 Unauthorized` | Chưa xác thực, sai thông tin đăng nhập, hoặc token hết hạn / bị thu hồi |
| `403 Forbidden` | Tài khoản bị khóa / chưa kích hoạt, hoặc nguồn truy cập không hợp lệ |
| `409 Conflict` | Email hoặc số điện thoại đã tồn tại |
| `429 Too Many Requests` | Đăng nhập sai vượt quá giới hạn cho phép |
| `500 Internal Server Error` | Lỗi hệ thống |

---

## Danh sách Endpoints

### 1. Đăng ký tài khoản — `POST /api/v1/auth/register`
- **Auth:** Public
- **Role mặc định:** `OWNER` (mọi trường `role` truyền lên sẽ bị bỏ qua; không cho phép tự đăng ký `SYSTEM_ADMIN`)
- **Request Body:**
```json
{
  "fullName": "Vũ Đức Huy Hoàng",
  "email": "hoang@example.com",
  "phone": "0987654321",
  "password": "ExamplePassword123!",
  "confirmPassword": "ExamplePassword123!"
}
```
- **Response (`201 Created`):** Trả về thông tin `UserResponse` (không bao gồm `passwordHash`).

### 2. Đăng nhập — `POST /api/v1/auth/login`
- **Auth:** Public (giới hạn 5 lần thất bại / 15 phút theo cặp `email + IP`)
- **Request Body:**
```json
{
  "email": "hoang@example.com",
  "password": "ExamplePassword123!"
}
```
- **Response (`200 OK`):**
  - Body chứa `accessToken` (JWT HS256, hạn 15 phút), `tokenType: "Bearer"`, `expiresIn: 900`, `user`.
  - Header `Set-Cookie`: `so_quay_refresh_token=...; Path=/api/v1/auth; HttpOnly; SameSite=Lax; Max-Age=604800` (thêm `Secure` khi `COOKIE_SECURE=true`).

### 3. Làm mới Access Token — `POST /api/v1/auth/refresh`
- **Auth:** HttpOnly Cookie `so_quay_refresh_token` + Origin/Referer validation
- **Cơ chế:** **Refresh Token Rotation** — thu hồi token cũ và cấp cặp Access Token + Refresh Token mới. Nếu phát hiện tái sử dụng token đã bị thu hồi, hệ thống tự động thu hồi toàn bộ phiên đang hoạt động của người dùng đó và trả về `401`.
- **Response (`200 OK`):** `AuthResponse` mới + `Set-Cookie` mới.

### 4. Đăng xuất — `POST /api/v1/auth/logout`
- **Auth:** HttpOnly Cookie `so_quay_refresh_token`
- **Hành vi:** Đánh dấu `revoked_at` trong bảng `refresh_tokens` và gửi `Set-Cookie` với `Max-Age=0` để xóa cookie phía trình duyệt.
- **Response (`200 OK`):** `{ "success": true, "message": "Đăng xuất thành công", ... }`

### 5. Thông tin tài khoản hiện tại — `GET /api/v1/auth/me`
- **Auth:** Header `Authorization: Bearer <accessToken>`
- **Response (`200 OK`):** `UserResponse` của người dùng đang đăng nhập.

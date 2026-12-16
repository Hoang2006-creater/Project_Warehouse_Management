# Tài liệu API Onboarding — Sổ Quầy (v1)

Tất cả endpoint yêu cầu JWT Bearer Token (`Authorization: Bearer <accessToken>`). Tiến độ thiết lập được lưu trực tiếp trong bảng `stores` (`onboarding_step`, `onboarding_completed`) để người dùng đăng nhập lại hoặc reload trang tiếp tục đúng bước đang dở.

## Các bước Onboarding
1. `STORE_INFO` → `/onboarding/store`
2. `BUSINESS_TYPE` → `/onboarding/business-type`
3. `CATEGORIES` → `/onboarding/categories`
4. `COMPLETED` → `/dashboard`

---

## Danh sách Endpoints

### `GET /api/v1/onboarding/status`
Trả về trạng thái thiết lập hiện tại, thông tin cửa hàng (nếu đã tạo), số lượng danh mục và số lượng sản phẩm thực tế:
```json
{
  "success": true,
  "message": "Lấy trạng thái thiết lập thành công",
  "data": {
    "hasStore": true,
    "onboardingCompleted": false,
    "currentStep": "BUSINESS_TYPE",
    "store": { "id": 1, "name": "Cà phê Mộc", "businessType": null },
    "categoryCount": 0,
    "productCount": 0
  }
}
```

### `PUT /api/v1/onboarding/store`
Lưu Bước 1 (Thông tin cửa hàng) — idempotent, không tạo trùng cửa hàng. Chuyển `currentStep` sang `BUSINESS_TYPE`.

### `PUT /api/v1/onboarding/business-type`
Lưu Bước 2 (Loại hình kinh doanh):
```json
{ "businessTypeId": 1 }
```
Chuyển `currentStep` sang `CATEGORIES`. Không xóa danh mục/sản phẩm cũ nếu đổi loại hình.

### `PUT /api/v1/onboarding/categories`
Lưu Bước 3 (Danh mục gợi ý hoặc danh mục tùy chỉnh, bỏ qua các tên trùng trong cửa hàng):
```json
{
  "categories": [
    { "name": "Cà phê", "description": "Cà phê pha phin", "sortOrder": 1 },
    { "name": "Trà", "description": "Trà trái cây", "sortOrder": 2 }
  ]
}
```

### `POST /api/v1/onboarding/complete`
Đánh dấu `onboardingCompleted = true` và `onboardingStep = COMPLETED` (yêu cầu đã chọn `businessType`). Cho phép hoàn tất ngay cả khi chưa thêm danh mục hoặc chưa có sản phẩm nào.

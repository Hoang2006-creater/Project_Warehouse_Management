# Tài liệu API Cửa hàng & Loại hình kinh doanh — Sổ Quầy (v1)

Tất cả endpoint yêu cầu JWT Bearer Token (`Authorization: Bearer <accessToken>`). Quyền sở hữu cửa hàng luôn được xác thực theo `ownerId` trong JWT (không tin `ownerId` từ client).

## 1. Loại hình kinh doanh (`Business Types`)

### `GET /api/v1/business-types`
Trả về danh sách loại hình kinh doanh đang hoạt động (mặc định 11 loại hình: `COFFEE`, `FOOD`, `GIO_CHA`, `GROCERY`, `BAKERY`, `MILK_TEA`, `FRESH_FOOD`, `FASHION`, `COSMETICS`, `RETAIL`, `OTHER`), sắp xếp theo `sortOrder ASC`.

### `GET /api/v1/business-types/{id}`
Trả về chi tiết một loại hình kinh doanh. Trả `404 BUSINESS_TYPE_NOT_FOUND` nếu không tồn tại.

### `GET /api/v1/business-types/{id}/suggested-categories`
Trả về danh mục sản phẩm gợi ý tương ứng với loại hình kinh doanh (ví dụ `COFFEE`: Cà phê, Trà, Nước ép, Sinh tố, Đá xay, Bánh ngọt, Topping; `GIO_CHA`: Giò lụa, Giò bò, Giò tai, Chả quế, Chả cốm, Nem chua, Thực phẩm khác).

---

## 2. Cửa hàng (`Stores`)

### `POST /api/v1/stores`
Tạo mới cửa hàng chính của chủ tài khoản (hoặc cập nhật idempotent nếu cửa hàng chính đang hoạt động đã tồn tại, ngăn tạo trùng cửa hàng khi gửi lại request).

```json
{
  "name": "Cà phê Mộc",
  "phone": "0987654321",
  "email": "moc@example.com",
  "address": "12 Nguyễn Huệ, Quận 1, TP.HCM",
  "logoUrl": "https://example.com/logo.png",
  "description": "Cà phê rang xay nguyên chất",
  "businessTypeId": 1
}
```

### `GET /api/v1/stores/me`
Trả về cửa hàng đang hoạt động của chủ tài khoản hiện tại. Trả `400 STORE_REQUIRED` nếu chưa thiết lập.

### `GET /api/v1/stores/{id}`
Lấy chi tiết cửa hàng theo ID. Trả `403 FORBIDDEN` nếu cửa hàng thuộc chủ sở hữu khác.

### `PUT /api/v1/stores/{id}`
Cập nhật thông tin cửa hàng theo ID (kiểm tra quyền sở hữu). Việc thay đổi `businessTypeId` không xóa danh mục hay sản phẩm đã tồn tại.

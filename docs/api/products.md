# Tài liệu API Sản phẩm & Đơn vị tính — Sổ Quầy (v1)

Tất cả endpoint yêu cầu JWT Bearer Token và cách ly dữ liệu nghiêm ngặt theo cửa hàng của người dùng đăng nhập.

## 1. Đơn vị tính (`Units`)

### `GET /api/v1/units`
Trả về danh sách 20 đơn vị tính chuẩn (`Ly`, `Cốc`, `Cái`, `Chiếc`, `Phần`, `Suất`, `Gói`, `Hộp`, `Chai`, `Lon`, `Túi`, `Thùng`, `Gram`, `Kilogram`, `Lạng`, `Mililít`, `Lít`, `Mét`, `Đôi`, `Bộ`).
- Query param tùy chọn: `unitType` (`COUNT` | `WEIGHT` | `VOLUME` | `LENGTH`).

---

## 2. Sản phẩm (`Products`)

### `GET /api/v1/products`
Danh sách sản phẩm có tìm kiếm, lọc, sắp xếp và phân trang từ Backend, kèm thống kê `totalProducts`, `activeProducts`, `inactiveProducts`.
- Query params:
  - `q`: tìm theo tên hoặc mã SKU.
  - `categoryId`: lọc theo danh mục.
  - `status`: `ACTIVE` | `INACTIVE`.
  - `minPrice`, `maxPrice`: lọc khoảng giá bán.
  - `page` (mặc định `0`), `size` (mặc định `10`, tối đa `100`).
  - `sortBy` (`createdAt`, `updatedAt`, `name`, `sku`, `sellingPrice`, `status`), `sortDir` (`asc` | `desc`).

### `GET /api/v1/products/by-price?amount=30000&excludeProductId=12`
Trả về danh sách sản phẩm đang kinh doanh (`ACTIVE`, chưa bị xóa mềm) thuộc cửa hàng hiện tại có đúng mức giá `amount`.
- `excludeProductId` (tùy chọn): loại trừ chính sản phẩm đang chỉnh sửa khi kiểm tra cảnh báo trùng giá.
- Phục vụ hiển thị cảnh báo trùng giá và chuẩn bị cho luồng đối soát QR chung ở giai đoạn sau.

### `GET /api/v1/products/{id}`
Lấy chi tiết sản phẩm (`403 FORBIDDEN` nếu thuộc cửa hàng khác).

### `POST /api/v1/products`
Tạo sản phẩm mới.
```json
{
  "name": "Cà phê sữa",
  "sku": "",
  "categoryId": 1,
  "unitId": 1,
  "sellingPrice": 30000,
  "productType": "MADE_TO_ORDER",
  "status": "ACTIVE",
  "imageUrl": "https://example.com/cfsua.jpg",
  "description": "Cà phê phin sữa đặc"
}
```
- `sku` bỏ trống → tự sinh mã ngẫu nhiên theo tiền tố tên + 6 ký tự ngẫu nhiên (không dùng `COUNT(*)`).
- Trùng SKU trong cùng cửa hàng → `409 PRODUCT_SKU_ALREADY_EXISTS`.
- `sellingPrice < 0` → `400 VALIDATION_ERROR`.
- Cho phép nhiều sản phẩm cùng `sellingPrice` (không chặn lưu).
- Gán `categoryId` thuộc cửa hàng khác → `403 FORBIDDEN`.

### `PUT /api/v1/products/{id}`
Cập nhật toàn bộ thông tin sản phẩm.

### `PATCH /api/v1/products/{id}/price`
Chỉnh nhanh giá bán: `{ "sellingPrice": 32000 }`.

### `PATCH /api/v1/products/{id}/status`
Đổi trạng thái bán: `{ "status": "INACTIVE" }`.

### `DELETE /api/v1/products/{id}`
Xóa mềm sản phẩm (`deleted_at = NOW()`, `active_marker = NULL`).

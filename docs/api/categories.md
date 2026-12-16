# Tài liệu API Danh mục sản phẩm — Sổ Quầy (v1)

Tất cả endpoint yêu cầu JWT Bearer Token và chỉ thao tác trong phạm vi cửa hàng của chủ tài khoản hiện tại.

## Danh sách Endpoints

### `GET /api/v1/categories`
Lấy danh sách danh mục chưa bị xóa mềm của cửa hàng hiện tại kèm `productCount` (truy vấn nhóm không N+1).
- Query params tùy chọn: `q` (tìm theo tên), `status` (`ACTIVE` | `INACTIVE`).

### `GET /api/v1/categories/{id}`
Lấy chi tiết một danh mục thuộc cửa hàng hiện tại (`403 FORBIDDEN` nếu thuộc cửa hàng khác).

### `POST /api/v1/categories`
Tạo danh mục mới. Không cho phép trùng tên (không phân biệt hoa/thường) trong cùng cửa hàng (`409 CATEGORY_ALREADY_EXISTS`); hai cửa hàng khác nhau có thể dùng cùng tên.
```json
{
  "name": "Cà phê",
  "description": "Cà phê truyền thống và espresso",
  "sortOrder": 1,
  "status": "ACTIVE"
}
```

### `PUT /api/v1/categories/{id}`
Cập nhật thông tin danh mục (`name`, `description`, `imageUrl`, `sortOrder`, `status`).

### `PATCH /api/v1/categories/{id}/status`
Bật/tắt trạng thái hoạt động:
```json
{ "status": "INACTIVE" }
```

### `DELETE /api/v1/categories/{id}`
Xóa mềm danh mục (`deleted_at = NOW()`, `active_marker = NULL`).
- Nếu danh mục vẫn còn sản phẩm chưa bị xóa mềm → trả về `409 CATEGORY_IN_USE` cùng thông báo rõ số lượng sản phẩm cần xử lý trước.
- Sau khi xóa mềm, cửa hàng có thể tạo lại danh mục mới với tên cũ.

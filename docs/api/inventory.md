# API Tài liệu — Tổng quan Tồn kho & Lịch sử Biến động Kho

Yêu cầu xác thực: **Bearer JWT**. Tất cả dữ liệu chỉ thuộc cửa hàng mà người dùng hiện tại sở hữu.

---

## 1. Danh sách tồn kho hợp nhất

- **Endpoint:** `GET /api/v1/inventory`
- Bao gồm toàn bộ **Nguyên liệu** (`INGREDIENT`) và **Sản phẩm bán trực tiếp** (`PRODUCT` có `productType = DIRECT_SALE`). Sản phẩm pha chế (`MADE_TO_ORDER`) không xuất hiện trong tồn kho trực tiếp mà được quản lý qua nguyên liệu.
- **Query Params:**
  - `q` (optional): Tìm theo mã hoặc tên mặt hàng.
  - `itemType` (optional): `PRODUCT` | `INGREDIENT`.
  - `stockStatus` (optional): `IN_STOCK` | `LOW_STOCK` | `OUT_OF_STOCK`.
  - `page` (default `0`), `size` (default `10`).
  - `sortBy` (`updatedAt`, `quantity`, `totalValue`, `averageCost`, `name`), `sortDir` (`asc` | `desc`).
- **Quy tắc xác định `stockStatus`:**
  - `quantity == 0` → `OUT_OF_STOCK` (Hết hàng)
  - `quantity > 0` và `quantity <= minimumStock` → `LOW_STOCK` (Sắp hết)
  - Còn lại → `IN_STOCK` (Còn hàng)

---

## 2. Chi tiết một bản ghi tồn kho

- **Endpoint:** `GET /api/v1/inventory/{id}`
- Trả về `InventoryResponse` (kiểm tra quyền sở hữu `store_id`).

---

## 3. KPI Tổng quan tồn kho

- **Endpoint:** `GET /api/v1/inventory/summary`
- **Response (`200 OK`):**
```json
{
  "success": true,
  "data": {
    "totalItems": 12,
    "directSaleProductCount": 4,
    "ingredientCount": 8,
    "totalInventoryValue": 4850000.000000,
    "lowStockCount": 2,
    "outOfStockCount": 1
  }
}
```

---

## 4. Danh sách mặt hàng sắp hết / hết hàng

- **Endpoint:** `GET /api/v1/inventory/low-stock?limit=10`
- Trả về tối đa `limit` mặt hàng có trạng thái `OUT_OF_STOCK` (ưu tiên đầu tiên) hoặc `LOW_STOCK` của cửa hàng hiện tại. Dùng trên Dashboard và màn hình Tồn kho.

---

## 5. Lịch sử biến động kho (Sổ cái bất biến)

### 5.1. Toàn bộ lịch sử biến động của cửa hàng
- **Endpoint:** `GET /api/v1/inventory-movements` *(alias: `GET /api/v1/inventory/movements`)*

---

## 6. Quy đổi đơn vị tùy chỉnh theo từng mặt hàng (`unit_conversions`)

- `GET /api/v1/inventory/unit-conversions` — Danh sách cấu hình quy đổi riêng của cửa hàng (VD: `1 Hộp = 1000 ml` cho Sữa tươi, `1 Thùng = 24 Chai` cho nước ngọt).
- `POST /api/v1/inventory/unit-conversions` — Tạo/cập nhật hệ số quy đổi (`ingredientId` hoặc `productId`, `fromUnitId`, `conversionFactor > 0`).
- `DELETE /api/v1/inventory/unit-conversions/{conversionId}` — Xóa cấu hình quy đổi.
- **Query Params:**
  - `q` (optional): Tìm theo mã phiếu (`PN202612170001`), mã mặt hàng hoặc tên mặt hàng.
  - `itemType` (optional): `PRODUCT` | `INGREDIENT`.
  - `movementType` (optional): `STOCK_IN` (giai đoạn T04).
  - `fromDate`, `toDate` (optional, ISO-8601 Instant): Lọc theo khoảng thời gian.
  - `page` (default `0`), `size` (default `15`).

### 5.2. Chi tiết một bản ghi biến động
- **Endpoint:** `GET /api/v1/inventory-movements/{id}`

### 5.3. Lịch sử biến động theo một bản ghi tồn kho cụ thể
- **Endpoint:** `GET /api/v1/inventory/{id}/movements`

> **Tính bất biến:** Không cung cấp API `PUT`/`PATCH`/`DELETE` cho `inventory_movements`. Bản ghi chỉ được tạo tự động bên trong transaction xác nhận phiếu nhập kho.

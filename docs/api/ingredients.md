# API Tài liệu — Quản lý Nguyên liệu (Ingredients)

Base URL: `/api/v1/ingredients`  
Yêu cầu xác thực: **Bearer JWT** (cửa hàng hiện tại được xác định từ `ownerId` trong JWT, tuyệt đối không tin `storeId` từ Frontend).

---

## 1. Danh sách nguyên liệu (Phân trang, Tìm kiếm, Lọc, Thống kê KPI)

- **Endpoint:** `GET /api/v1/ingredients`
- **Query Params:**
  - `q` (optional): Tìm theo tên hoặc mã nguyên liệu (`NL000001`).
  - `status` (optional): `ACTIVE` | `INACTIVE`.
  - `unitId` (optional): Lọc theo đơn vị tính gốc.
  - `page` (default `0`), `size` (default `10`, tối đa `100`).
  - `sortBy` (`createdAt`, `name`, `code`, `minimumStock`), `sortDir` (`asc` | `desc`).
- **Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Lấy danh sách nguyên liệu thành công",
  "data": {
    "page": {
      "items": [
        {
          "id": 1,
          "storeId": 10,
          "code": "NL000001",
          "name": "Cà phê hạt Robusta",
          "description": "Rang mộc",
          "imageUrl": null,
          "unitId": 13,
          "unitCode": "GRAM",
          "unitName": "Gram",
          "unitSymbol": "g",
          "unitType": "WEIGHT",
          "minimumStock": 1000.000000,
          "currentQuantity": 2000.000000,
          "averageCost": 120.00000000,
          "totalValue": 240000.000000,
          "stockStatus": "IN_STOCK",
          "inventoryId": 5,
          "hasReceiptHistory": true,
          "status": "ACTIVE",
          "createdAt": "2026-12-17T03:00:00Z",
          "updatedAt": "2026-12-17T03:05:00Z"
        }
      ],
      "page": 0,
      "size": 10,
      "totalElements": 1,
      "totalPages": 1,
      "hasNext": false,
      "hasPrevious": false
    },
    "totalIngredients": 1,
    "activeIngredients": 1,
    "lowStockIngredients": 0,
    "outOfStockIngredients": 0
  }
}
```

---

## 2. Chi tiết nguyên liệu

- **Endpoint:** `GET /api/v1/ingredients/{id}`
- Trả về `IngredientResponse` kèm tồn kho, giá vốn bình quân hiện tại và cờ `hasReceiptHistory`.
- Trả `403 FORBIDDEN` nếu nguyên liệu thuộc cửa hàng khác, `404 NOT_FOUND` nếu không tồn tại hoặc đã xóa mềm.

---

## 3. Tạo nguyên liệu mới

- **Endpoint:** `POST /api/v1/ingredients`
- **Request Body:**
```json
{
  "name": "Cà phê hạt",
  "code": null,
  "unitId": 13,
  "minimumStock": 1000,
  "status": "ACTIVE",
  "imageUrl": null,
  "description": "Cà phê rang mộc pha phin"
}
```
- **Quy tắc nghiệp vụ:**
  - Nếu `code` bỏ trống, hệ thống tự sinh tuần tự bằng `CodeSequenceService` (`NL000001`, `NL000002`, ...) không dùng `COUNT(*)`.
  - Mã `code` duy nhất trong cùng cửa hàng (hỗ trợ tái sử dụng mã của bản ghi đã xóa mềm nhờ `active_marker`).
  - `minimumStock >= 0`. Không cho phép truyền trực tiếp số lượng tồn kho.

---

## 4. Cập nhật nguyên liệu

- **Endpoint:** `PUT /api/v1/ingredients/{id}`
- **Quy tắc bảo toàn dữ liệu:**
  - Nếu nguyên liệu đã có lịch sử phiếu nhập kho (`hasReceiptHistory = true`), không cho phép đổi `unitId` gốc (`409 INGREDIENT_UNIT_LOCKED`).
  - Không thể chỉnh trực tiếp số lượng tồn kho hay giá vốn qua API này.

---

## 5. Đổi trạng thái sử dụng

- **Endpoint:** `PATCH /api/v1/ingredients/{id}/status`
- **Request Body:** `{ "status": "ACTIVE" | "INACTIVE" }`

---

## 6. Xóa mềm nguyên liệu

- **Endpoint:** `DELETE /api/v1/ingredients/{id}`
- **Quy tắc:** Chặn xóa nếu `currentQuantity > 0` (`409 INGREDIENT_HAS_STOCK`). Khi xóa thành công, đặt `deleted_at = NOW()` và `active_marker = NULL`.

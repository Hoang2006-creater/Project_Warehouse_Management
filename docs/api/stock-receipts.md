# API Tài liệu — Phiếu nhập kho (Stock Receipts)

Base URL: `/api/v1/stock-receipts`  
Yêu cầu xác thực: **Bearer JWT**.

---

## 1. Danh sách phiếu nhập kho

- **Endpoint:** `GET /api/v1/stock-receipts`
- **Query Params:**
  - `q` (optional): Tìm theo mã phiếu (`PN202612170001`) hoặc tên nhà cung cấp.
  - `status` (optional): `DRAFT` | `CONFIRMED` | `CANCELLED`.
  - `fromDate`, `toDate` (optional, ISO-8601 Instant): Lọc theo ngày nhập `receivedAt`.
  - `page` (default `0`), `size` (default `10`).

---

## 2. Chi tiết phiếu nhập kho

- **Endpoint:** `GET /api/v1/stock-receipts/{id}`
- Trả về đầy đủ thông tin phiếu và danh sách `items` (bao gồm snapshot tên mặt hàng, đơn vị nhập, đơn vị gốc, `conversionFactor`, `baseQuantity`, `unitPrice`, `baseUnitPrice`, `totalPrice`).

---

## 3. Tạo phiếu nhập kho (Trạng thái `DRAFT`)

- **Endpoint:** `POST /api/v1/stock-receipts`
- **Request Body:**
```json
{
  "supplierName": "Đại lý Cà phê Cao Nguyên",
  "supplierPhone": "0909123456",
  "supplierInvoiceNumber": "HD-2026-001",
  "receivedAt": "2026-12-17T08:00:00Z",
  "discountAmount": 40000,
  "paymentMethod": "BANK_TRANSFER",
  "idempotencyKey": "sr-uuid-001",
  "note": "Nhập hàng đầu tuần",
  "items": [
    {
      "ingredientId": 1,
      "productId": null,
      "unitId": 14,
      "quantity": 5,
      "unitPrice": 120000
    }
  ]
}
```
- **Quy tắc xác thực & tính toán tại Backend:**
  - Mã phiếu tự sinh `PNyyyyMMdd0001` theo ngày giờ Việt Nam (`Asia/Ho_Chi_Minh`) qua `CodeSequenceService`.
  - Mỗi dòng chỉ được chọn đúng 1 trong 2: `ingredientId` hoặc `productId` (`productType = DIRECT_SALE`). Từ chối sản phẩm `MADE_TO_ORDER` (`400 PRODUCT_NOT_STOCKABLE`).
  - Kiểm tra quyền sở hữu `store_id` của từng mặt hàng (`403 FORBIDDEN` nếu mặt hàng thuộc cửa hàng khác).
  - Kiểm tra `quantity > 0`, `unitPrice >= 0`, và đơn vị nhập tương thích với đơn vị gốc (`UnitConversionService`).
  - **Không tin tổng tiền từ Frontend:** Backend tự tính lại `totalPrice = quantity * unitPrice` (scale 2, `HALF_UP`) và `totalAmount = sum(totalPrice)`.
  - Phiếu `DRAFT` **chưa** thay đổi tồn kho và giá vốn.

---

## 4. Cập nhật phiếu nhập kho (`DRAFT`)

- **Endpoint:** `PUT /api/v1/stock-receipts/{id}`
- Chỉ cho phép cập nhật khi phiếu ở trạng thái `DRAFT`. Nếu phiếu đã `CONFIRMED` hoặc `CANCELLED`, trả `409 STOCK_RECEIPT_IMMUTABLE`.

---

## 5. Xác nhận nhập kho (`DRAFT` → `CONFIRMED`)

- **Endpoint:** `POST /api/v1/stock-receipts/{id}/confirm` *(alias: `POST /api/v1/stock-receipts/{id}/complete`)*
- **Xử lý nguyên tử (`@Transactional(rollbackFor = Exception.class)`):**
  1. Khóa `PESSIMISTIC_WRITE` bản ghi `stock_receipts`. Nếu trạng thái khác `DRAFT`, trả `409 STOCK_RECEIPT_ALREADY_CONFIRMED` hoặc `409 STOCK_RECEIPT_INVALID_STATUS`.
  2. Sắp xếp các dòng theo thứ tự khóa xác định (`itemType`, `itemId`) để ngăn deadlock khi nhiều phiếu nhập đồng thời cùng mặt hàng.
  3. Khóa mặt hàng gốc (`Ingredient` / `Product`) và bản ghi `Inventory` tương ứng (hoặc tạo mới nếu nhập lần đầu).
  4. Tính tồn kho mới, tổng giá trị tồn mới và giá vốn bình quân mới bằng `AverageCostService` (`BigDecimal`).
  5. Ghi lịch sử `STOCK_IN` vào `inventory_movements`.
  6. Cập nhật phiếu sang `CONFIRMED`, lưu `confirmedAt`.
  - Nếu bất kỳ dòng nào lỗi, rollback toàn bộ transaction.

---

## 6. Hủy phiếu nhập nháp (`DRAFT` → `CANCELLED`)

- **Endpoint:** `POST /api/v1/stock-receipts/{id}/cancel`
- Chỉ cho phép hủy phiếu đang ở trạng thái `DRAFT`. Không làm thay đổi tồn kho hay giá vốn.

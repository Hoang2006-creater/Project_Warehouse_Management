# Quy chuẩn Nghiệp vụ — Giá vốn Bình quân Gia quyền, Quy đổi Đơn vị & Xác nhận Nhập kho

Tài liệu này mô tả chuẩn tính toán tài chính và quản trị đồng thời cho phân hệ **T04 — Quản lý nguyên liệu & Nhập kho** của hệ thống **Sổ Quầy**.

---

## 1. Phân loại hàng hóa quản lý tồn kho

| Loại hàng hóa | Mã nghiệp vụ | Quản lý tồn kho | Ví dụ |
| :--- | :--- | :--- | :--- |
| **Sản phẩm bán trực tiếp** | `DIRECT_SALE` | Nhập kho & theo dõi tồn kho trực tiếp theo `product_id` | Coca Cola, Nước suối, Giò lụa bán theo kg |
| **Sản phẩm pha chế / chế biến** | `MADE_TO_ORDER` | Không nhập kho trực tiếp; quản lý qua `ingredients` (công thức trừ kho ở T05) | Cà phê sữa, Bạc xỉu, Trà đào |
| **Nguyên liệu** | `INGREDIENT` | Nhập kho & theo dõi tồn kho theo `ingredient_id` với đơn vị gốc | Cà phê hạt (`g`), Sữa tươi (`ml`), Ly nhựa (`cái`) |

---

## 2. Công thức Giá vốn Bình quân Gia quyền Liên hoàn (Weighted Average Cost)

Sau mỗi dòng hàng trong phiếu nhập kho được xác nhận (`CONFIRMED`):

1. **Tổng giá trị nhập của dòng hàng (VND):**
   $$\text{Giá trị nhập} = \text{Số lượng nhập} \times \text{Đơn giá nhập}$$
   *(Làm tròn tại mức thành tiền dòng theo `RoundingMode.HALF_UP`, scale = 2, khớp với tổng tiền trên phiếu nhập).*

2. **Quy đổi số lượng nhập về đơn vị gốc:**
   $$\text{Số lượng nhập gốc} = \text{Số lượng nhập} \times \text{Hệ số quy đổi}$$

3. **Cập nhật tồn kho & giá vốn (`AverageCostService`):**
   $$\text{Số lượng tồn mới} = \text{Số lượng tồn cũ} + \text{Số lượng nhập gốc}$$
   $$\text{Giá trị tồn mới} = \text{Giá trị tồn cũ} + \text{Giá trị nhập}$$
   $$\text{Giá vốn bình quân mới} = \frac{\text{Giá trị tồn mới}}{\text{Số lượng tồn mới}}$$

### Ví dụ đối chiếu
- **Ví dụ 1 (Cùng đơn vị):**
  - Tồn cũ: `10 kg`, giá vốn `100.000 đ/kg` → Giá trị tồn cũ = `1.000.000 đ`.
  - Nhập thêm: `5 kg × 130.000 đ/kg` = `650.000 đ`.
  - Kết quả: Tồn mới = `15 kg`, Giá trị tồn mới = `1.650.000 đ`, Giá vốn bình quân = `1.650.000 / 15 = 110.000 đ/kg`.
- **Ví dụ 2 (Quy đổi đơn vị `kg → g`):**
  - Nguyên liệu *Cà phê hạt* có đơn vị gốc `Gram`.
  - Nhập `5 kg` với đơn giá `120.000 đ/kg` → Giá trị nhập = `600.000 đ`, Hệ số = `1000`.
  - Kết quả: Tồn kho = `5.000 g`, Giá trị tồn = `600.000 đ`, Giá vốn bình quân = `600.000 / 5.000 = 120 đ/g`.

---

## 3. Quy chuẩn `BigDecimal` (Precision, Scale & RoundingMode)

Hệ thống **tuyệt đối không dùng `float`/`double`** cho số lượng, giá vốn và tiền tệ:

| Trường dữ liệu | Kiểu MySQL | Scale trong Java | `RoundingMode` | Ghi chú |
| :--- | :--- | :--- | :--- | :--- |
| `quantity`, `minimum_stock`, `base_quantity`, `conversion_factor` | `DECIMAL(19, 6)` | `6` | `HALF_UP` | Giữ độ chính xác cao khi quy đổi khối lượng/thể tích |
| `average_cost`, `unit_price`, `base_unit_price` | `DECIMAL(24, 8)` | `8` | `HALF_UP` | Tránh làm tròn giá vốn quá sớm (đặc biệt với đơn vị `g`, `ml`) |
| `total_value` | `DECIMAL(24, 6)` | `6` | `HALF_UP` | Cơ sở đối chiếu trực tiếp của tồn kho (`total_value` cộng dồn chính xác) |
| `total_price`, `total_amount` | `DECIMAL(19, 2)` | `2` | `HALF_UP` | Thành tiền dòng hàng & tổng giá trị phiếu nhập (VND) |

- **Xử lý tồn kho ban đầu = 0:** `quantity_before = 0`, `total_value_before = 0`, `average_cost_before = 0` → `average_cost_after = incoming_value / incoming_base_qty`.
- **Chống chia cho 0:** Nếu `newQuantity <= 0`, giá vốn đặt về `0` (và validate `quantity > 0` ngay từ tầng request & DB constraint).
- **Quy tắc kế toán:** Nhập kho **không** thay đổi giá bán (`products.selling_price`), **không** ghi nhận doanh thu và **không** trừ thẳng toàn bộ tiền nhập hàng vào lãi gộp ngày nhập.

---

## 4. Bảng Quy đổi Đơn vị Tính (`UnitConversionService`)

Chỉ cho phép quy đổi trong cùng nhóm đo lường chuẩn:

| Nhóm (`unit_type`) | Quy đổi được hỗ trợ | Hệ số sang đơn vị nhỏ nhất |
| :--- | :--- | :--- |
| `WEIGHT` | `KILOGRAM` ↔ `LANG` ↔ `GRAM` | `1 kg = 10 lạng = 1000 g`; `1 lạng = 100 g` |
| `VOLUME` | `LIT` ↔ `MILILIT` | `1 lít = 1000 ml` |
| `COUNT`, `LENGTH` | Chỉ cho phép nhập đúng đơn vị gốc | `1` |

- Không tự động quy đổi `Hộp → ml`, `Chai → lít`, `Gói → kg` khi chưa có cấu hình quy cách riêng. Mọi yêu cầu quy đổi khác nhóm trả `400 UNIT_CONVERSION_NOT_SUPPORTED`.
- Mỗi dòng `stock_receipt_items` lưu đầy đủ `unit_id`, `base_unit_id`, `unit_name_snapshot`, `base_unit_name_snapshot`, `conversion_factor`, `base_quantity`, `base_unit_price` để lịch sử không bao giờ sai lệch.

---

## 5. Luồng Xác nhận Phiếu nhập & Chống Race Condition

```mermaid
sequenceDiagram
    participant Client as Frontend (NH4-21)
    participant API as StockReceiptService (@Transactional)
    participant DB as MySQL 8 (InnoDB)

    Client->>API: POST /api/v1/stock-receipts/{id}/confirm
    API->>DB: SELECT stock_receipts FOR UPDATE (PESSIMISTIC_WRITE)
    alt Status != DRAFT
        API-->>Client: 409 Conflict (Không cộng kho lần 2)
    else Status == DRAFT
        API->>API: Sắp xếp dòng theo (itemType, itemId) chống deadlock
        loop Từng dòng hàng
            API->>DB: Lock Ingredient/Product FOR UPDATE
            API->>DB: Lock hoặc Insert Inventory (UNIQUE store+item)
            API->>API: AverageCostService.applyStockIn()
            API->>DB: UPDATE inventories & INSERT inventory_movements
        end
        API->>DB: UPDATE stock_receipts SET status='CONFIRMED', confirmed_at=NOW()
        API-->>Client: 200 OK (StockReceiptResponse)
    end
```

- **Chống nhấn xác nhận 2 lần / 2 request đồng thời cùng 1 phiếu:** Dòng `stock_receipts` bị khóa `PESSIMISTIC_WRITE`; request thứ hai chờ transaction đầu commit rồi thấy `status = CONFIRMED` → trả `409 Conflict`, tuyệt đối không cộng tồn kho 2 lần.
- **Chống 2 phiếu đồng thời nhập cùng 1 mặt hàng & tạo bản ghi tồn kho đầu tiên:** Khóa mặt hàng cha (`Ingredient`/`Product` `FOR UPDATE`) trước khi tra cứu/tạo `Inventory` kết hợp `UNIQUE (store_id, ingredient_id)` và `UNIQUE (store_id, product_id)` giúp serialize cập nhật tồn kho, không mất dữ liệu (`lost update`) và không deadlock.

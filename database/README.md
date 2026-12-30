# Sổ Quầy — Database Module (`database/`)

Thư mục quản lý tập trung toàn bộ tài sản Cơ sở dữ liệu (**MySQL 8 + Flyway**) cho dự án **Sổ Quầy**, tách riêng ngang hàng với `backend/` và `frontend/`.

## 1. Cấu trúc thư mục

```text
database/
├── migrations/                               # Flyway SQL migrations (nguồn chân lý duy nhất)
│   ├── V1__create_auth_tables.sql            # Bảng users, refresh_tokens
│   ├── V2__add_google_authentication.sql     # Nullable password_hash + bảng user_identities
│   ├── V3__create_business_types_and_stores.sql  # Bảng business_types, stores (onboarding)
│   ├── V4__create_units_categories_products.sql  # Bảng units, categories, products (soft delete)
│   ├── V5__seed_business_types_and_units.sql     # Dữ liệu mặc định 11 loại hình & 20 đơn vị tính
│   ├── V6__create_ingredients.sql                # Bảng code_sequences, ingredients & products.minimum_stock
│   ├── V7__create_inventory_tables.sql           # Bảng inventories (single source of truth tồn & giá vốn)
│   ├── V8__create_stock_receipts.sql             # Bảng stock_receipts & stock_receipt_items (snapshot)
│   ├── V9__create_inventory_movements.sql        # Bảng inventory_movements (sổ cái biến động bất biến)
│   ├── V10__enhance_stock_receipts_and_unit_conversions.sql # Chiết khấu, thanh toán, idempotency & unit_conversions
│   ├── V11__create_recipes_and_stock_issues.sql             # Bảng product_recipes, stock_issues, stock_issue_items (T05)
│   ├── V12__create_orders_tables.sql                        # Bảng orders, order_items snapshot giá bán & giá vốn (T08)
│   └── V13__create_bank_qr_and_transactions.sql             # Bảng store_payment_configs, bank_transactions (T06 & T07)
├── seeds/                                    # Dữ liệu mẫu phát triển (chạy thủ công, KHÔNG auto-run)
│   └── dev_sample_users.sql
├── queries/                                  # Câu truy vấn kiểm tra & vận hành
│   └── auth_inspection.sql
├── diagrams/                                 # Sơ đồ ERD cập nhật
│   └── erd.md
├── backups/                                  # Sao lưu cục bộ (được .gitignore, giữ .gitkeep)
│   └── .gitkeep
└── README.md
```

## 2. Cơ chế tích hợp với Backend & Flyway
- **Gradle `processResources`:** `backend/build.gradle` đóng gói `../database/migrations/**/*.sql` vào `classpath:db/migration` trong JAR.
- **Hibernate Validation:** `spring.jpa.hibernate.ddl-auto=validate` đảm bảo Entity luôn khớp schema thực tế.
- **Không chạy trùng lặp:** Không mount `database/migrations/` vào `/docker-entrypoint-initdb.d`. Chỉ duy nhất Flyway thực thi migration.

## 3. Chạy Database độc lập & Kết nối MySQL Workbench
```powershell
docker compose up -d mysql
```
- **Host:** `127.0.0.1` · **Port:** `3309` · **Schema:** `so_quay` · **User/Pass:** theo `.env`.

## 4. Quy tắc an toàn dữ liệu & Tạo Migration mới
- Tạo file mới theo chuẩn `V<version>__<mo_ta>.sql` (ví dụ `V14__...sql`).
- **Tuyệt đối không sửa** migration `V1`–`V13` đã áp dụng (giữ nguyên Flyway checksum).
- Không chạy `docker compose down -v`, `docker system prune --volumes` hay `flyway clean`.
- Xem sơ đồ bảng chi tiết tại [diagrams/erd.md](diagrams/erd.md).

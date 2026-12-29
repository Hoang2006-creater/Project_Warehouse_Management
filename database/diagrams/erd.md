# Sơ đồ ERD — Cơ sở dữ liệu Sổ Quầy (T01 Auth + T02/T03 Catalog + T04 Inventory & Average Cost)

Database: `so_quay` · Engine: **MySQL 8 (InnoDB)** · Charset: `utf8mb4` · Collation: `utf8mb4_unicode_ci`

## Mermaid ERD

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "has many"
    users ||--o{ user_identities : "links providers"
    users ||--o{ stores : "owns"
    users ||--o{ stock_receipts : "creates"
    users ||--o{ inventory_movements : "performs"
    business_types ||--o{ stores : "classifies"
    stores ||--o{ code_sequences : "tracks codes"
    stores ||--o{ categories : "has"
    stores ||--o{ products : "sells"
    stores ||--o{ ingredients : "uses"
    stores ||--o{ inventories : "holds stock"
    stores ||--o{ stock_receipts : "receives"
    stores ||--o{ inventory_movements : "audits"
    categories ||--o{ products : "groups"
    units ||--o{ products : "measures"
    units ||--o{ ingredients : "base unit"
    units ||--o{ stock_receipt_items : "input/base unit"
    products ||--o| inventories : "direct sale stock"
    ingredients ||--o| inventories : "ingredient stock"
    stock_receipts ||--|{ stock_receipt_items : "contains"
    inventories ||--o{ inventory_movements : "logs"

    users {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR_100 full_name "NOT NULL"
        VARCHAR_255 email UK "UNIQUE, NOT NULL"
        VARCHAR_20 phone UK "UNIQUE, NULL"
        VARCHAR_255 password_hash "NULL for Google-only"
        VARCHAR_500 avatar_url "NULL"
        VARCHAR_30 role "SYSTEM_ADMIN | OWNER"
        VARCHAR_30 status "ACTIVE | INACTIVE | LOCKED"
        DATETIME_6 created_at "NOT NULL"
        DATETIME_6 updated_at "NOT NULL"
        DATETIME_6 last_login_at "NULL"
    }

    refresh_tokens {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT user_id FK "-> users(id)"
        VARCHAR_64 token_hash UK "SHA-256 hex"
        DATETIME_6 expires_at "NOT NULL"
        DATETIME_6 revoked_at "NULL"
        DATETIME_6 created_at "NOT NULL"
    }

    user_identities {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT user_id FK "-> users(id)"
        VARCHAR_30 provider "GOOGLE"
        VARCHAR_255 provider_user_id "Google sub"
        DATETIME_6 created_at "NOT NULL"
    }

    business_types {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR_50 code UK "COFFEE | GIO_CHA | ..."
        VARCHAR_100 name "NOT NULL"
        VARCHAR_500 description "NULL"
        VARCHAR_100 icon "Lucide icon key"
        VARCHAR_20 status "ACTIVE | INACTIVE"
        INT sort_order "DEFAULT 0"
    }

    stores {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT owner_id FK "-> users(id)"
        BIGINT business_type_id FK "NULL while onboarding -> business_types(id)"
        VARCHAR_150 name "NOT NULL"
        VARCHAR_500 description "NULL"
        VARCHAR_20 phone "NULL"
        VARCHAR_255 email "NULL"
        VARCHAR_500 address "NULL"
        VARCHAR_500 logo_url "NULL"
        VARCHAR_10 currency "DEFAULT VND"
        VARCHAR_50 timezone "DEFAULT Asia/Ho_Chi_Minh"
        VARCHAR_50 onboarding_step "STORE_INFO | BUSINESS_TYPE | CATEGORIES | COMPLETED"
        BOOLEAN onboarding_completed "DEFAULT FALSE"
        VARCHAR_20 status "ACTIVE | INACTIVE"
    }

    code_sequences {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT store_id FK "-> stores(id)"
        VARCHAR_64 seq_key "INGREDIENT | RECEIPT_yyyyMMdd"
        BIGINT current_seq_value "Atomic sequence counter"
    }

    units {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR_30 code UK "LY | GRAM | KILOGRAM | ..."
        VARCHAR_100 name "NOT NULL"
        VARCHAR_20 symbol "ly | g | kg | ..."
        VARCHAR_30 unit_type "COUNT | WEIGHT | VOLUME | LENGTH"
        VARCHAR_20 status "ACTIVE | INACTIVE"
    }

    categories {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT store_id FK "-> stores(id)"
        VARCHAR_150 name "NOT NULL"
        VARCHAR_150 normalized_name "UK with store_id & active_marker"
        VARCHAR_500 description "NULL"
        VARCHAR_500 image_url "NULL"
        INT sort_order "DEFAULT 0"
        VARCHAR_20 status "ACTIVE | INACTIVE"
        DATETIME_6 deleted_at "NULL (soft delete)"
        INT active_marker "1 active / NULL deleted"
    }

    products {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT store_id FK "-> stores(id)"
        BIGINT category_id FK "NULL -> categories(id)"
        BIGINT unit_id FK "-> units(id)"
        VARCHAR_100 sku "UK with store_id & active_marker"
        VARCHAR_200 name "NOT NULL"
        TEXT description "NULL"
        VARCHAR_500 image_url "NULL"
        DECIMAL_19_2 selling_price "NOT NULL, CHECK >= 0 (allows duplicates)"
        DECIMAL_19_6 minimum_stock "DEFAULT 0 (V6, for DIRECT_SALE)"
        VARCHAR_30 product_type "DIRECT_SALE | MADE_TO_ORDER"
        VARCHAR_20 status "ACTIVE | INACTIVE"
        DATETIME_6 deleted_at "NULL (soft delete)"
        INT active_marker "1 active / NULL deleted"
    }

    ingredients {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT store_id FK "-> stores(id)"
        BIGINT unit_id FK "-> units(id) base unit"
        VARCHAR_100 code "UK with store_id & active_marker (NL000001)"
        VARCHAR_200 name "NOT NULL"
        TEXT description "NULL"
        VARCHAR_500 image_url "NULL"
        DECIMAL_19_6 minimum_stock "DEFAULT 0, CHECK >= 0"
        VARCHAR_20 status "ACTIVE | INACTIVE"
        DATETIME_6 deleted_at "NULL (soft delete)"
        INT active_marker "1 active / NULL deleted"
    }

    inventories {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT store_id FK "-> stores(id)"
        BIGINT product_id FK "NULL -> products(id), XOR ingredient_id"
        BIGINT ingredient_id FK "NULL -> ingredients(id), XOR product_id"
        DECIMAL_19_6 quantity "DEFAULT 0, CHECK >= 0 (in base unit)"
        DECIMAL_24_8 average_cost "DEFAULT 0, CHECK >= 0 (per base unit)"
        DECIMAL_24_6 total_value "DEFAULT 0, CHECK >= 0"
        BIGINT version "Optimistic lock version"
        DATETIME_6 updated_at "NOT NULL"
    }

    stock_receipts {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT store_id FK "-> stores(id)"
        VARCHAR_100 receipt_code "UK(store_id, receipt_code) PNyyyyMMdd0001"
        VARCHAR_200 supplier_name "NULL"
        VARCHAR_20 supplier_phone "NULL"
        DECIMAL_19_2 total_amount "Server-recomputed, CHECK >= 0"
        TEXT note "NULL"
        VARCHAR_20 status "DRAFT | CONFIRMED | CANCELLED"
        BIGINT created_by FK "-> users(id)"
        DATETIME_6 received_at "NOT NULL"
        DATETIME_6 confirmed_at "NULL"
    }

    stock_receipt_items {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT receipt_id FK "-> stock_receipts(id)"
        BIGINT product_id FK "NULL, XOR ingredient_id"
        BIGINT ingredient_id FK "NULL, XOR product_id"
        BIGINT unit_id FK "Input unit -> units(id)"
        BIGINT base_unit_id FK "Base unit -> units(id)"
        VARCHAR_200 item_name_snapshot "Frozen at receipt time"
        VARCHAR_50 unit_name_snapshot "Frozen input unit name"
        VARCHAR_50 base_unit_name_snapshot "Frozen base unit name"
        DECIMAL_19_6 quantity "Input qty > 0"
        DECIMAL_19_6 conversion_factor "e.g. 1000 for kg->g"
        DECIMAL_19_6 base_quantity "quantity * conversion_factor"
        DECIMAL_24_8 unit_price "Input unit price >= 0"
        DECIMAL_24_8 base_unit_price "unit_price / conversion_factor"
        DECIMAL_19_2 total_price "quantity * unit_price"
    }

    inventory_movements {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT store_id FK "-> stores(id)"
        BIGINT inventory_id FK "-> inventories(id)"
        VARCHAR_30 movement_type "STOCK_IN | STOCK_OUT | SALE | RETURN | ADJUSTMENT"
        DECIMAL_19_6 quantity_before "NOT NULL"
        DECIMAL_19_6 quantity_change "NOT NULL"
        DECIMAL_19_6 quantity_after "NOT NULL"
        DECIMAL_24_8 cost_before "NOT NULL"
        DECIMAL_24_8 cost_after "NOT NULL"
        VARCHAR_50 reference_type "STOCK_RECEIPT"
        BIGINT reference_id "Receipt ID"
        VARCHAR_100 reference_code "PN202612170001"
        TEXT note "NULL"
        BIGINT created_by FK "-> users(id)"
        DATETIME_6 created_at "Immutable audit timestamp"
    }
```

## Ghi chú thiết kế
- **Cách ly đa cửa hàng (Multi-tenant):** Mọi bản ghi `categories`, `products`, `ingredients`, `inventories`, `stock_receipts`, `inventory_movements` và `code_sequences` đều gắn `store_id` và được Backend kiểm tra quyền sở hữu theo `owner_id` trong JWT.
- **Soft Delete an toàn với Unique Constraint:** `categories`, `products` và `ingredients` dùng cột `active_marker` (`1` khi tồn tại, `NULL` khi xóa mềm) kết hợp `UNIQUE` tương thích cả MySQL 8 và H2.
- **Single Source of Truth cho tồn kho (`inventories`):** Ràng buộc XOR (`CHECK`) đảm bảo mỗi bản ghi chỉ thuộc đúng một `product_id` (loại `DIRECT_SALE`) hoặc một `ingredient_id`, kết hợp `UNIQUE (store_id, product_id)`, `UNIQUE (store_id, ingredient_id)` và `CHECK (quantity >= 0 AND average_cost >= 0 AND total_value >= 0)`.
- **Không dùng `COUNT(*)` để sinh mã:** `code_sequences` khóa `PESSIMISTIC_WRITE` theo `(store_id, seq_key)` để sinh mã `NL000001` và `PNyyyyMMdd0001` an toàn đồng thời.
- **Bảo toàn lịch sử nhập kho & sổ cái:** `stock_receipt_items` lưu snapshot tên mặt hàng, đơn vị nhập, đơn vị gốc và hệ số quy đổi tại thời điểm nhập; `inventory_movements` chỉ ghi mới khi xác nhận phiếu, không cho phép chỉnh sửa.

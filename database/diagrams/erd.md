# Sơ đồ ERD — Cơ sở dữ liệu Sổ Quầy (T01 Auth + T02/T03 Store & Product Catalog)

Database: `so_quay` · Engine: **MySQL 8 (InnoDB)** · Charset: `utf8mb4` · Collation: `utf8mb4_unicode_ci`

## Mermaid ERD

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "has many"
    users ||--o{ user_identities : "links providers"
    users ||--o{ stores : "owns"
    business_types ||--o{ stores : "classifies"
    stores ||--o{ categories : "has"
    stores ||--o{ products : "sells"
    categories ||--o{ products : "groups"
    units ||--o{ products : "measures"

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

    units {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR_30 code UK "LY | KILOGRAM | ..."
        VARCHAR_100 name "NOT NULL"
        VARCHAR_20 symbol "ly | kg | ..."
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
        VARCHAR_30 product_type "DIRECT_SALE | MADE_TO_ORDER"
        VARCHAR_20 status "ACTIVE | INACTIVE"
        DATETIME_6 deleted_at "NULL (soft delete)"
        INT active_marker "1 active / NULL deleted"
    }
```

## Ghi chú thiết kế
- **Cách ly đa cửa hàng (Multi-tenant):** Mọi bản ghi `categories` và `products` đều gắn `store_id` và được Backend kiểm tra quyền sở hữu theo `owner_id` trong JWT.
- **Soft Delete an toàn với Unique Constraint:** Cả `categories` và `products` dùng cột `active_marker` (`1` khi đang tồn tại, `NULL` khi đã xóa mềm) kết hợp `UNIQUE (store_id, normalized_name, active_marker)` và `UNIQUE (store_id, sku, active_marker)` giúp hoạt động nhất quán trên cả MySQL 8 và H2.
- **Cho phép trùng giá bán:** Không đặt ràng buộc `UNIQUE` trên `products.selling_price`, đồng thời tạo composite index `idx_products_store_status_price (store_id, deleted_at, status, selling_price)` tối ưu cho API tìm sản phẩm theo số tiền (`GET /api/v1/products/by-price`).

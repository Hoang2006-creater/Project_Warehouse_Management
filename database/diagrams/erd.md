# Sơ đồ ERD — Cơ sở dữ liệu Sổ Quầy (Giai đoạn 1: Authentication, User & Google OAuth)

Database: `so_quay` · Engine: **MySQL 8 (InnoDB)** · Charset: `utf8mb4` · Collation: `utf8mb4_unicode_ci`

## Mermaid ERD

```mermaid
erDiagram
    users ||--o{ refresh_tokens : "has many"
    users ||--o{ user_identities : "links providers"

    users {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR_100 full_name "NOT NULL"
        VARCHAR_255 email UK "UNIQUE, NOT NULL (normalized lowercase)"
        VARCHAR_20 phone UK "UNIQUE, NULL"
        VARCHAR_255 password_hash "NULL (BCrypt; NULL for Google-only accounts)"
        VARCHAR_500 avatar_url "NULL"
        VARCHAR_30 role "NOT NULL (SYSTEM_ADMIN | OWNER)"
        VARCHAR_30 status "NOT NULL (ACTIVE | INACTIVE | LOCKED)"
        DATETIME_6 created_at "NOT NULL"
        DATETIME_6 updated_at "NOT NULL"
        DATETIME_6 last_login_at "NULL"
    }

    refresh_tokens {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT user_id FK "NOT NULL -> users(id) ON DELETE CASCADE"
        VARCHAR_64 token_hash UK "UNIQUE, NOT NULL (SHA-256 hex)"
        DATETIME_6 expires_at "NOT NULL"
        DATETIME_6 revoked_at "NULL (set on rotation or logout)"
        DATETIME_6 created_at "NOT NULL"
    }

    user_identities {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT user_id FK "NOT NULL -> users(id) ON DELETE CASCADE"
        VARCHAR_30 provider "NOT NULL (GOOGLE), UK with provider_user_id & user_id"
        VARCHAR_255 provider_user_id "NOT NULL (Google sub), UK with provider"
        DATETIME_6 created_at "NOT NULL"
    }
```

## Định hướng mở rộng (Các giai đoạn sau)
- Bảng `users` lưu vai trò cấp hệ thống (`SYSTEM_ADMIN`, `OWNER`), làm gốc danh tính cho toàn bộ hệ thống.
- Bảng `user_identities` hỗ trợ liên kết đa nhà cung cấp đăng nhập (hiện tại `GOOGLE` sử dụng `sub` bất biến), tránh tạo tài khoản trùng lặp và ngăn chặn tự động liên kết chỉ dựa trên email chưa xác thực.
- Ở giai đoạn Quản lý Cửa hàng & Nhân viên, chỉ cần bổ sung `stores` (`owner_id -> users.id`) và bảng liên kết `store_members` (`store_id`, `user_id`, `store_role`) để hỗ trợ 1 người dùng quản lý nhiều cửa hàng và phân quyền nhân viên theo từng cửa hàng mà không làm gãy cấu trúc `users`, `refresh_tokens` và `user_identities`.

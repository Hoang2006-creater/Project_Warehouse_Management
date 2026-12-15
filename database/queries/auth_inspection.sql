-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- Utility & Inspection Queries (MySQL 8 / MySQL Workbench)
-- =====================================================================

USE so_quay;

-- 1. Kiểm tra lịch sử migration của Flyway (version, description, checksum, success)
SELECT
    installed_rank,
    version,
    description,
    type,
    script,
    checksum,
    installed_by,
    installed_on,
    execution_time,
    success
FROM flyway_schema_history
ORDER BY installed_rank ASC;

-- 2. Kiểm tra danh sách bảng và bộ mã hóa (charset / collation)
SELECT
    table_name,
    engine,
    table_rows,
    table_collation,
    create_time
FROM information_schema.tables
WHERE table_schema = DATABASE()
ORDER BY table_name;

-- 3. Thống kê người dùng theo vai trò và trạng thái
SELECT
    role,
    status,
    COUNT(*) AS total_users
FROM users
GROUP BY role, status
ORDER BY role, status;

-- 4. Danh sách người dùng gần đây (KHÔNG chọn cột password_hash)
SELECT
    id,
    full_name,
    email,
    phone,
    role,
    status,
    created_at,
    last_login_at
FROM users
ORDER BY created_at DESC
LIMIT 50;

-- 5. Kiểm tra số lượng refresh token đang hoạt động theo từng người dùng
SELECT
    u.id AS user_id,
    u.email,
    COUNT(rt.id) AS active_sessions,
    MAX(rt.created_at) AS latest_session_at
FROM users u
LEFT JOIN refresh_tokens rt
    ON rt.user_id = u.id
    AND rt.revoked_at IS NULL
    AND rt.expires_at > UTC_TIMESTAMP(6)
GROUP BY u.id, u.email
ORDER BY active_sessions DESC, u.id ASC;

-- 6. Thống kê tổng quan refresh_tokens (còn hạn / đã thu hồi / đã hết hạn)
SELECT
    COUNT(*) AS total_tokens,
    SUM(CASE WHEN revoked_at IS NULL AND expires_at > UTC_TIMESTAMP(6) THEN 1 ELSE 0 END) AS active_tokens,
    SUM(CASE WHEN revoked_at IS NOT NULL THEN 1 ELSE 0 END) AS revoked_tokens,
    SUM(CASE WHEN revoked_at IS NULL AND expires_at <= UTC_TIMESTAMP(6) THEN 1 ELSE 0 END) AS expired_tokens
FROM refresh_tokens;

-- 7. (Tùy chọn - chạy thủ công khi cần bảo trì) Dọn các refresh token đã hết hạn quá 30 ngày
-- DELETE FROM refresh_tokens
-- WHERE expires_at < DATE_SUB(UTC_TIMESTAMP(6), INTERVAL 30 DAY);

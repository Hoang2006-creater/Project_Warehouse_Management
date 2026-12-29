-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V6: Code Sequences, Ingredients Table & Product Minimum Stock Threshold
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

-- Atomic per-store sequence counters (avoids COUNT(*)-based code collisions)
CREATE TABLE code_sequences (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    seq_key VARCHAR(64) NOT NULL,
    current_seq_value BIGINT NOT NULL DEFAULT 0,
    CONSTRAINT pk_code_sequences PRIMARY KEY (id),
    CONSTRAINT fk_code_sequences_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT uq_code_sequences_store_key UNIQUE (store_id, seq_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Add low-stock threshold to products (used by DIRECT_SALE inventory alerts)
ALTER TABLE products
    ADD COLUMN minimum_stock DECIMAL(19, 6) NOT NULL DEFAULT 0;

CREATE TABLE ingredients (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    unit_id BIGINT NOT NULL,
    code VARCHAR(100) NOT NULL,
    name VARCHAR(200) NOT NULL,
    description TEXT NULL,
    image_url VARCHAR(500) NULL,
    minimum_stock DECIMAL(19, 6) NOT NULL DEFAULT 0,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    deleted_at DATETIME(6) NULL,
    active_marker INT NULL DEFAULT 1,
    CONSTRAINT pk_ingredients PRIMARY KEY (id),
    CONSTRAINT fk_ingredients_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT fk_ingredients_unit FOREIGN KEY (unit_id) REFERENCES units (id) ON DELETE RESTRICT,
    CONSTRAINT uq_ingredients_store_active_code UNIQUE (store_id, code, active_marker),
    CONSTRAINT chk_ingredients_minimum_stock CHECK (minimum_stock >= 0),
    CONSTRAINT chk_ingredients_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_ingredients_store_id ON ingredients (store_id);
CREATE INDEX idx_ingredients_unit_id ON ingredients (unit_id);
CREATE INDEX idx_ingredients_store_deleted_status ON ingredients (store_id, deleted_at, status);

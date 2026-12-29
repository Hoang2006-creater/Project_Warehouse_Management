-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V7: Inventories Table (Single Source of Truth for Stock & Average Cost)
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

CREATE TABLE inventories (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    product_id BIGINT NULL,
    ingredient_id BIGINT NULL,
    quantity DECIMAL(19, 6) NOT NULL DEFAULT 0,
    average_cost DECIMAL(24, 8) NOT NULL DEFAULT 0,
    total_value DECIMAL(24, 6) NOT NULL DEFAULT 0,
    version BIGINT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_inventories PRIMARY KEY (id),
    CONSTRAINT fk_inventories_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT fk_inventories_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT fk_inventories_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE RESTRICT,
    CONSTRAINT uq_inventories_store_product UNIQUE (store_id, product_id),
    CONSTRAINT uq_inventories_store_ingredient UNIQUE (store_id, ingredient_id),
    CONSTRAINT chk_inventories_xor_item CHECK (
        (product_id IS NOT NULL AND ingredient_id IS NULL)
        OR (product_id IS NULL AND ingredient_id IS NOT NULL)
    ),
    CONSTRAINT chk_inventories_non_negative CHECK (
        quantity >= 0 AND average_cost >= 0 AND total_value >= 0
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_inventories_store_id ON inventories (store_id);
CREATE INDEX idx_inventories_product_id ON inventories (product_id);
CREATE INDEX idx_inventories_ingredient_id ON inventories (ingredient_id);
CREATE INDEX idx_inventories_store_qty ON inventories (store_id, quantity);

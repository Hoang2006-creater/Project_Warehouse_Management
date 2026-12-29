-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V8: Stock Receipts & Stock Receipt Items Tables
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

CREATE TABLE stock_receipts (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    receipt_code VARCHAR(100) NOT NULL,
    supplier_name VARCHAR(200) NULL,
    supplier_phone VARCHAR(20) NULL,
    total_amount DECIMAL(19, 2) NOT NULL DEFAULT 0,
    note TEXT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    created_by BIGINT NOT NULL,
    received_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    confirmed_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_stock_receipts PRIMARY KEY (id),
    CONSTRAINT fk_stock_receipts_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT fk_stock_receipts_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT uq_stock_receipts_store_code UNIQUE (store_id, receipt_code),
    CONSTRAINT chk_stock_receipts_total_amount CHECK (total_amount >= 0),
    CONSTRAINT chk_stock_receipts_status CHECK (status IN ('DRAFT', 'CONFIRMED', 'CANCELLED'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_stock_receipts_store_status ON stock_receipts (store_id, status);
CREATE INDEX idx_stock_receipts_store_received ON stock_receipts (store_id, received_at);

CREATE TABLE stock_receipt_items (
    id BIGINT NOT NULL AUTO_INCREMENT,
    receipt_id BIGINT NOT NULL,
    product_id BIGINT NULL,
    ingredient_id BIGINT NULL,
    unit_id BIGINT NOT NULL,
    base_unit_id BIGINT NOT NULL,
    item_name_snapshot VARCHAR(200) NOT NULL,
    unit_name_snapshot VARCHAR(50) NOT NULL,
    base_unit_name_snapshot VARCHAR(50) NOT NULL,
    quantity DECIMAL(19, 6) NOT NULL,
    conversion_factor DECIMAL(19, 6) NOT NULL DEFAULT 1,
    base_quantity DECIMAL(19, 6) NOT NULL,
    unit_price DECIMAL(24, 8) NOT NULL,
    base_unit_price DECIMAL(24, 8) NOT NULL,
    total_price DECIMAL(19, 2) NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_stock_receipt_items PRIMARY KEY (id),
    CONSTRAINT fk_stock_receipt_items_receipt FOREIGN KEY (receipt_id) REFERENCES stock_receipts (id) ON DELETE CASCADE,
    CONSTRAINT fk_stock_receipt_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT fk_stock_receipt_items_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE RESTRICT,
    CONSTRAINT fk_stock_receipt_items_unit FOREIGN KEY (unit_id) REFERENCES units (id) ON DELETE RESTRICT,
    CONSTRAINT fk_stock_receipt_items_base_unit FOREIGN KEY (base_unit_id) REFERENCES units (id) ON DELETE RESTRICT,
    CONSTRAINT chk_stock_receipt_items_xor_item CHECK (
        (product_id IS NOT NULL AND ingredient_id IS NULL)
        OR (product_id IS NULL AND ingredient_id IS NOT NULL)
    ),
    CONSTRAINT chk_stock_receipt_items_positive CHECK (
        quantity > 0
        AND conversion_factor > 0
        AND base_quantity > 0
        AND unit_price >= 0
        AND base_unit_price >= 0
        AND total_price >= 0
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_stock_receipt_items_receipt ON stock_receipt_items (receipt_id);
CREATE INDEX idx_stock_receipt_items_product ON stock_receipt_items (product_id);
CREATE INDEX idx_stock_receipt_items_ingredient ON stock_receipt_items (ingredient_id);

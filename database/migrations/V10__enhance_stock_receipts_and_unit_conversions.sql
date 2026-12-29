-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V10: Enhance Stock Receipts (Discount, Invoice, Payment, Idempotency,
--      Item Cost Snapshots) & Per-Item Custom Unit Conversions
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

ALTER TABLE stock_receipts ADD COLUMN supplier_invoice_number VARCHAR(100) NULL;
ALTER TABLE stock_receipts ADD COLUMN subtotal DECIMAL(19, 2) NOT NULL DEFAULT 0;
ALTER TABLE stock_receipts ADD COLUMN discount_amount DECIMAL(19, 2) NOT NULL DEFAULT 0;
ALTER TABLE stock_receipts ADD COLUMN payment_method VARCHAR(30) NOT NULL DEFAULT 'CASH';
ALTER TABLE stock_receipts ADD COLUMN idempotency_key VARCHAR(100) NULL;

ALTER TABLE stock_receipts
    ADD CONSTRAINT uq_stock_receipts_store_idempotency UNIQUE (store_id, idempotency_key);
ALTER TABLE stock_receipts
    ADD CONSTRAINT chk_stock_receipts_discount CHECK (
        subtotal >= 0 AND discount_amount >= 0 AND discount_amount <= subtotal
    );
ALTER TABLE stock_receipts
    ADD CONSTRAINT chk_stock_receipts_payment_method CHECK (
        payment_method IN ('CASH', 'BANK_TRANSFER', 'SUPPLIER_DEBT')
    );

UPDATE stock_receipts
SET subtotal = total_amount
WHERE subtotal = 0 AND total_amount > 0;

ALTER TABLE stock_receipt_items ADD COLUMN allocated_discount DECIMAL(19, 2) NOT NULL DEFAULT 0;
ALTER TABLE stock_receipt_items ADD COLUMN net_total_price DECIMAL(19, 2) NOT NULL DEFAULT 0;
ALTER TABLE stock_receipt_items ADD COLUMN previous_quantity DECIMAL(19, 6) NULL;
ALTER TABLE stock_receipt_items ADD COLUMN previous_average_cost DECIMAL(24, 8) NULL;
ALTER TABLE stock_receipt_items ADD COLUMN new_quantity DECIMAL(19, 6) NULL;
ALTER TABLE stock_receipt_items ADD COLUMN new_average_cost DECIMAL(24, 8) NULL;

ALTER TABLE stock_receipt_items
    ADD CONSTRAINT chk_stock_receipt_items_discount CHECK (
        allocated_discount >= 0 AND net_total_price >= 0
    );

UPDATE stock_receipt_items
SET net_total_price = total_price
WHERE net_total_price = 0 AND total_price > 0;

-- Per-item custom unit conversions (e.g., 1 Hộp = 1000 ml for Milk, 1 Thùng = 24 Chai for Soda)
CREATE TABLE unit_conversions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    product_id BIGINT NULL,
    ingredient_id BIGINT NULL,
    from_unit_id BIGINT NOT NULL,
    to_unit_id BIGINT NOT NULL,
    conversion_factor DECIMAL(19, 6) NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_unit_conversions PRIMARY KEY (id),
    CONSTRAINT fk_unit_conversions_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT fk_unit_conversions_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_unit_conversions_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE CASCADE,
    CONSTRAINT fk_unit_conversions_from_unit FOREIGN KEY (from_unit_id) REFERENCES units (id) ON DELETE RESTRICT,
    CONSTRAINT fk_unit_conversions_to_unit FOREIGN KEY (to_unit_id) REFERENCES units (id) ON DELETE RESTRICT,
    CONSTRAINT uq_unit_conv_product UNIQUE (store_id, product_id, from_unit_id, to_unit_id),
    CONSTRAINT uq_unit_conv_ingredient UNIQUE (store_id, ingredient_id, from_unit_id, to_unit_id),
    CONSTRAINT chk_unit_conv_xor_item CHECK (
        (product_id IS NOT NULL AND ingredient_id IS NULL)
        OR (product_id IS NULL AND ingredient_id IS NOT NULL)
    ),
    CONSTRAINT chk_unit_conv_factor CHECK (
        conversion_factor > 0 AND from_unit_id <> to_unit_id
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_unit_conv_store_ingredient ON unit_conversions (store_id, ingredient_id);
CREATE INDEX idx_unit_conv_store_product ON unit_conversions (store_id, product_id);

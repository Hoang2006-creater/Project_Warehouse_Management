-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V12: POS Orders & Frozen Price/Cost Snapshots (T08)
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

CREATE TABLE orders (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    order_code VARCHAR(100) NOT NULL,
    order_source VARCHAR(30) NOT NULL DEFAULT 'POS',
    customer_name VARCHAR(150) NULL,
    customer_phone VARCHAR(20) NULL,
    subtotal DECIMAL(19, 2) NOT NULL DEFAULT 0,
    discount_amount DECIMAL(19, 2) NOT NULL DEFAULT 0,
    total_amount DECIMAL(19, 2) NOT NULL DEFAULT 0,
    total_cost DECIMAL(19, 2) NOT NULL DEFAULT 0,
    gross_profit DECIMAL(19, 2) NOT NULL DEFAULT 0,
    payment_method VARCHAR(30) NOT NULL DEFAULT 'CASH',
    payment_status VARCHAR(20) NOT NULL DEFAULT 'PAID',
    status VARCHAR(20) NOT NULL DEFAULT 'COMPLETED',
    note TEXT NULL,
    created_by BIGINT NOT NULL,
    ordered_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_orders PRIMARY KEY (id),
    CONSTRAINT fk_orders_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT fk_orders_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT uq_orders_store_code UNIQUE (store_id, order_code),
    CONSTRAINT chk_orders_source CHECK (order_source IN ('POS', 'COMMON_QR')),
    CONSTRAINT chk_orders_payment_method CHECK (payment_method IN ('CASH', 'BANK_TRANSFER', 'COMMON_QR')),
    CONSTRAINT chk_orders_payment_status CHECK (payment_status IN ('PAID', 'PENDING', 'CANCELLED')),
    CONSTRAINT chk_orders_status CHECK (status IN ('COMPLETED', 'CANCELLED')),
    CONSTRAINT chk_orders_amounts CHECK (
        subtotal >= 0 AND discount_amount >= 0 AND discount_amount <= subtotal AND total_amount >= 0 AND total_cost >= 0
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_orders_store_ordered ON orders (store_id, ordered_at);
CREATE INDEX idx_orders_store_status ON orders (store_id, status);

CREATE TABLE order_items (
    id BIGINT NOT NULL AUTO_INCREMENT,
    order_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    product_sku_snapshot VARCHAR(100) NOT NULL,
    product_name_snapshot VARCHAR(200) NOT NULL,
    product_type_snapshot VARCHAR(30) NOT NULL,
    unit_name_snapshot VARCHAR(50) NOT NULL,
    quantity DECIMAL(19, 6) NOT NULL,
    selling_price_snapshot DECIMAL(19, 2) NOT NULL,
    unit_cost_snapshot DECIMAL(24, 8) NOT NULL DEFAULT 0,
    line_total DECIMAL(19, 2) NOT NULL,
    line_cost DECIMAL(19, 2) NOT NULL DEFAULT 0,
    line_profit DECIMAL(19, 2) NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_order_items PRIMARY KEY (id),
    CONSTRAINT fk_order_items_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE,
    CONSTRAINT fk_order_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT chk_order_items_positive CHECK (
        quantity > 0 AND selling_price_snapshot >= 0 AND unit_cost_snapshot >= 0 AND line_total >= 0 AND line_cost >= 0
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_order_items_order ON order_items (order_id);
CREATE INDEX idx_order_items_product ON order_items (product_id);

-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V9: Inventory Movements (Immutable Stock Audit Ledger)
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

CREATE TABLE inventory_movements (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    inventory_id BIGINT NOT NULL,
    movement_type VARCHAR(30) NOT NULL,
    quantity_before DECIMAL(19, 6) NOT NULL,
    quantity_change DECIMAL(19, 6) NOT NULL,
    quantity_after DECIMAL(19, 6) NOT NULL,
    cost_before DECIMAL(24, 8) NOT NULL,
    cost_after DECIMAL(24, 8) NOT NULL,
    reference_type VARCHAR(50) NULL,
    reference_id BIGINT NULL,
    reference_code VARCHAR(100) NULL,
    note TEXT NULL,
    created_by BIGINT NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_inventory_movements PRIMARY KEY (id),
    CONSTRAINT fk_inventory_movements_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT fk_inventory_movements_inventory FOREIGN KEY (inventory_id) REFERENCES inventories (id) ON DELETE RESTRICT,
    CONSTRAINT fk_inventory_movements_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT chk_inventory_movements_type CHECK (
        movement_type IN ('STOCK_IN', 'STOCK_OUT', 'SALE', 'RETURN', 'ADJUSTMENT')
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_inventory_movements_store_created ON inventory_movements (store_id, created_at);
CREATE INDEX idx_inventory_movements_inventory_created ON inventory_movements (inventory_id, created_at);
CREATE INDEX idx_inventory_movements_ref ON inventory_movements (store_id, reference_type, reference_id);

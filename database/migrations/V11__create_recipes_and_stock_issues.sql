-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V11: Product Recipes (BOM) & Manual Stock Issues (T05)
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

CREATE TABLE product_recipes (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    product_id BIGINT NOT NULL,
    ingredient_id BIGINT NOT NULL,
    unit_id BIGINT NOT NULL,
    quantity DECIMAL(19, 6) NOT NULL,
    conversion_factor DECIMAL(19, 6) NOT NULL DEFAULT 1,
    base_quantity DECIMAL(19, 6) NOT NULL,
    note VARCHAR(255) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_product_recipes PRIMARY KEY (id),
    CONSTRAINT fk_product_recipes_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT fk_product_recipes_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE CASCADE,
    CONSTRAINT fk_product_recipes_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE RESTRICT,
    CONSTRAINT fk_product_recipes_unit FOREIGN KEY (unit_id) REFERENCES units (id) ON DELETE RESTRICT,
    CONSTRAINT uq_product_recipes_item UNIQUE (store_id, product_id, ingredient_id),
    CONSTRAINT chk_product_recipes_positive CHECK (
        quantity > 0 AND conversion_factor > 0 AND base_quantity > 0
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_product_recipes_store_product ON product_recipes (store_id, product_id);
CREATE INDEX idx_product_recipes_ingredient ON product_recipes (ingredient_id);

CREATE TABLE stock_issues (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    issue_code VARCHAR(100) NOT NULL,
    issue_type VARCHAR(30) NOT NULL DEFAULT 'MANUAL_OUT',
    total_cost DECIMAL(19, 2) NOT NULL DEFAULT 0,
    note TEXT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'DRAFT',
    created_by BIGINT NOT NULL,
    issued_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    confirmed_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_stock_issues PRIMARY KEY (id),
    CONSTRAINT fk_stock_issues_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT fk_stock_issues_creator FOREIGN KEY (created_by) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT uq_stock_issues_store_code UNIQUE (store_id, issue_code),
    CONSTRAINT chk_stock_issues_type CHECK (
        issue_type IN ('MANUAL_OUT', 'DAMAGED', 'EXPIRED', 'INTERNAL_USE')
    ),
    CONSTRAINT chk_stock_issues_status CHECK (
        status IN ('DRAFT', 'CONFIRMED', 'CANCELLED')
    ),
    CONSTRAINT chk_stock_issues_total_cost CHECK (total_cost >= 0)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_stock_issues_store_status ON stock_issues (store_id, status);
CREATE INDEX idx_stock_issues_store_issued ON stock_issues (store_id, issued_at);

CREATE TABLE stock_issue_items (
    id BIGINT NOT NULL AUTO_INCREMENT,
    issue_id BIGINT NOT NULL,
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
    unit_cost DECIMAL(24, 8) NOT NULL DEFAULT 0,
    total_cost DECIMAL(19, 2) NOT NULL DEFAULT 0,
    previous_quantity DECIMAL(19, 6) NULL,
    new_quantity DECIMAL(19, 6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_stock_issue_items PRIMARY KEY (id),
    CONSTRAINT fk_stock_issue_items_issue FOREIGN KEY (issue_id) REFERENCES stock_issues (id) ON DELETE CASCADE,
    CONSTRAINT fk_stock_issue_items_product FOREIGN KEY (product_id) REFERENCES products (id) ON DELETE RESTRICT,
    CONSTRAINT fk_stock_issue_items_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredients (id) ON DELETE RESTRICT,
    CONSTRAINT fk_stock_issue_items_unit FOREIGN KEY (unit_id) REFERENCES units (id) ON DELETE RESTRICT,
    CONSTRAINT fk_stock_issue_items_base_unit FOREIGN KEY (base_unit_id) REFERENCES units (id) ON DELETE RESTRICT,
    CONSTRAINT chk_stock_issue_items_xor_item CHECK (
        (product_id IS NOT NULL AND ingredient_id IS NULL)
        OR (product_id IS NULL AND ingredient_id IS NOT NULL)
    ),
    CONSTRAINT chk_stock_issue_items_positive CHECK (
        quantity > 0 AND conversion_factor > 0 AND base_quantity > 0 AND unit_cost >= 0 AND total_cost >= 0
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_stock_issue_items_issue ON stock_issue_items (issue_id);

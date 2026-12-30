-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V13: Store Common QR Config & Bank Transactions Reconciliation (T06 & T07)
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

CREATE TABLE store_payment_configs (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    bank_code VARCHAR(30) NOT NULL,
    bank_name VARCHAR(150) NOT NULL,
    account_number VARCHAR(50) NOT NULL,
    account_holder VARCHAR(150) NOT NULL,
    qr_template VARCHAR(30) NOT NULL DEFAULT 'compact2',
    default_description VARCHAR(200) NULL,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_store_payment_configs PRIMARY KEY (id),
    CONSTRAINT fk_store_payment_configs_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT uq_store_payment_configs_store UNIQUE (store_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE bank_transactions (
    id BIGINT NOT NULL AUTO_INCREMENT,
    store_id BIGINT NOT NULL,
    transaction_code VARCHAR(100) NOT NULL,
    bank_code VARCHAR(30) NOT NULL,
    account_number VARCHAR(50) NOT NULL,
    amount DECIMAL(19, 2) NOT NULL,
    transfer_content VARCHAR(500) NULL,
    sender_name VARCHAR(150) NULL,
    source VARCHAR(30) NOT NULL DEFAULT 'SIMULATED',
    match_status VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    matched_order_id BIGINT NULL,
    confirmed_by BIGINT NULL,
    transaction_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    confirmed_at DATETIME(6) NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_bank_transactions PRIMARY KEY (id),
    CONSTRAINT fk_bank_transactions_store FOREIGN KEY (store_id) REFERENCES stores (id) ON DELETE CASCADE,
    CONSTRAINT fk_bank_transactions_order FOREIGN KEY (matched_order_id) REFERENCES orders (id) ON DELETE SET NULL,
    CONSTRAINT fk_bank_transactions_confirmer FOREIGN KEY (confirmed_by) REFERENCES users (id) ON DELETE SET NULL,
    CONSTRAINT uq_bank_transactions_store_code UNIQUE (store_id, transaction_code),
    CONSTRAINT chk_bank_transactions_amount CHECK (amount > 0),
    CONSTRAINT chk_bank_transactions_source CHECK (source IN ('SIMULATED', 'SEPAY_WEBHOOK')),
    CONSTRAINT chk_bank_transactions_status CHECK (
        match_status IN ('PENDING', 'AUTO_MATCHED', 'CONFIRMED', 'IGNORED')
    )
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_bank_tx_store_status_time ON bank_transactions (store_id, match_status, transaction_at);
CREATE INDEX idx_bank_tx_store_amount ON bank_transactions (store_id, amount);

-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V3: Business Types & Stores Tables (Onboarding Support)
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

CREATE TABLE business_types (
    id BIGINT NOT NULL AUTO_INCREMENT,
    code VARCHAR(50) NOT NULL,
    name VARCHAR(100) NOT NULL,
    description VARCHAR(500) NULL,
    icon VARCHAR(100) NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    sort_order INT NOT NULL DEFAULT 0,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_business_types PRIMARY KEY (id),
    CONSTRAINT uq_business_types_code UNIQUE (code),
    CONSTRAINT chk_business_types_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_business_types_status_sort ON business_types (status, sort_order);

CREATE TABLE stores (
    id BIGINT NOT NULL AUTO_INCREMENT,
    owner_id BIGINT NOT NULL,
    business_type_id BIGINT NULL,
    name VARCHAR(150) NOT NULL,
    description VARCHAR(500) NULL,
    phone VARCHAR(20) NULL,
    email VARCHAR(255) NULL,
    address VARCHAR(500) NULL,
    logo_url VARCHAR(500) NULL,
    currency VARCHAR(10) NOT NULL DEFAULT 'VND',
    timezone VARCHAR(50) NOT NULL DEFAULT 'Asia/Ho_Chi_Minh',
    onboarding_step VARCHAR(50) NOT NULL DEFAULT 'STORE_INFO',
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    status VARCHAR(20) NOT NULL DEFAULT 'ACTIVE',
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_stores PRIMARY KEY (id),
    CONSTRAINT fk_stores_owner FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE RESTRICT,
    CONSTRAINT fk_stores_business_type FOREIGN KEY (business_type_id) REFERENCES business_types (id) ON DELETE RESTRICT,
    CONSTRAINT chk_stores_onboarding_step CHECK (onboarding_step IN ('STORE_INFO', 'BUSINESS_TYPE', 'CATEGORIES', 'COMPLETED')),
    CONSTRAINT chk_stores_status CHECK (status IN ('ACTIVE', 'INACTIVE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_stores_owner_id ON stores (owner_id);
CREATE INDEX idx_stores_business_type_id ON stores (business_type_id);
CREATE INDEX idx_stores_owner_status ON stores (owner_id, status);

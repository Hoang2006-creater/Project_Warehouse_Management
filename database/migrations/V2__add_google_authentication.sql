-- =====================================================================
-- Sổ Quầy - Smart Inventory Management
-- V2: Google Identity Services (OAuth 2.0) Authentication
-- Database: so_quay | Charset: utf8mb4
-- =====================================================================

-- Allow password_hash to be NULL for accounts created purely via Google Sign-In
ALTER TABLE users
    MODIFY COLUMN password_hash VARCHAR(255) NULL;

-- Store external identity provider links (e.g., GOOGLE) using provider's immutable sub ID
CREATE TABLE user_identities (
    id BIGINT NOT NULL AUTO_INCREMENT,
    user_id BIGINT NOT NULL,
    provider VARCHAR(30) NOT NULL,
    provider_user_id VARCHAR(255) NOT NULL,
    created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
    CONSTRAINT pk_user_identities PRIMARY KEY (id),
    CONSTRAINT uq_user_identities_provider_user UNIQUE (provider, provider_user_id),
    CONSTRAINT uq_user_identities_user_provider UNIQUE (user_id, provider),
    CONSTRAINT fk_user_identities_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT chk_user_identities_provider CHECK (provider IN ('GOOGLE'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE INDEX idx_user_identities_user_id ON user_identities (user_id);

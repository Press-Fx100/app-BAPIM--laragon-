CREATE DATABASE IF NOT EXISTS bapim
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;
USE bapim;

CREATE TABLE IF NOT EXISTS users (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    username VARCHAR(100) NOT NULL,
    display_name VARCHAR(160) NOT NULL,
    unit VARCHAR(160) NOT NULL DEFAULT '',
    email VARCHAR(254) NOT NULL DEFAULT '',
    password_hash VARCHAR(255) NOT NULL,
    active TINYINT(1) NOT NULL DEFAULT 1,
    approval_status TINYINT(1) NOT NULL DEFAULT 1,
    access_level TINYINT UNSIGNED NOT NULL DEFAULT 2,
    page_permissions LONGTEXT NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_username (username),
    KEY idx_users_active (active)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS login_history (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    username VARCHAR(100) NOT NULL,
    login_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_login_history_username (username),
    KEY idx_login_history_login_at (login_at)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS datasets (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    name VARCHAR(255) NOT NULL,
    filename VARCHAR(255) NOT NULL,
    filepath VARCHAR(1024) NOT NULL,
    row_count BIGINT UNSIGNED NOT NULL DEFAULT 0,
    column_count INT UNSIGNED NOT NULL DEFAULT 0,
    file_size BIGINT UNSIGNED NOT NULL DEFAULT 0,
    dataset_type VARCHAR(32) NOT NULL DEFAULT 'penerima',
    unit_incharge VARCHAR(32) NOT NULL DEFAULT '',
    version INT UNSIGNED NOT NULL DEFAULT 1,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    remote_version VARCHAR(255) NULL,
    last_synced_at DATETIME NULL,
    sync_status VARCHAR(32) NOT NULL DEFAULT 'local',
    PRIMARY KEY (id),
    KEY idx_datasets_updated (updated_at),
    KEY idx_datasets_type (dataset_type)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS recipient_records (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    dataset_id BIGINT UNSIGNED NOT NULL,
    source_row_index INT UNSIGNED NULL,
    nama VARCHAR(255) NOT NULL DEFAULT '',
    kad_pengenalan VARCHAR(100) NOT NULL DEFAULT '',
    telefon VARCHAR(80) NOT NULL DEFAULT '',
    email VARCHAR(254) NOT NULL DEFAULT '',
    status VARCHAR(255) NOT NULL DEFAULT '',
    status_pekerjaan VARCHAR(255) NOT NULL DEFAULT '',
    pekerjaan VARCHAR(255) NOT NULL DEFAULT '',
    pendapatan_semasa VARCHAR(255) NOT NULL DEFAULT '',
    lokasi_kerja VARCHAR(255) NOT NULL DEFAULT '',
    status_bayar_zakat_dalam_kawasan_wilayah VARCHAR(255) NOT NULL DEFAULT '',
    catatan TEXT NULL,
    pic VARCHAR(160) NOT NULL DEFAULT '',
    deleted_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_recipient_source_row (dataset_id, source_row_index),
    KEY idx_recipient_identity (kad_pengenalan(32)),
    KEY idx_recipient_dataset (dataset_id),
    CONSTRAINT fk_recipient_dataset FOREIGN KEY (dataset_id) REFERENCES datasets (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS participant_records (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    dataset_id BIGINT UNSIGNED NOT NULL,
    source_row_index INT UNSIGNED NULL,
    nama VARCHAR(255) NOT NULL DEFAULT '',
    kad_pengenalan VARCHAR(100) NOT NULL DEFAULT '',
    kategori VARCHAR(255) NOT NULL DEFAULT '',
    asnaf VARCHAR(255) NOT NULL DEFAULT '',
    jenis_bantuan VARCHAR(255) NOT NULL DEFAULT '',
    telefon VARCHAR(80) NOT NULL DEFAULT '',
    income_before VARCHAR(255) NOT NULL DEFAULT '',
    income_after VARCHAR(255) NOT NULL DEFAULT '',
    status VARCHAR(255) NOT NULL DEFAULT '',
    catatan TEXT NULL,
    program TEXT NULL,
    unit VARCHAR(32) NOT NULL DEFAULT '',
    pic VARCHAR(160) NOT NULL DEFAULT '',
    deleted_at DATETIME NULL,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_participant_source_row (dataset_id, source_row_index),
    KEY idx_participant_identity (kad_pengenalan(32)),
    KEY idx_participant_dataset (dataset_id),
    CONSTRAINT fk_participant_dataset FOREIGN KEY (dataset_id) REFERENCES datasets (id) ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS active_record_migrations (
    migration_key VARCHAR(100) NOT NULL,
    applied_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (migration_key)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS user_activity (
    id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
    username VARCHAR(160) NOT NULL,
    dataset_id BIGINT UNSIGNED NULL,
    dataset_name VARCHAR(255) NULL,
    action VARCHAR(64) NOT NULL,
    row_id VARCHAR(255) NULL,
    column_name VARCHAR(255) NULL,
    old_value TEXT NULL,
    new_value TEXT NULL,
    progress_change INT NOT NULL DEFAULT 0,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    KEY idx_activity_created (created_at, id),
    KEY idx_activity_username (username),
    KEY idx_activity_dataset (dataset_id),
    KEY idx_activity_action (action)
) ENGINE=InnoDB;

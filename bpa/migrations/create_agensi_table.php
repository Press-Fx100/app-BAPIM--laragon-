<?php

function createBpaAgensiTable(PDO $pdo): bool
{
    $migrationName = '20261216_create_agensi_table';

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS app_schema_migrations (
            migration_name VARCHAR(255) NOT NULL PRIMARY KEY,
            applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
        ) ENGINE=InnoDB"
    );

    $marker = $pdo->prepare(
        'SELECT 1 FROM app_schema_migrations WHERE migration_name = ? LIMIT 1'
    );
    $marker->execute([$migrationName]);
    if ($marker->fetchColumn()) {
        return false;
    }

    $pdo->exec(
        "CREATE TABLE IF NOT EXISTS agensi (
            agensi_id INT UNSIGNED NOT NULL AUTO_INCREMENT,
            code_syarikat VARCHAR(50) NOT NULL,
            unit_id INT NULL,
            tahun SMALLINT UNSIGNED NOT NULL,
            nama_program VARCHAR(255) NOT NULL,
            no_tender_sebut_harga VARCHAR(255) NULL,
            nama_syarikat VARCHAR(255) NOT NULL,
            tahap VARCHAR(100) NULL,
            ruj_jkb VARCHAR(255) NULL,
            ruj_sst VARCHAR(255) NULL,
            kos_diluluskan_sst VARCHAR(100) NULL,
            kuota_peserta INT UNSIGNED NULL,
            tarikh_mula_kontrak DATE NULL,
            tempoh_kontrak VARCHAR(100) NULL,
            tarikh_tamat_kontrak DATE NULL,
            tempoh_pengajian VARCHAR(100) NULL,
            kos_individu VARCHAR(100) NULL,
            elaun_rm VARCHAR(100) NULL,
            status_perlanjutan_kontrak VARCHAR(100) NULL,
            tarikh_mula_perlanjutan DATE NULL,
            tempoh_perlanjutan VARCHAR(100) NULL,
            tarikh_tamat_perlanjutan DATE NULL,
            ruj_sst_perlanjutan VARCHAR(255) NULL,
            catatan TEXT NULL,
            pautan_surat TEXT NULL,
            kos_diluluskan_jkb DECIMAL(15,2) NULL,
            tahun_lulus_jkb SMALLINT UNSIGNED NULL,
            buku_kontrak TINYINT(1) NOT NULL DEFAULT 0,
            buku_kontrak_sst TINYINT(1) NOT NULL DEFAULT 0,
            nda TINYINT(1) NOT NULL DEFAULT 0,
            moa_mou TINYINT(1) NOT NULL DEFAULT 0,
            unjuran TINYINT(1) NOT NULL DEFAULT 0,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (agensi_id),
            KEY idx_agensi_year_unit (tahun, unit_id),
            KEY idx_agensi_company (nama_syarikat)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci"
    );

    $pdo->prepare(
        'INSERT INTO app_schema_migrations (migration_name) VALUES (?)'
    )->execute([$migrationName]);

    return true;
}

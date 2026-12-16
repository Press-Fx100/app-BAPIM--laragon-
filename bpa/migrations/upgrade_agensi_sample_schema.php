<?php

function upgradeBpaAgensiSampleSchema(PDO $pdo): bool
{
    $migrationName = '20261216_upgrade_agensi_sample_schema';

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

    $columns = $pdo->query('SHOW COLUMNS FROM agensi')->fetchAll(PDO::FETCH_COLUMN);
    if (!in_array('buku_kontrak', $columns, true)) {
        $pdo->exec(
            'ALTER TABLE agensi
             ADD COLUMN buku_kontrak TINYINT(1) NOT NULL DEFAULT 0
             AFTER tahun_lulus_jkb'
        );
    }

    $pdo->exec(
        'ALTER TABLE agensi
         MODIFY kos_diluluskan_sst VARCHAR(100) NULL,
         MODIFY kos_individu VARCHAR(100) NULL,
         MODIFY elaun_rm VARCHAR(100) NULL'
    );

    $pdo->prepare(
        'INSERT INTO app_schema_migrations (migration_name) VALUES (?)'
    )->execute([$migrationName]);

    return true;
}

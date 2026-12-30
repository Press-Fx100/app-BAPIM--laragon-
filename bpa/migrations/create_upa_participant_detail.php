<?php

function createBpaUpaParticipantDetailTable(PDO $pdo): bool
{
    $migrationName = '20261230_create_upa_participant_detail';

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
        "CREATE TABLE IF NOT EXISTS participant_upa_detail (
            participant_record_id BIGINT UNSIGNED NOT NULL,
            ssm TINYINT(1) NOT NULL DEFAULT 0,
            created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            PRIMARY KEY (participant_record_id)
        ) ENGINE=InnoDB"
    );

    $pdo->prepare(
        'INSERT INTO app_schema_migrations (migration_name) VALUES (?)'
    )->execute([$migrationName]);

    return true;
}

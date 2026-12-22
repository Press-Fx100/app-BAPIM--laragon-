<?php

function addBpaUlkTahapColumn(PDO $pdo): bool
{
    $column = $pdo->query(
        "SHOW COLUMNS FROM program_ulk_detail LIKE 'tahap'"
    )->fetch(PDO::FETCH_ASSOC);
    if ($column) {
        return false;
    }

    $pdo->exec(
        'ALTER TABLE program_ulk_detail ADD COLUMN tahap VARCHAR(100) NULL AFTER siri_batch'
    );
    return true;
}

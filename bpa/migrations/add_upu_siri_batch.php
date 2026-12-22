<?php

function addBpaUpuSiriBatchColumn(PDO $pdo): bool
{
    $column = $pdo->query(
        "SHOW COLUMNS FROM program_upu_detail LIKE 'siri_batch'"
    )->fetch(PDO::FETCH_ASSOC);
    if ($column) {
        return false;
    }

    $pdo->exec(
        'ALTER TABLE program_upu_detail ADD COLUMN siri_batch VARCHAR(100) NULL AFTER kuota'
    );
    return true;
}

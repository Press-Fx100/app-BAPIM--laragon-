<?php
declare(strict_types=1);

return static function (PDO $pdo, string $rootDirectory): void {
    $table = $pdo->query(
        "SELECT 1 FROM information_schema.tables WHERE table_schema = DATABASE() AND table_name = 'participant_ulk_detail'"
    )->fetchColumn();
    if (!$table) {
        return;
    }

    $column = $pdo->query("SHOW COLUMNS FROM participant_ulk_detail LIKE 'program'")->fetch();
    if (!$column) {
        throw new RuntimeException('The ULK participant detail program column is missing.');
    }
    if (in_array(strtolower((string)$column['Type']), ['text', 'mediumtext', 'longtext'], true)) {
        return;
    }

    $pdo->exec('ALTER TABLE participant_ulk_detail MODIFY program TEXT NULL');
};

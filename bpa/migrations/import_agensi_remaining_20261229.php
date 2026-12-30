<?php

function importBpaAgensiRemaining20261229(PDO $pdo): int
{
    $migrationName = '20261229_import_agensi_remaining';
    $csvPath = __DIR__ . '/agensi_remaining_20261229.csv';
    $columns = [
        'code_syarikat', 'unit_id', 'tahun', 'nama_program',
        'no_tender_sebut_harga', 'nama_syarikat', 'tahap', 'ruj_jkb',
        'ruj_sst', 'kos_diluluskan_sst', 'kuota_peserta',
        'tarikh_mula_kontrak', 'tempoh_kontrak', 'tarikh_tamat_kontrak',
        'tempoh_pengajian', 'kos_individu', 'elaun_rm',
        'status_perlanjutan_kontrak', 'tarikh_mula_perlanjutan',
        'tempoh_perlanjutan', 'tarikh_tamat_perlanjutan',
        'ruj_sst_perlanjutan', 'catatan', 'pautan_surat',
        'kos_diluluskan_jkb', 'tahun_lulus_jkb', 'buku_kontrak',
        'buku_kontrak_sst', 'nda', 'moa_mou', 'unjuran',
    ];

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
        return 0;
    }

    if (!is_readable($csvPath)) {
        throw new RuntimeException('Agensi migration CSV is not readable: ' . $csvPath);
    }

    $stream = fopen($csvPath, 'rb');
    if ($stream === false) {
        throw new RuntimeException('Agensi migration CSV could not be opened.');
    }

    $header = fgetcsv($stream, null, ',', '"', '');
    if ($header !== $columns) {
        fclose($stream);
        throw new RuntimeException('Agensi migration CSV header is invalid.');
    }

    $exists = $pdo->prepare(
        'SELECT 1 FROM agensi WHERE code_syarikat = ? LIMIT 1'
    );
    $insert = $pdo->prepare(
        'INSERT INTO agensi (' . implode(', ', $columns) . ')
         VALUES (' . implode(', ', array_fill(0, count($columns), '?')) . ')'
    );
    $dateColumns = [
        'tarikh_mula_kontrak',
        'tarikh_tamat_kontrak',
        'tarikh_mula_perlanjutan',
        'tarikh_tamat_perlanjutan',
    ];
    $amountTextColumns = ['kos_diluluskan_sst', 'kos_individu', 'elaun_rm'];
    $booleanColumns = ['buku_kontrak', 'buku_kontrak_sst', 'nda', 'moa_mou', 'unjuran'];
    $textColumns = [
        'no_tender_sebut_harga', 'tahap', 'ruj_jkb', 'ruj_sst',
        'tempoh_kontrak', 'tempoh_pengajian', 'status_perlanjutan_kontrak',
        'tempoh_perlanjutan', 'ruj_sst_perlanjutan', 'catatan', 'pautan_surat',
    ];
    $inserted = 0;

    $pdo->beginTransaction();
    try {
        while (($row = fgetcsv($stream, null, ',', '"', '')) !== false) {
            if (count($row) !== count($columns)) {
                throw new RuntimeException('Agensi migration CSV contains an invalid row.');
            }

            $record = array_combine($columns, $row);
            $code = trim((string)$record['code_syarikat']);
            if ($code === '') {
                throw new RuntimeException('Agensi migration CSV contains an empty company code.');
            }

            $exists->execute([$code]);
            if ($exists->fetchColumn()) {
                continue;
            }

            $values = [];
            foreach ($columns as $column) {
                $value = trim((string)$record[$column]);

                if ($column === 'code_syarikat') {
                    $values[] = $code;
                } elseif ($column === 'unit_id') {
                    if ($value !== '' && !ctype_digit($value)) {
                        throw new RuntimeException('Agensi migration CSV contains an invalid unit ID.');
                    }
                    $values[] = $value === '' ? null : (int)$value;
                } elseif ($column === 'tahun') {
                    if (!ctype_digit($value) || (int)$value < 2000 || (int)$value > 2100) {
                        throw new RuntimeException('Agensi migration CSV contains an invalid record year.');
                    }
                    $values[] = (int)$value;
                } elseif ($column === 'nama_program') {
                    if ($value === '') {
                        throw new RuntimeException('Agensi migration CSV contains an empty program name.');
                    }
                    $values[] = $value;
                } elseif ($column === 'nama_syarikat') {
                    $values[] = $value;
                } elseif (in_array($column, $dateColumns, true)) {
                    if ($value === '' || strcasecmp($value, 'TIADA') === 0) {
                        $values[] = null;
                        continue;
                    }
                    $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
                    $errors = DateTimeImmutable::getLastErrors();
                    if (
                        !$date ||
                        ($errors !== false && ($errors['warning_count'] > 0 || $errors['error_count'] > 0)) ||
                        $date->format('Y-m-d') !== $value
                    ) {
                        throw new RuntimeException('Agensi migration CSV contains an invalid contract date.');
                    }
                    $values[] = $value;
                } elseif (in_array($column, $amountTextColumns, true)) {
                    if ($value === '') {
                        $values[] = null;
                        continue;
                    }
                    $amount = str_replace(',', '', $value);
                    if (strcasecmp($amount, 'Tiada') !== 0 && (!is_numeric($amount) || (float)$amount < 0)) {
                        throw new RuntimeException('Agensi migration CSV contains an invalid amount.');
                    }
                    $values[] = $amount;
                } elseif ($column === 'kuota_peserta') {
                    if ($value !== '' && !ctype_digit($value)) {
                        throw new RuntimeException('Agensi migration CSV contains an invalid participant quota.');
                    }
                    $values[] = $value === '' ? null : (int)$value;
                } elseif ($column === 'kos_diluluskan_jkb') {
                    $amount = str_replace(',', '', $value);
                    if ($amount !== '' && (!is_numeric($amount) || (float)$amount < 0)) {
                        throw new RuntimeException('Agensi migration CSV contains an invalid JKB amount.');
                    }
                    $values[] = $amount === '' ? null : $amount;
                } elseif ($column === 'tahun_lulus_jkb') {
                    if ($value !== '' && (!ctype_digit($value) || (int)$value < 1900 || (int)$value > 2100)) {
                        throw new RuntimeException('Agensi migration CSV contains an invalid JKB year.');
                    }
                    $values[] = $value === '' ? null : (int)$value;
                } elseif (in_array($column, $booleanColumns, true)) {
                    if ($value !== '0' && $value !== '1') {
                        throw new RuntimeException('Agensi migration CSV contains an invalid document flag.');
                    }
                    $values[] = (int)$value;
                } elseif (in_array($column, $textColumns, true)) {
                    $values[] = $value === '' ? null : $value;
                } else {
                    throw new LogicException('Unmapped Agensi migration column: ' . $column);
                }
            }

            $insert->execute($values);
            $inserted++;
        }

        $pdo->prepare(
            'INSERT INTO app_schema_migrations (migration_name) VALUES (?)'
        )->execute([$migrationName]);
        $pdo->commit();
    } catch (Throwable $error) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        fclose($stream);
        throw $error;
    }

    fclose($stream);
    return $inserted;
}

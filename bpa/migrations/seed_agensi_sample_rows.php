<?php

function seedBpaAgensiSampleRows(PDO $pdo): int
{
    $migrationName = '20261216_seed_agensi_sample_rows';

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

    $records = [
        [
            1, 2023, 'Diploma Kejururawatan', 'Tiada (MoU)',
            'University Of Wollongong Malaysia', 'Diploma', null, 'Tiada (MoU)',
            'Tiada', 300, '2023-07-26', '3 Tahun', '2026-07-25', '3 Tahun',
            'Tiada', 'Tiada', 'Tamat Kontrak', null, null, null, null, null, null,
            null, 2023, 0, 0, 0, 0, 0,
        ],
        [
            2, 2024, 'Diploma Pendidikan Awal Kanak-Kanak', 'Tiada',
            'University Of Wollongong Malaysia', 'Diploma',
            "JKB BIL. 2/2024\n26/02/2024", 'Tiada Melalui Kelulusan JKB Sahaja',
            'Tiada', 20, '2025-08-01', '5 Tahun', '2030-07-31', '3 Tahun',
            'Tiada', 'Tiada', null, null, null, null, null, 'DALAM PROSES', null,
            null, 2024, 0, 0, 0, 0, 0,
        ],
        [
            3, 2023, 'Diploma Keselamatan dan Kesihatan Pekerjaan', null,
            'DRB-HICOM University of Automotive Malaysia', 'Diploma', null, null,
            '729480.00', 20, '2023-02-01', '71 Bulan', '2028-12-31',
            "30 Bulan\n2 Tahun 6 Bulan", '36474.00', '500.00', null, null, null,
            null, null, null, null, null, null, 0, 0, 0, 0, 0,
        ],
        [
            4, 2023, 'Anak-Anak Istimewa Asnaf', 'SH/MAIWP/59/2023',
            'Norz Beauty House Sdn Bhd', 'SKM',
            "JKB BIL.3/2023\n14/04/2023",
            "MAIWP.(S).400-10/3/76\nBTH: 20/10/2023",
            '460000.00', 20, '2023-11-01', '20 Bulan', '2025-06-30', '6 Bulan',
            '23000.00', '700.00', 'Tamat Kontrak', '2025-07-01', '12 Bulan',
            '2026-06-30', "MAIWP.(S).400-10/3/76\nBTH: 28/03/2025", null, null,
            null, 2023, 1, 1, 1, 1, 1,
        ],
        [
            5, 2023, 'Bidang Makanan', 'SH/MAIWP/61/2023',
            'Norz Beauty House Sdn Bhd', 'KJP', '20 Oktober 2023',
            "MAIWP.(S).400-10/3/77\nBTH: 20/10/2023",
            '299000.00', 50, '2023-11-01', '12 Bulan', '2024-10-31', '2 Bulan',
            '5980.00', '200.00', 'Tamat Kontrak', '2024-11-01', '12 Bulan',
            '2025-10-31', "MAIWP.(S).400-10/3/77\nBTH: 30/09/2024", null, null,
            null, 2023, 1, 1, 0, 1, 1,
        ],
    ];

    $columns = [
        'code_syarikat', 'unit_id', 'tahun', 'nama_program', 'no_tender_sebut_harga',
        'nama_syarikat', 'tahap', 'ruj_jkb', 'ruj_sst', 'kos_diluluskan_sst',
        'kuota_peserta', 'tarikh_mula_kontrak', 'tempoh_kontrak',
        'tarikh_tamat_kontrak', 'tempoh_pengajian', 'kos_individu', 'elaun_rm',
        'status_perlanjutan_kontrak', 'tarikh_mula_perlanjutan',
        'tempoh_perlanjutan', 'tarikh_tamat_perlanjutan', 'ruj_sst_perlanjutan',
        'catatan', 'pautan_surat', 'kos_diluluskan_jkb', 'tahun_lulus_jkb',
        'buku_kontrak', 'buku_kontrak_sst', 'nda', 'moa_mou', 'unjuran',
    ];
    $insert = $pdo->prepare(
        'INSERT INTO agensi (' . implode(', ', $columns) . ')
         VALUES (' . implode(', ', array_fill(0, count($columns), '?')) . ')'
    );
    $exists = $pdo->prepare(
        'SELECT 1 FROM agensi WHERE tahun = ? AND code_syarikat = ? LIMIT 1'
    );
    $inserted = 0;

    $pdo->beginTransaction();
    try {
        foreach ($records as $record) {
            $exists->execute([$record[1], (string)$record[0]]);
            if ($exists->fetchColumn()) {
                continue;
            }

            array_splice($record, 1, 0, [null]);
            if (count($record) !== count($columns)) {
                throw new LogicException('Agensi sample row has an unexpected number of fields.');
            }
            $insert->execute($record);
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
        throw $error;
    }

    return $inserted;
}

<?php
require_once __DIR__ . '/../init.php';
require_bpa_page_access('bpaAgensi');

$autoload = __DIR__ . '/../vendor/autoload.php';
if (!file_exists($autoload)) {
    http_response_code(500);
    exit('Vendor autoload tidak dijumpai. Sila run composer install.');
}
require_once $autoload;

use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;

$q = isset($_GET['q']) && is_scalar($_GET['q']) ? trim((string)$_GET['q']) : '';
$company = isset($_GET['nama_syarikat']) && is_scalar($_GET['nama_syarikat'])
    ? trim((string)$_GET['nama_syarikat'])
    : '';
$stage = isset($_GET['tahap']) && is_scalar($_GET['tahap'])
    ? trim((string)$_GET['tahap'])
    : '';

$conditions = ['1 = 1'];
$params = [];
if ($company !== '') {
    $conditions[] = 'nama_syarikat = :nama_syarikat';
    $params[':nama_syarikat'] = $company;
}
if ($stage !== '') {
    $conditions[] = 'tahap = :tahap';
    $params[':tahap'] = $stage;
}
if ($q !== '') {
    $searchColumns = [
        'code_syarikat',
        'nama_program',
        'no_tender_sebut_harga',
        'nama_syarikat',
        'tahap',
    ];
    $searchConditions = [];
    foreach ($searchColumns as $index => $column) {
        $placeholder = ':search_' . $index;
        $searchConditions[] = '`' . $column . '` LIKE ' . $placeholder;
        $params[$placeholder] = '%' . $q . '%';
    }
    $conditions[] = '(' . implode(' OR ', $searchConditions) . ')';
}

$statement = $pdo->prepare(
    'SELECT * FROM agensi WHERE ' . implode(' AND ', $conditions) .
    ' ORDER BY CAST(code_syarikat AS UNSIGNED), agensi_id'
);
$statement->execute($params);
$records = $statement->fetchAll(PDO::FETCH_ASSOC);

$spreadsheet = new Spreadsheet();
$sheet = $spreadsheet->getActiveSheet();
$sheet->setTitle('Kerjasama Agensi');
$columns = [
    ['Code Syarikat', 'code_syarikat'],
    ['Program', 'nama_program'],
    ['No. Tender / Sebut Harga', 'no_tender_sebut_harga'],
    ['Nama Syarikat', 'nama_syarikat'],
    ['Tahap', 'tahap'],
    ['Ruj. JKB', 'ruj_jkb'],
    ['Ruj SST', 'ruj_sst'],
    ['Kos Diluluskan SST (RM)', 'kos_diluluskan_sst'],
    ['Kuota Peserta', 'kuota_peserta'],
    ['Tarikh Mula Kontrak', 'tarikh_mula_kontrak'],
    ['Tempoh Kontrak', 'tempoh_kontrak'],
    ['Tarikh Tamat Kontrak', 'tarikh_tamat_kontrak'],
    ['Tempoh Pengajian', 'tempoh_pengajian'],
    ['Kos Individu (RM)', 'kos_individu'],
    ['Elaun (RM)', 'elaun_rm'],
    ['Status Perlanjutan Kontrak', 'status_perlanjutan_kontrak'],
    ['Tarikh Mula Perlanjutan', 'tarikh_mula_perlanjutan'],
    ['Tempoh Perlanjutan', 'tempoh_perlanjutan'],
    ['Tarikh Tamat Perlanjutan', 'tarikh_tamat_perlanjutan'],
    ['Ruj SST Perlanjutan Kontrak', 'ruj_sst_perlanjutan'],
    ['Catatan', 'catatan'],
    ['Pautan Surat', 'pautan_surat'],
    ['Kos Diluluskan JKB', 'kos_diluluskan_jkb'],
    ['Tahun Lulus JKB', 'tahun_lulus_jkb'],
    ['Buku Kontrak', 'buku_kontrak'],
    ['SST', 'buku_kontrak_sst'],
    ['NDA', 'nda'],
    ['MOA/MOU', 'moa_mou'],
    ['Unjuran', 'unjuran'],
];
$sheet->fromArray(array_column($columns, 0), null, 'A1');

$rowNumber = 2;
foreach ($records as $record) {
    foreach ($columns as $index => $column) {
        $field = $column[1];
        $value = $record[$field] ?? '';
        if (in_array($field, ['buku_kontrak', 'buku_kontrak_sst', 'nda', 'moa_mou', 'unjuran'], true)) {
            $value = (int)$value === 1 ? 'TRUE' : 'FALSE';
        }
        $cell = Coordinate::stringFromColumnIndex($index + 1) . $rowNumber;
        $sheet->setCellValueExplicit($cell, (string)$value, DataType::TYPE_STRING);
    }
    $rowNumber++;
}

$lastRow = max(1, $rowNumber - 1);
$lastColumn = Coordinate::stringFromColumnIndex(count($columns));
$sheet->getStyle('A1:' . $lastColumn . '1')->applyFromArray([
    'font' => ['bold' => true, 'color' => ['rgb' => 'FFFFFF']],
    'fill' => ['fillType' => Fill::FILL_SOLID, 'startColor' => ['rgb' => '4F6DF5']],
    'alignment' => ['horizontal' => Alignment::HORIZONTAL_CENTER, 'vertical' => Alignment::VERTICAL_CENTER],
]);
$sheet->getStyle('A1:' . $lastColumn . '1')->applyFromArray([
    'borders' => [
        'allBorders' => [
            'borderStyle' => Border::BORDER_THIN,
            'color' => ['rgb' => 'CBD5E1'],
        ],
    ],
]);
if ($lastRow > 1) {
    $sheet->getStyle('A2:' . $lastColumn . $lastRow)->applyFromArray([
        'borders' => [
            'allBorders' => [
                'borderStyle' => Border::BORDER_THIN,
                'color' => ['rgb' => 'CBD5E1'],
            ],
        ],
    ]);
}
$sheet->freezePane('A2');
$sheet->getRowDimension(1)->setRowHeight(24);
for ($columnIndex = 1; $columnIndex <= count($columns); $columnIndex++) {
    $column = Coordinate::stringFromColumnIndex($columnIndex);
    $sheet->getColumnDimension($column)->setAutoSize(true);
}
$sheet->getColumnDimension('U')->setAutoSize(false)->setWidth(35);
$sheet->getColumnDimension('V')->setAutoSize(false)->setWidth(35);
if ($lastRow > 1) {
    $sheet->getStyle('A2:' . $lastColumn . $lastRow)
        ->getAlignment()
        ->setVertical(Alignment::VERTICAL_TOP);
}

$filename = 'Kerjasama_Agensi_' . date('Y-m-d') . '.xlsx';
header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
header('Content-Disposition: attachment; filename="' . $filename . '"');
header('Cache-Control: max-age=0');

(new Xlsx($spreadsheet))->save('php://output');
exit;

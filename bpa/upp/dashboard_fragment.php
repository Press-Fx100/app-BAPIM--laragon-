<?php
if (!defined('BPA_UPP_DASHBOARD_FRAGMENT_REQUEST')) {
    http_response_code(404);
    exit;
}

$yearStatement = $uppDashboardPdo->prepare("
    SELECT tahun FROM (
        SELECT DISTINCT tahun FROM program WHERE unit_id = :program_unit_id
        UNION
        SELECT DISTINCT tahun FROM sku_aktiviti WHERE unit_id = :sku_unit_id AND scope_type = 'UNIT'
        UNION
        SELECT DISTINCT tahun FROM bajet WHERE unit_id = :budget_unit_id
    ) available_years
    WHERE tahun IS NOT NULL
    ORDER BY tahun DESC
");
$yearStatement->execute([
    ':program_unit_id' => $uppDashboardUnitId,
    ':sku_unit_id' => $uppDashboardUnitId,
    ':budget_unit_id' => $uppDashboardUnitId,
]);
$availableYears = array_map('intval', $yearStatement->fetchAll(PDO::FETCH_COLUMN));
$uppDashboardShowAllYears = isset($uppDashboardShowAllYears)
    ? $uppDashboardShowAllYears
    : $uppDashboardYear === 0;
$currentYear = (int)date('Y');
$previousYears = array_filter($availableYears, static fn(int $year): bool => $year < $currentYear);
$defaultYear = in_array($currentYear, $availableYears, true)
    ? $currentYear
    : ($previousYears ? max($previousYears) : $currentYear);
$uppDashboardYear = $uppDashboardShowAllYears
    ? 0
    : (is_int($uppDashboardYear) && $uppDashboardYear > 0
        ? $uppDashboardYear
        : $defaultYear);
if (!$uppDashboardShowAllYears && !in_array($uppDashboardYear, $availableYears, true)) {
    $availableYears[] = $uppDashboardYear;
    rsort($availableYears);
}
$uppDashboardYearLabel = $uppDashboardShowAllYears ? 'Semua' : (string)$uppDashboardYear;

$programStatement = $uppDashboardPdo->prepare("
    SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'selesai' THEN 1 ELSE 0 END) AS selesai,
        SUM(CASE WHEN status = 'aktif' THEN 1 ELSE 0 END) AS aktif,
        COALESCE(SUM(bil_peserta), 0) AS total_peserta,
        COALESCE(SUM(perbelanjaan_rm), 0) AS total_belanja,
        COALESCE(SUM(dana_wakalah_rm), 0) AS total_wakalah
    FROM program
    WHERE unit_id = :unit_id AND (:all_years = 1 OR tahun = :tahun)
");
$programStatement->execute([
    ':unit_id' => $uppDashboardUnitId,
    ':tahun' => $uppDashboardYear,
    ':all_years' => $uppDashboardShowAllYears ? 1 : 0,
]);
$programTotals = $programStatement->fetch(PDO::FETCH_ASSOC) ?: [];

$budgetStatement = $uppDashboardPdo->prepare("
    SELECT COALESCE(SUM(jumlah_peruntukan_rm), 0)
    FROM bajet
    WHERE unit_id = :unit_id AND (:all_years = 1 OR tahun = :tahun)
");
$budgetStatement->execute([
    ':unit_id' => $uppDashboardUnitId,
    ':tahun' => $uppDashboardYear,
    ':all_years' => $uppDashboardShowAllYears ? 1 : 0,
]);
$totalBudget = (float)$budgetStatement->fetchColumn();
$totalSpending = (float)($programTotals['total_belanja'] ?? 0);
$totalWakalah = (float)($programTotals['total_wakalah'] ?? 0);
$totalBalance = $totalBudget - $totalSpending;
$budgetUsage = $totalBudget > 0 ? ($totalSpending / $totalBudget * 100) : 0;

$latestStatement = $uppDashboardPdo->prepare("
    SELECT program_id, nama_program, tahun, tarikh_mula, tarikh_tamat, status, bil_peserta
    FROM program
    WHERE unit_id = :unit_id AND (:all_years = 1 OR tahun = :tahun)
    ORDER BY updated_at DESC
    LIMIT 10
");
$latestStatement->execute([
    ':unit_id' => $uppDashboardUnitId,
    ':tahun' => $uppDashboardYear,
    ':all_years' => $uppDashboardShowAllYears ? 1 : 0,
]);
$latestPrograms = $latestStatement->fetchAll(PDO::FETCH_ASSOC);

$upcomingStatement = $uppDashboardPdo->prepare("
    SELECT program_id, nama_program, tarikh_mula, tarikh_tamat, status, bil_peserta
    FROM program
    WHERE unit_id = :unit_id
      AND tarikh_mula IS NOT NULL
      AND tarikh_mula >= CURDATE()
      AND tarikh_mula <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
      AND status <> 'batal'
    ORDER BY tarikh_mula ASC
    LIMIT 10
");
$upcomingStatement->execute([':unit_id' => $uppDashboardUnitId]);
$upcomingPrograms = $upcomingStatement->fetchAll(PDO::FETCH_ASSOC);

$skuStatement = $uppDashboardPdo->prepare("
    SELECT sku_aktiviti_id, tahun, bil, nama_aktiviti, jenis_sasaran, sasaran_nilai, sasaran_unit,
           sasaran_rm, cara_kira_pencapaian, manual_semasa_nilai
    FROM sku_aktiviti
    WHERE (:all_years = 1 OR tahun = :tahun) AND scope_type = 'UNIT' AND unit_id = :unit_id
    ORDER BY bil ASC
");
$skuStatement->execute([
    ':tahun' => $uppDashboardYear,
    ':unit_id' => $uppDashboardUnitId,
    ':all_years' => $uppDashboardShowAllYears ? 1 : 0,
]);
$skuProgress = [];
foreach ($skuStatement->fetchAll(PDO::FETCH_ASSOC) as $sku) {
    $currentValue = 0.0;
    $targetValue = (float)$sku['sasaran_nilai'];
    $calculationMethod = $sku['cara_kira_pencapaian'] ?? 'COUNT_PROGRAM';
    $targetUnit = strtolower(trim((string)($sku['sasaran_unit'] ?? '')));

    if ($calculationMethod === 'MANUAL') {
        $currentValue = (float)($sku['manual_semasa_nilai'] ?? 0);
        $target = $sku['jenis_sasaran'] === 'PERATUS_BAJET'
            ? (float)($sku['sasaran_rm'] ?? 0)
            : $targetValue;
        $actualPercent = $target > 0 ? ($currentValue / $target * 100) : 0;
    } elseif ($sku['jenis_sasaran'] === 'PERATUS_BAJET') {
        $budgetYearStatement = $uppDashboardPdo->prepare("
            SELECT COALESCE(SUM(perbelanjaan_rm), 0)
            FROM program
            WHERE unit_id = :unit_id AND tahun = :tahun
        ");
        $budgetYearStatement->execute([
            ':unit_id' => $uppDashboardUnitId,
            ':tahun' => (int)$sku['tahun'],
        ]);
        $currentValue = (float)$budgetYearStatement->fetchColumn();
        $annualBudgetStatement = $uppDashboardPdo->prepare("
            SELECT COALESCE(SUM(jumlah_peruntukan_rm), 0)
            FROM bajet
            WHERE unit_id = :unit_id AND tahun = :tahun
        ");
        $annualBudgetStatement->execute([
            ':unit_id' => $uppDashboardUnitId,
            ':tahun' => (int)$sku['tahun'],
        ]);
        $annualBudget = (float)$annualBudgetStatement->fetchColumn();
        $targetBudget = !empty($sku['sasaran_rm'])
            ? (float)$sku['sasaran_rm']
            : ($uppDashboardShowAllYears ? $annualBudget : $totalBudget);
        $actualPercent = $targetBudget > 0 ? ($currentValue / $targetBudget * 100) : 0;
    } else {
        if (strpos($targetUnit, 'program') !== false) {
            $actualStatement = $uppDashboardPdo->prepare("
                SELECT COUNT(*)
                FROM program
                WHERE unit_id = :unit_id AND tahun = :tahun
                  AND sku_aktiviti_id = :sku_id AND status = 'selesai'
            ");
        } else {
            $actualStatement = $uppDashboardPdo->prepare("
                SELECT COALESCE(SUM(bil_peserta), 0)
                FROM program
                WHERE unit_id = :unit_id AND tahun = :tahun
                  AND sku_aktiviti_id = :sku_id AND status = 'selesai'
            ");
        }
        $actualStatement->execute([
            ':unit_id' => $uppDashboardUnitId,
            ':tahun' => (int)$sku['tahun'],
            ':sku_id' => (int)$sku['sku_aktiviti_id'],
        ]);
        $currentValue = (float)$actualStatement->fetchColumn();
        $actualPercent = $targetValue > 0 ? ($currentValue / $targetValue * 100) : 0;
    }

    $skuProgress[] = [
        'sku' => $sku,
        'current' => $currentValue,
        'percent' => $actualPercent,
    ];
}

$formatDate = static fn($value): string => $value ? date('d/m/Y', strtotime((string)$value)) : '-';
$formatNumber = static function ($value): string {
    $number = (float)$value;
    return abs($number - round($number)) < 0.00001
        ? (string)(int)round($number)
        : rtrim(rtrim(number_format($number, 2, '.', ''), '0'), '.');
};
$unitProgramDashboard = [
    'unit' => 'UPP',
    'year' => $uppDashboardYearLabel,
    'kpis' => [
        [
            'label' => 'Jumlah Program (' . $uppDashboardYearLabel . ')',
            'value' => (int)($programTotals['total'] ?? 0),
            'descriptionParts' => [
                ['text' => 'Selesai: '],
                ['value' => (int)($programTotals['selesai'] ?? 0)],
                ['text' => ' | Aktif: '],
                ['value' => (int)($programTotals['aktif'] ?? 0)],
            ],
        ],
        [
            'label' => 'Jumlah Peserta',
            'value' => number_format((int)($programTotals['total_peserta'] ?? 0)),
            'descriptionParts' => [['text' => 'Berdasarkan Bilangan Peserta']],
        ],
        [
            'label' => 'Total Belanja Bajet (RM)',
            'value' => number_format($totalSpending, 2),
            'descriptionParts' => [
                ['text' => 'Dana Wakalah: RM '],
                ['value' => number_format($totalWakalah, 2)],
            ],
        ],
        [
            'label' => 'Total Peruntukan Bajet (RM)',
            'value' => number_format($totalBudget, 2),
            'descriptionParts' => [
                ['text' => '% Guna Bajet: '],
                ['value' => number_format($budgetUsage, 1), 'suffix' => '%'],
            ],
        ],
        [
            'label' => 'Total Baki Bajet (RM)',
            'value' => number_format($totalBalance, 2),
            'descriptionParts' => [['text' => 'Tidak ditolak Dana Wakalah']],
        ],
        [
            'label' => 'Dana Wakalah Unit (RM)',
            'value' => number_format($totalWakalah, 2),
            'descriptionParts' => [['text' => 'Tidak ditolak dalam baki bajet']],
        ],
    ],
    'skuEmptyMessage' => 'Tiada SKU UPP untuk tahun ini.',
    'skuRows' => array_map(static function (array $progress) use ($formatNumber): array {
        $sku = $progress['sku'];
        $targetUnit = (string)($sku['sasaran_unit'] ?? '');
        $currentText = $sku['jenis_sasaran'] === 'PERATUS_BAJET'
            ? 'Belanja: RM ' . number_format((float)$progress['current'], 2)
            : $formatNumber($progress['current']) . ' ' . ($targetUnit !== '' ? $targetUnit : 'unit');

        return [
            'bil' => (int)$sku['bil'],
            'activity' => ($uppDashboardShowAllYears ? (int)$sku['tahun'] . ' - ' : '') . (string)$sku['nama_aktiviti'],
            'target' => $formatNumber($sku['sasaran_nilai']) . ' ' . $targetUnit,
            'targetBudget' => $sku['jenis_sasaran'] === 'PERATUS_BAJET' && !empty($sku['sasaran_rm'])
                ? number_format((float)$sku['sasaran_rm'], 2)
                : null,
            'current' => $currentText,
            'percent' => number_format((float)$progress['percent'], 1),
            'over' => round((float)$progress['percent'], 1) >= 100,
        ];
    }, $skuProgress),
    'latestPrograms' => array_map(static function (array $program) use ($formatDate): array {
        return [
            'name' => (string)$program['nama_program'],
            'id' => (int)$program['program_id'],
            'year' => (int)$program['tahun'],
            'startDate' => $formatDate($program['tarikh_mula']),
            'endDate' => !empty($program['tarikh_tamat'])
                ? $formatDate($program['tarikh_tamat'])
                : null,
            'status' => (string)$program['status'],
            'participants' => (int)($program['bil_peserta'] ?? 0),
        ];
    }, $latestPrograms),
    'upcomingPrograms' => array_map(static function (array $program) use ($formatDate): array {
        return [
            'name' => (string)$program['nama_program'],
            'id' => (int)$program['program_id'],
            'startDate' => $formatDate($program['tarikh_mula']),
            'endDate' => null,
            'status' => (string)$program['status'],
            'participants' => (int)($program['bil_peserta'] ?? 0),
        ];
    }, $upcomingPrograms),
];

require __DIR__ . '/../unit_program_dashboard_content.php';

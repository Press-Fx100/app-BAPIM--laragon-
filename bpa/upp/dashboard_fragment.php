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
$currentYear = (int)date('Y');
$previousYears = array_filter($availableYears, static fn(int $year): bool => $year < $currentYear);
$defaultYear = in_array($currentYear, $availableYears, true)
    ? $currentYear
    : ($previousYears ? max($previousYears) : $currentYear);
$uppDashboardYear = $uppDashboardYear !== null && in_array($uppDashboardYear, $availableYears, true)
    ? $uppDashboardYear
    : $defaultYear;

$programStatement = $uppDashboardPdo->prepare("
    SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'selesai' THEN 1 ELSE 0 END) AS selesai,
        SUM(CASE WHEN status = 'aktif' THEN 1 ELSE 0 END) AS aktif,
        COALESCE(SUM(bil_peserta), 0) AS total_peserta,
        COALESCE(SUM(perbelanjaan_rm), 0) AS total_belanja,
        COALESCE(SUM(dana_wakalah_rm), 0) AS total_wakalah
    FROM program
    WHERE unit_id = :unit_id AND tahun = :tahun
");
$programStatement->execute([
    ':unit_id' => $uppDashboardUnitId,
    ':tahun' => $uppDashboardYear,
]);
$programTotals = $programStatement->fetch(PDO::FETCH_ASSOC) ?: [];

$budgetStatement = $uppDashboardPdo->prepare("
    SELECT COALESCE(SUM(jumlah_peruntukan_rm), 0)
    FROM bajet
    WHERE unit_id = :unit_id AND tahun = :tahun
");
$budgetStatement->execute([
    ':unit_id' => $uppDashboardUnitId,
    ':tahun' => $uppDashboardYear,
]);
$totalBudget = (float)$budgetStatement->fetchColumn();
$totalSpending = (float)($programTotals['total_belanja'] ?? 0);
$totalWakalah = (float)($programTotals['total_wakalah'] ?? 0);
$totalBalance = $totalBudget - $totalSpending;
$budgetUsage = $totalBudget > 0 ? ($totalSpending / $totalBudget * 100) : 0;

$latestStatement = $uppDashboardPdo->prepare("
    SELECT program_id, nama_program, tarikh_mula, tarikh_tamat, status, bil_peserta
    FROM program
    WHERE unit_id = :unit_id AND tahun = :tahun
    ORDER BY updated_at DESC
    LIMIT 10
");
$latestStatement->execute([
    ':unit_id' => $uppDashboardUnitId,
    ':tahun' => $uppDashboardYear,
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
    SELECT sku_aktiviti_id, bil, nama_aktiviti, jenis_sasaran, sasaran_nilai, sasaran_unit,
           sasaran_rm, cara_kira_pencapaian, manual_semasa_nilai
    FROM sku_aktiviti
    WHERE tahun = :tahun AND scope_type = 'UNIT' AND unit_id = :unit_id
    ORDER BY bil ASC
");
$skuStatement->execute([
    ':tahun' => $uppDashboardYear,
    ':unit_id' => $uppDashboardUnitId,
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
        $currentValue = $totalSpending;
        $targetBudget = !empty($sku['sasaran_rm'])
            ? (float)$sku['sasaran_rm']
            : $totalBudget;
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
            ':tahun' => $uppDashboardYear,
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

$escape = static fn($value): string => htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
$formatDate = static fn($value): string => $value ? date('d/m/Y', strtotime((string)$value)) : '-';
$formatNumber = static function ($value): string {
    $number = (float)$value;
    return abs($number - round($number)) < 0.00001
        ? (string)(int)round($number)
        : rtrim(rtrim(number_format($number, 2, '.', ''), '0'), '.');
};
$statusBadge = static function ($status) use ($escape): string {
    $status = (string)$status;
    $class = [
        'draft' => 'secondary',
        'aktif' => 'primary',
        'selesai' => 'success',
        'batal' => 'danger',
    ][$status] ?? 'secondary';
    return '<span class="badge status-badge bg-' . $class . ' text-uppercase">'
        . $escape($status) . '</span>';
};
?>
<section class="upp-dashboard-program-content" data-dashboard-unit="UPP" data-dashboard-year="<?= $uppDashboardYear ?>">
  <div class="row g-3 mb-3">
    <div class="col-md-3">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Jumlah Program (<?= $uppDashboardYear ?>)</div>
          <div class="kpi-number"><?= (int)($programTotals['total'] ?? 0) ?></div>
          <div class="small-muted">Selesai: <span class="kpi-sub-number"><?= (int)($programTotals['selesai'] ?? 0) ?></span> | Aktif: <span class="kpi-sub-number"><?= (int)($programTotals['aktif'] ?? 0) ?></span></div>
        </div>
      </div>
    </div>
    <div class="col-md-3">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Jumlah Peserta</div>
          <div class="kpi-number"><?= number_format((int)($programTotals['total_peserta'] ?? 0)) ?></div>
          <div class="small-muted">Berdasarkan bilangan peserta program</div>
        </div>
      </div>
    </div>
    <div class="col-md-3">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Total Belanja Bajet (RM)</div>
          <div class="kpi-number"><?= number_format($totalSpending, 2) ?></div>
          <div class="small-muted">Dana Wakalah: RM <span class="kpi-sub-number"><?= number_format($totalWakalah, 2) ?></span></div>
        </div>
      </div>
    </div>
    <div class="col-md-3">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Total Peruntukan Bajet (RM)</div>
          <div class="kpi-number"><?= number_format($totalBudget, 2) ?></div>
          <div class="small-muted">% Guna Bajet: <?= number_format($budgetUsage, 1) ?>%</div>
        </div>
      </div>
    </div>
  </div>
  <div class="row g-3 mb-3">
    <div class="col-md-6">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Total Baki Bajet (RM)</div>
          <div class="kpi-number"><?= number_format($totalBalance, 2) ?></div>
          <div class="small-muted">Tidak ditolak Dana Wakalah</div>
        </div>
      </div>
    </div>
    <div class="col-md-6">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Dana Wakalah Unit (RM)</div>
          <div class="kpi-number"><?= number_format($totalWakalah, 2) ?></div>
          <div class="small-muted">Tidak ditolak dalam baki bajet</div>
        </div>
      </div>
    </div>
  </div>

  <div class="card shadow-sm border-0 mb-3">
    <div class="card-body">
      <div class="bpa-unit-card-header">
        <h5>Progress SKU UPP (<?= $uppDashboardYear ?>)</h5>
        <span>Sasaran dan pencapaian SKU bagi tahun dipilih.</span>
      </div>
      <?php if (!$skuProgress): ?>
        <div class="text-muted">Tiada SKU UPP untuk tahun ini.</div>
      <?php else: ?>
        <div class="table-responsive">
          <table class="table table-bordered mb-0">
            <thead>
              <tr>
                <th style="width:60px;">BIL</th>
                <th>AKTIVITI</th>
                <th style="width:180px;">SASARAN</th>
                <th style="width:220px;">SEMASA</th>
                <th style="width:140px;">PENCAPAIAN</th>
              </tr>
            </thead>
            <tbody>
              <?php foreach ($skuProgress as $progress):
                  $sku = $progress['sku'];
                  $targetUnit = (string)($sku['sasaran_unit'] ?? '');
                  $targetText = $formatNumber($sku['sasaran_nilai']) . ' ' . $targetUnit;
                  $currentText = $sku['jenis_sasaran'] === 'PERATUS_BAJET'
                      ? 'Belanja: RM ' . number_format($progress['current'], 2)
                      : $formatNumber($progress['current']) . ' ' . ($targetUnit !== '' ? $targetUnit : 'unit');
              ?>
                <tr>
                  <td class="text-center fw-bold"><?= (int)$sku['bil'] ?></td>
                  <td><?= nl2br($escape($sku['nama_aktiviti'])) ?></td>
                  <td class="text-center">
                    <?= $escape($targetText) ?>
                    <?php if ($sku['jenis_sasaran'] === 'PERATUS_BAJET' && !empty($sku['sasaran_rm'])): ?>
                      <div class="small-muted">RM <?= number_format((float)$sku['sasaran_rm'], 2) ?></div>
                    <?php endif; ?>
                  </td>
                  <td class="text-center"><?= $escape($currentText) ?></td>
                  <td class="text-center<?= $progress['percent'] > 100 ? ' bpa-sku-achievement-over' : '' ?>"><?= number_format($progress['percent'], 1) ?>%</td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      <?php endif; ?>
    </div>
  </div>

  <div class="row g-3">
    <div class="col-lg-6">
      <div class="card shadow-sm border-0 h-100">
        <div class="card-body">
          <div class="bpa-unit-card-header">
            <h5>10 Program Terkini (<?= $uppDashboardYear ?>)</h5>
            <span>Program terkini untuk tahun dipilih.</span>
          </div>
          <?php if (!$latestPrograms): ?>
            <div class="text-muted">Tiada program untuk tahun ini.</div>
          <?php else: ?>
            <div class="table-responsive">
              <table class="table table-bordered mb-0">
                <thead>
                  <tr><th>Program</th><th style="width:120px;">Tarikh</th><th style="width:95px;">Status</th><th style="width:90px;">Peserta</th></tr>
                </thead>
                <tbody>
                  <?php foreach ($latestPrograms as $program): ?>
                    <tr>
                      <td><?= $escape($program['nama_program']) ?><div class="small-muted">ID: <?= (int)$program['program_id'] ?></div></td>
                      <td class="text-center"><?= $formatDate($program['tarikh_mula']) ?><?php if (!empty($program['tarikh_tamat'])): ?><div class="small-muted">- <?= $formatDate($program['tarikh_tamat']) ?></div><?php endif; ?></td>
                      <td class="text-center"><?= $statusBadge($program['status']) ?></td>
                      <td class="text-center"><?= (int)($program['bil_peserta'] ?? 0) ?></td>
                    </tr>
                  <?php endforeach; ?>
                </tbody>
              </table>
            </div>
          <?php endif; ?>
        </div>
      </div>
    </div>
    <div class="col-lg-6">
      <div class="card shadow-sm border-0 h-100">
        <div class="card-body">
          <div class="bpa-unit-card-header">
            <h5>Program Akan Datang</h5>
            <span>Program yang dijadualkan bermula dalam 30 hari akan datang.</span>
          </div>
          <?php if (!$upcomingPrograms): ?>
            <div class="text-muted">Tiada program akan datang dalam 30 hari.</div>
          <?php else: ?>
            <div class="table-responsive">
              <table class="table table-bordered mb-0">
                <thead>
                  <tr><th>Program</th><th style="width:120px;">Tarikh</th><th style="width:95px;">Status</th><th style="width:90px;">Peserta</th></tr>
                </thead>
                <tbody>
                  <?php foreach ($upcomingPrograms as $program): ?>
                    <tr>
                      <td><?= $escape($program['nama_program']) ?><div class="small-muted">ID: <?= (int)$program['program_id'] ?></div></td>
                      <td class="text-center"><?= $formatDate($program['tarikh_mula']) ?></td>
                      <td class="text-center"><?= $statusBadge($program['status']) ?></td>
                      <td class="text-center"><?= (int)($program['bil_peserta'] ?? 0) ?></td>
                    </tr>
                  <?php endforeach; ?>
                </tbody>
              </table>
            </div>
          <?php endif; ?>
        </div>
      </div>
    </div>
  </div>
</section>

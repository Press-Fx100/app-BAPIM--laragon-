<?php
require_once __DIR__ . '/../init.php';
require_login();

if (!isset($_SESSION['user'])) {
    header("Location: /bpa/login.php");
    exit;
}

$name   = htmlspecialchars($_SESSION['user']['user_nama'] ?? 'User');
$role   = $_SESSION['user']['role'] ?? 'staff';
$unitId = $_SESSION['user']['unit_id'] ?? null;

// ===== Dapatkan unit_id UPU (ikut DB) =====
$stmtU = $pdo->prepare("SELECT unit_id FROM unit WHERE nama_unit='UPU' LIMIT 1");
$stmtU->execute();
$upu = $stmtU->fetch(PDO::FETCH_ASSOC);
if (!$upu) die("Unit UPU belum wujud dalam table unit.");
$UPU_UNIT_ID = (int)$upu['unit_id'];

// ===== Guard: selain admin mesti UPU sahaja =====
if ($role !== 'admin') {
    if ((int)$unitId !== $UPU_UNIT_ID && !has_bpa_unit_view_permission('UPU')) {
        header("Location: /bpa/dashboard.php?error=" . urlencode("Akaun anda bukan UPU."));
        exit;
    }
}

// ===== Tahun =====
$requestedYear = $_GET['tahun'] ?? null;
$showAllYears = is_scalar($requestedYear) && strtolower((string)$requestedYear) === 'semua';
$requestedYear = is_scalar($requestedYear) && ctype_digit((string)$requestedYear)
    ? (int)$requestedYear
    : null;
$tahun = $requestedYear ?? (int)date('Y');

// Tahun dropdown (gabung program + sku UPU + bajet UPU)
$years = $pdo->prepare("
    SELECT tahun FROM (
        SELECT DISTINCT tahun FROM program WHERE unit_id = :unit_id
        UNION
        SELECT DISTINCT tahun FROM sku_aktiviti WHERE unit_id = :unit_id AND scope_type='UNIT'
        UNION
        SELECT DISTINCT tahun FROM bajet WHERE unit_id = :unit_id
    ) x
    ORDER BY tahun DESC
");
$years->execute([':unit_id' => $UPU_UNIT_ID]);
$years = array_map('intval', $years->fetchAll(PDO::FETCH_COLUMN));
$currentYear = (int)date('Y');
$previousYears = array_filter($years, static fn(int $year): bool => $year < $currentYear);
$defaultYear = in_array($currentYear, $years, true)
    ? $currentYear
    : (max($previousYears) ?: $currentYear);
$tahun = $requestedYear !== null || $showAllYears
    ? ($showAllYears ? 0 : $requestedYear)
    : $defaultYear;
if (!$showAllYears && !in_array($tahun, $years, true)) {
    $years[] = $tahun;
    rsort($years);
}
$tahunLabel = $showAllYears ? 'Semua' : (string)$tahun;

// ===== Helpers =====
function fmtNumberNice($n){
    if ($n === null) return '-';
    $n = (float)$n;
    if (abs($n - round($n)) < 0.00001) return (string)intval(round($n));
    return rtrim(rtrim(number_format($n, 2, '.', ''), '0'), '.');
}
function fmtDate($d){
    if (!$d) return '-';
    return date('d/m/Y', strtotime($d));
}
function badgeStatus($s){
    $map = [
        'draft'   => 'secondary',
        'aktif'   => 'primary',
        'selesai' => 'success',
        'batal'   => 'danger',
    ];
    $c = $map[$s] ?? 'secondary';
    $s = htmlspecialchars((string)$s);
    return "<span class='badge status-badge bg-$c text-uppercase'>$s</span>";
}

// ===== KPI Program (Tahun dipilih) =====
$stmt = $pdo->prepare("
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN status='selesai' THEN 1 ELSE 0 END) AS selesai,
      SUM(CASE WHEN status='aktif' THEN 1 ELSE 0 END) AS aktif,
      SUM(CASE WHEN status='draft' THEN 1 ELSE 0 END) AS draft,
      SUM(CASE WHEN status='batal' THEN 1 ELSE 0 END) AS batal,
      COALESCE(SUM(bil_peserta),0) AS total_peserta,
      COALESCE(SUM(peruntukan_rm),0) AS total_peruntukan_program,
      COALESCE(SUM(perbelanjaan_rm),0) AS total_belanja,
      COALESCE(SUM(dana_wakalah_rm),0) AS total_wakalah
    FROM program
    WHERE unit_id = :unit_id AND (:all_years = 1 OR tahun = :tahun)
");
$stmt->execute([':unit_id'=>$UPU_UNIT_ID, ':tahun'=>$tahun, ':all_years'=>$showAllYears ? 1 : 0]);
$sum = $stmt->fetch(PDO::FETCH_ASSOC) ?: [
    'total'=>0,'selesai'=>0,'aktif'=>0,'draft'=>0,'batal'=>0,
    'total_peserta'=>0,'total_peruntukan_program'=>0,'total_belanja'=>0,'total_wakalah'=>0
];

// ===== BAJET RASMI UPU =====
$stmtBajet = $pdo->prepare("
    SELECT
      COALESCE(SUM(jumlah_peruntukan_rm),0) AS total_peruntukan_bajet,
      COALESCE(SUM(jumlah_dana_wakalah_rm),0) AS total_wakalah_bajet
    FROM bajet
    WHERE unit_id = :unit_id AND (:all_years = 1 OR tahun = :tahun)
");
$stmtBajet->execute([':unit_id'=>$UPU_UNIT_ID, ':tahun'=>$tahun, ':all_years'=>$showAllYears ? 1 : 0]);
$bajetSum = $stmtBajet->fetch(PDO::FETCH_ASSOC) ?: [
    'total_peruntukan_bajet' => 0,
    'total_wakalah_bajet' => 0
];

$totalPeruntukanBajet = (float)$bajetSum['total_peruntukan_bajet'];
$totalBelanjaBajet    = (float)$sum['total_belanja'];   // perbelanjaan_rm sahaja
$totalWakalahUnit     = (float)$sum['total_wakalah'];   // paparan asing
$totalBakiBajet       = $totalPeruntukanBajet - $totalBelanjaBajet;
$percentBajetUnit     = $totalPeruntukanBajet > 0 ? ($totalBelanjaBajet / $totalPeruntukanBajet * 100) : 0;

// ===== Program terkini (10) =====
$stmt = $pdo->prepare("
    SELECT program_id, nama_program, tahun, tarikh_mula, tarikh_tamat, status, bil_peserta, peruntukan_rm, perbelanjaan_rm, dana_wakalah_rm, updated_at
    FROM program
    WHERE unit_id = :unit_id AND (:all_years = 1 OR tahun = :tahun)
    ORDER BY updated_at DESC
    LIMIT 10
");
$stmt->execute([':unit_id'=>$UPU_UNIT_ID, ':tahun'=>$tahun, ':all_years'=>$showAllYears ? 1 : 0]);
$latestPrograms = $stmt->fetchAll(PDO::FETCH_ASSOC);

// ===== Program akan datang (30 hari) =====
$stmt = $pdo->prepare("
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
$stmt->execute([':unit_id'=>$UPU_UNIT_ID]);
$upcomingPrograms = $stmt->fetchAll(PDO::FETCH_ASSOC);

// ===== SKU UPU + Progress =====
$stmt = $pdo->prepare("
    SELECT
      sku_aktiviti_id, tahun, bil, nama_aktiviti, jenis_sasaran, sasaran_nilai, sasaran_unit,
      peruntukan_paparan_rm, sasaran_rm, cara_kira_pencapaian, manual_semasa_nilai
    FROM sku_aktiviti
    WHERE (:all_years = 1 OR tahun = :tahun) AND scope_type='UNIT' AND unit_id = :unit_id
    ORDER BY bil ASC
");
$stmt->execute([':tahun'=>$tahun, ':unit_id'=>$UPU_UNIT_ID, ':all_years'=>$showAllYears ? 1 : 0]);
$skus = $stmt->fetchAll(PDO::FETCH_ASSOC);

$skuProgress = [];
foreach ($skus as $sku) {

    $skuId = (int)$sku['sku_aktiviti_id'];
    $jenis = $sku['jenis_sasaran'];
    $caraKira = $sku['cara_kira_pencapaian'] ?? 'COUNT_PROGRAM';
    $sasaranNilai = (float)$sku['sasaran_nilai'];
    $sasaranUnit  = strtolower(trim((string)($sku['sasaran_unit'] ?? '')));

    $semasa = 0;
    $actualPct = 0.0;

    if ($caraKira === 'MANUAL') {
        $semasa = (float)($sku['manual_semasa_nilai'] ?? 0);
        $sasaran = $jenis === 'PERATUS_BAJET'
            ? (float)($sku['sasaran_rm'] ?? 0)
            : $sasaranNilai;
        $actualPct = $sasaran > 0 ? ($semasa / $sasaran * 100.0) : 0.0;
    // PERATUS_BAJET: kira guna semua program UPU (bukan ikut sku_id)
    } elseif ($jenis === 'PERATUS_BAJET') {
        $stmtB = $pdo->prepare("
            SELECT COALESCE(SUM(perbelanjaan_rm),0) AS total_belanja
            FROM program
            WHERE unit_id = :unit_id AND tahun = :tahun
        ");
        $stmtB->execute([':unit_id'=>$UPU_UNIT_ID, ':tahun'=>(int)$sku['tahun']]);
        $b = $stmtB->fetch(PDO::FETCH_ASSOC) ?: ['total_belanja'=>0];

        $totalBel = (float)$b['total_belanja'];

        // guna sasaran_rm jika ada, kalau tak ada guna bajet rasmi unit
        $yearBudgetStatement = $pdo->prepare("
            SELECT COALESCE(SUM(jumlah_peruntukan_rm),0)
            FROM bajet
            WHERE unit_id = :unit_id AND tahun = :tahun
        ");
        $yearBudgetStatement->execute([':unit_id'=>$UPU_UNIT_ID, ':tahun'=>(int)$sku['tahun']]);
        $yearBudget = (float)$yearBudgetStatement->fetchColumn();
        $targetRm = !empty($sku['sasaran_rm'])
            ? (float)$sku['sasaran_rm']
            : ($showAllYears ? $yearBudget : $totalPeruntukanBajet);

        $actualPct = ($targetRm > 0) ? ($totalBel / $targetRm * 100.0) : 0.0;
        $semasa = $totalBel;

    } else {
        // selain bajet:
        // jika sasaran unit ada perkataan "program" => COUNT program selesai
        // selain itu => SUM bil_peserta program selesai
        if (strpos($sasaranUnit, 'program') !== false) {
            $stmtC = $pdo->prepare("
                SELECT COUNT(*) AS c
                FROM program
                WHERE unit_id = :unit_id AND tahun = :tahun AND sku_aktiviti_id = :sku_id AND status='selesai'
            ");
            $stmtC->execute([':unit_id'=>$UPU_UNIT_ID, ':tahun'=>(int)$sku['tahun'], ':sku_id'=>$skuId]);
            $semasa = (int)($stmtC->fetchColumn() ?? 0);
        } else {
            $stmtS = $pdo->prepare("
                SELECT COALESCE(SUM(bil_peserta),0) AS s
                FROM program
                WHERE unit_id = :unit_id AND tahun = :tahun AND sku_aktiviti_id = :sku_id AND status='selesai'
            ");
            $stmtS->execute([':unit_id'=>$UPU_UNIT_ID, ':tahun'=>(int)$sku['tahun'], ':sku_id'=>$skuId]);
            $semasa = (int)($stmtS->fetchColumn() ?? 0);
        }

        $actualPct = ($sasaranNilai > 0) ? ($semasa / $sasaranNilai * 100.0) : 0.0;
    }

    $skuProgress[] = [
        'sku' => $sku,
        'semasa' => $semasa,
        'actual_pct' => $actualPct
    ];
}
?>
<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8">
  <title>Dashboard UPU</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <style>
    body { background:#f4f6f8; padding-top:70px; }
    .offcanvas { width:290px; }
    .card-kpi .kpi-number{ font-size:26px; font-weight:800; }
    .small-muted{ font-size:12px; color:#6c757d; }
    .table thead th{ background:#e9a47f; border:1px solid #000 !important; text-align:center; vertical-align:middle; }
    .table tbody td{ border:1px solid #000 !important; vertical-align:top; font-size:13px; }
  </style>
</head>
<body>

<?php
if ($role === 'admin') {
    require_once __DIR__ . '/../admin/sidebar.php';
} elseif ($role === 'editor') {
    require_once __DIR__ . '/sidebar_editor.php';
} else {
    require_once __DIR__ . '/sidebar_staff.php';
}
?>

<div class="container mt-4">

  <div class="d-flex justify-content-between align-items-center mb-3 bpa-unit-dashboard-toolbar">
    <div>
      <h4 class="fw-bold mb-0">Dashboard UPU</h4>
      <div class="small-muted">Ringkasan program + progress SKU UPU (<?= htmlspecialchars($tahunLabel) ?>)</div>
    </div>

    <div class="bpa-unit-dashboard-tools">
      <form class="d-flex gap-2 bpa-unit-dashboard-year-form bpa-upp-year-action" method="get">
        <label class="visually-hidden" for="bpa-unit-dashboard-year">Tahun dashboard UPU</label>
        <span class="bpa-admin-action-icon" aria-hidden="true"><i class="bi bi-calendar3"></i></span>
        <select id="bpa-unit-dashboard-year" name="tahun"
                class="form-select bpa-admin-year-select" aria-label="Pilih tahun dashboard UPU"
                data-current-year="<?= htmlspecialchars($tahunLabel) ?>"
                data-available-years="<?= htmlspecialchars(json_encode($years), ENT_QUOTES, 'UTF-8') ?>">
          <option value="semua" <?= $showAllYears ? 'selected' : '' ?>>Semua</option>
          <?php foreach ($years as $year): ?>
            <option value="<?= (int)$year ?>" <?= !$showAllYears && (int)$year === (int)$tahun ? 'selected' : '' ?>>
              <?= (int)$year ?>
            </option>
          <?php endforeach; ?>
        </select>
        <input type="hidden" name="unit" value="UPU">
      </form>
      <nav class="bpa-admin-actions bpa-unit-dashboard-actions" aria-label="Pautan dashboard UPU">
        <a class="bpa-admin-action bpa-admin-action--program" href="/bpa/laporan/program_list?unit=UPU" data-app-navigation>
          <span class="bpa-admin-action-icon"><i class="bi bi-file-earmark-text" aria-hidden="true"></i></span>
          <span>Program</span>
        </a>
      </nav>
    </div>
  </div>

  <?php
  $unitProgramDashboard = [
      'unit' => 'UPU',
      'year' => $tahunLabel,
      'kpis' => [
          [
              'label' => 'Jumlah Program (' . $tahunLabel . ')',
              'value' => (int)$sum['total'],
              'descriptionParts' => [
                  ['text' => 'Selesai: '],
                  ['value' => (int)$sum['selesai']],
                  ['text' => ' | Aktif: '],
                  ['value' => (int)$sum['aktif']],
              ],
          ],
          [
              'label' => 'Jumlah Peserta',
              'value' => (int)$sum['total_peserta'],
              'descriptionParts' => [['text' => 'Berdasarkan Bilangan Peserta']],
          ],
          [
              'label' => 'Total Belanja Bajet (RM)',
              'value' => number_format($totalBelanjaBajet, 2),
              'descriptionParts' => [
                  ['text' => 'Dana Wakalah: RM '],
                  ['value' => number_format($totalWakalahUnit, 2)],
              ],
          ],
          [
              'label' => 'Total Peruntukan Bajet (RM)',
              'value' => number_format($totalPeruntukanBajet, 2),
              'descriptionParts' => [
                  ['text' => '% Guna Bajet: '],
                  ['value' => number_format($percentBajetUnit, 1), 'suffix' => '%'],
              ],
          ],
          [
              'label' => 'Total Baki Bajet (RM)',
              'value' => number_format($totalBakiBajet, 2),
              'descriptionParts' => [['text' => 'Tidak ditolak Dana Wakalah']],
          ],
          [
              'label' => 'Dana Wakalah Unit (RM)',
              'value' => number_format($totalWakalahUnit, 2),
              'descriptionParts' => [['text' => 'Tidak ditolak dalam baki bajet']],
          ],
      ],
      'skuEmptyMessage' => 'Tiada SKU UPU untuk tahun ini.',
      'skuRows' => array_map(static function (array $progress) use ($showAllYears): array {
          $sku = $progress['sku'];
          $targetUnit = (string)($sku['sasaran_unit'] ?? '');
          $currentValue = $progress['semasa'];
          $currentText = $sku['jenis_sasaran'] === 'PERATUS_BAJET'
              ? 'Belanja: RM ' . number_format((float)$currentValue, 2)
              : fmtNumberNice($currentValue) . ' ' . ($targetUnit !== '' ? $targetUnit : 'unit');

          return [
              'bil' => (int)$sku['bil'],
              'activity' => ($showAllYears ? (int)$sku['tahun'] . ' - ' : '') . (string)$sku['nama_aktiviti'],
              'target' => fmtNumberNice($sku['sasaran_nilai']) . ' ' . $targetUnit,
              'targetBudget' => $sku['jenis_sasaran'] === 'PERATUS_BAJET' && !empty($sku['sasaran_rm'])
                  ? number_format((float)$sku['sasaran_rm'], 2)
                  : null,
              'current' => $currentText,
              'percent' => number_format((float)$progress['actual_pct'], 1),
              'over' => round((float)$progress['actual_pct'], 1) >= 100,
          ];
      }, $skuProgress),
      'latestPrograms' => array_map(static function (array $program): array {
          return [
              'name' => (string)$program['nama_program'],
              'id' => (int)$program['program_id'],
              'year' => (int)$program['tahun'],
              'startDate' => fmtDate($program['tarikh_mula']),
              'endDate' => !empty($program['tarikh_tamat']) ? fmtDate($program['tarikh_tamat']) : null,
              'status' => (string)$program['status'],
              'participants' => (int)($program['bil_peserta'] ?? 0),
          ];
      }, $latestPrograms),
      'upcomingPrograms' => array_map(static function (array $program): array {
          return [
              'name' => (string)$program['nama_program'],
              'id' => null,
              'startDate' => fmtDate($program['tarikh_mula']),
              'endDate' => null,
              'status' => (string)$program['status'],
              'participants' => (int)($program['bil_peserta'] ?? 0),
          ];
      }, $upcomingPrograms),
  ];
  require __DIR__ . '/../unit_program_dashboard_content.php';
  ?>

</div>

<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
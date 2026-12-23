<?php
require_once __DIR__ . '/../init.php';

require_login();

$role   = $_SESSION['user']['role'] ?? 'staff';   // admin/editor/staff
$unitId = $_SESSION['user']['unit_id'] ?? null;

// === Dapatkan unit_id ULK ikut DB ===
$stmtU = $pdo->prepare("SELECT unit_id FROM unit WHERE nama_unit='ULK' LIMIT 1");
$stmtU->execute();
$ulk = $stmtU->fetch(PDO::FETCH_ASSOC);
if (!$ulk) {
    die("Unit ULK belum wujud dalam table unit.");
}
$ULK_UNIT_ID = (int)$ulk['unit_id'];

// Admin boleh masuk juga
if ($role !== 'admin') {
    if ((int)$unitId !== $ULK_UNIT_ID && !has_bpa_unit_view_permission('ULK')) {
        header("Location: /bpa/login.php?error=" . urlencode("Akaun anda bukan ULK."));
        exit;
    }
}

// Nama user
$name = htmlspecialchars($_SESSION['user']['user_nama'] ?? 'User');

// Tahun filter
$requestedYear = $_GET['tahun'] ?? null;
$showAllYears = is_scalar($requestedYear) && strtolower((string)$requestedYear) === 'semua';
$requestedYear = is_scalar($requestedYear) && ctype_digit((string)$requestedYear) ? (int)$requestedYear : null;
$tahun = $requestedYear ?? (int)date('Y');

// Tahun dropdown (ambil dari bajet / sku_aktiviti / program)
$yearsStmt = $pdo->prepare("
    SELECT tahun FROM (
        SELECT DISTINCT tahun FROM program WHERE unit_id = :unit_id
        UNION
        SELECT DISTINCT tahun FROM sku_aktiviti WHERE unit_id = :unit_id AND scope_type='UNIT'
        UNION
        SELECT DISTINCT tahun FROM bajet WHERE unit_id = :unit_id
    ) x
    ORDER BY tahun DESC
");
$yearsStmt->execute([':unit_id' => $ULK_UNIT_ID]);
$years = array_map('intval', $yearsStmt->fetchAll(PDO::FETCH_COLUMN));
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

// ===== SUMMARY PROGRAM ULK =====
$stmt = $pdo->prepare("
    SELECT
      COUNT(*) AS total,
      SUM(CASE WHEN p.status='selesai' THEN 1 ELSE 0 END) AS selesai,
      SUM(CASE WHEN p.status='aktif' THEN 1 ELSE 0 END) AS aktif,
      SUM(CASE WHEN p.status='draft' THEN 1 ELSE 0 END) AS draft,
      SUM(CASE WHEN p.status='batal' THEN 1 ELSE 0 END) AS batal,
      COALESCE(SUM(
        CASE
          WHEN pud.program_id IS NOT NULL THEN COALESCE(pud.jumlah_peserta_semasa,0)
          ELSE COALESCE(p.bil_peserta,0)
        END
      ),0) AS total_peserta,
      COALESCE(SUM(p.perbelanjaan_rm),0) AS total_belanja,
      COALESCE(SUM(p.dana_wakalah_rm),0) AS total_wakalah
    FROM program p
    LEFT JOIN program_ulk_detail pud ON pud.program_id = p.program_id
    WHERE p.unit_id = :unit_id AND (:all_years = 1 OR p.tahun = :tahun)
");
$stmt->execute([':unit_id'=>$ULK_UNIT_ID, ':tahun'=>$tahun, ':all_years'=>$showAllYears ? 1 : 0]);
$sum = $stmt->fetch(PDO::FETCH_ASSOC) ?: [
    'total'=>0,'selesai'=>0,'aktif'=>0,'draft'=>0,'batal'=>0,
    'total_peserta'=>0,'total_belanja'=>0,'total_wakalah'=>0
];

// ===== BAJET RASMI ULK =====
$stmtBajet = $pdo->prepare("
    SELECT
      COALESCE(SUM(jumlah_peruntukan_rm),0) AS total_peruntukan_bajet,
      COALESCE(SUM(jumlah_dana_wakalah_rm),0) AS total_wakalah_bajet
    FROM bajet
    WHERE unit_id = :unit_id AND (:all_years = 1 OR tahun = :tahun)
");
$stmtBajet->execute([':unit_id'=>$ULK_UNIT_ID, ':tahun'=>$tahun, ':all_years'=>$showAllYears ? 1 : 0]);
$bajetSum = $stmtBajet->fetch(PDO::FETCH_ASSOC) ?: [
    'total_peruntukan_bajet' => 0,
    'total_wakalah_bajet' => 0
];

$totalPeruntukanBajet = (float)$bajetSum['total_peruntukan_bajet'];
$totalBelanjaBajet    = (float)$sum['total_belanja'];   // perbelanjaan_rm sahaja
$totalWakalahUnit     = (float)$sum['total_wakalah'];   // paparan asing
$totalBakiBajet       = $totalPeruntukanBajet - $totalBelanjaBajet;
$percentBajetUnit     = $totalPeruntukanBajet > 0 ? ($totalBelanjaBajet / $totalPeruntukanBajet * 100) : 0;

// ===== PROGRAM TERKINI =====
$stmt = $pdo->prepare("
    SELECT
      p.program_id,
      p.nama_program,
      p.tahun,
      p.tarikh_mula,
      p.tarikh_tamat,
      p.status,
      COALESCE(pud.jumlah_peserta_semasa, p.bil_peserta, 0) AS bil_peserta,
      p.updated_at,
      p.peruntukan_rm,
      p.perbelanjaan_rm,
      p.dana_wakalah_rm
    FROM program p
    LEFT JOIN program_ulk_detail pud ON pud.program_id = p.program_id
    WHERE p.unit_id = :unit_id AND (:all_years = 1 OR p.tahun = :tahun)
    ORDER BY p.updated_at DESC
    LIMIT 10
");
$stmt->execute([':unit_id'=>$ULK_UNIT_ID, ':tahun'=>$tahun, ':all_years'=>$showAllYears ? 1 : 0]);
$latestPrograms = $stmt->fetchAll(PDO::FETCH_ASSOC);

// ===== PROGRAM AKAN DATANG (30 hari) =====
$stmt = $pdo->prepare("
    SELECT
      p.program_id,
      p.nama_program,
      p.tarikh_mula,
      p.tarikh_tamat,
      p.status,
      COALESCE(pud.kuota, p.bil_peserta, 0) AS kuota
    FROM program p
    LEFT JOIN program_ulk_detail pud ON pud.program_id = p.program_id
    WHERE p.unit_id = :unit_id
      AND p.tarikh_mula IS NOT NULL
      AND p.tarikh_mula >= CURDATE()
      AND p.tarikh_mula <= DATE_ADD(CURDATE(), INTERVAL 30 DAY)
      AND p.status <> 'batal'
    ORDER BY p.tarikh_mula ASC
    LIMIT 10
");
$stmt->execute([':unit_id'=>$ULK_UNIT_ID]);
$upcomingPrograms = $stmt->fetchAll(PDO::FETCH_ASSOC);

// ===== SKU ULK + PROGRESS =====
$stmt = $pdo->prepare("
    SELECT
      sku_aktiviti_id, tahun, bil, nama_aktiviti, jenis_sasaran, sasaran_nilai, sasaran_unit,
      peruntukan_paparan_rm, sasaran_rm, cara_kira_pencapaian, manual_semasa_nilai
    FROM sku_aktiviti
    WHERE (:all_years = 1 OR tahun = :tahun) AND scope_type='UNIT' AND unit_id = :unit_id
    ORDER BY bil ASC
");
$stmt->execute([':tahun'=>$tahun, ':unit_id'=>$ULK_UNIT_ID, ':all_years'=>$showAllYears ? 1 : 0]);
$skus = $stmt->fetchAll(PDO::FETCH_ASSOC);

// Kira progress untuk setiap SKU
$skuProgress = [];
foreach ($skus as $sku) {

    $skuId = (int)$sku['sku_aktiviti_id'];
    $jenis = $sku['jenis_sasaran'];
    $caraKira = $sku['cara_kira_pencapaian'] ?? 'COUNT_PROGRAM';
    $sasaranNilai = (float)$sku['sasaran_nilai'];
    $sasaranUnit  = strtolower(trim((string)($sku['sasaran_unit'] ?? '')));

    $sem = 0;
    $actualPct = 0.0;

    if ($caraKira === 'MANUAL') {
        $sem = (float)($sku['manual_semasa_nilai'] ?? 0);
        $sasaran = $jenis === 'PERATUS_BAJET'
            ? (float)($sku['sasaran_rm'] ?? 0)
            : $sasaranNilai;
        $actualPct = $sasaran > 0 ? ($sem / $sasaran * 100.0) : 0.0;
    } elseif ($jenis === 'PERATUS_BAJET') {
        // semua program ULK, bukan ikut sku_id
        $stmtB = $pdo->prepare("
            SELECT COALESCE(SUM(perbelanjaan_rm),0) AS total_belanja
            FROM program
            WHERE unit_id = :unit_id AND tahun = :tahun
        ");
        $stmtB->execute([':unit_id'=>$ULK_UNIT_ID, ':tahun'=>(int)$sku['tahun']]);
        $b = $stmtB->fetch(PDO::FETCH_ASSOC) ?: ['total_belanja'=>0];

        $totalBel = (float)$b['total_belanja'];

        // guna sasaran_rm jika ada, kalau tak ada guna bajet rasmi unit
        $yearBudgetStatement = $pdo->prepare("
            SELECT COALESCE(SUM(jumlah_peruntukan_rm),0)
            FROM bajet
            WHERE unit_id = :unit_id AND tahun = :tahun
        ");
        $yearBudgetStatement->execute([':unit_id'=>$ULK_UNIT_ID, ':tahun'=>(int)$sku['tahun']]);
        $yearBudget = (float)$yearBudgetStatement->fetchColumn();
        $targetRm = !empty($sku['sasaran_rm'])
            ? (float)$sku['sasaran_rm']
            : ($showAllYears ? $yearBudget : $totalPeruntukanBajet);

        $actualPct = ($targetRm > 0) ? ($totalBel / $targetRm * 100.0) : 0.0;
        $sem = $totalBel;

    } else {
        // jika sasaran unit ada perkataan "program" => kira COUNT program selesai
        if (strpos($sasaranUnit, 'program') !== false) {
            $stmtC = $pdo->prepare("
                SELECT COUNT(*) AS c
                FROM program
                WHERE unit_id = :unit_id
                  AND tahun = :tahun
                  AND sku_aktiviti_id = :sku_id
                  AND status='selesai'
            ");
            $stmtC->execute([
                ':unit_id'=>$ULK_UNIT_ID,
                ':tahun'=>(int)$sku['tahun'],
                ':sku_id'=>$skuId
            ]);
            $sem = (int)($stmtC->fetchColumn() ?? 0);

        } else {
            // selain program => SUM peserta sebenar ULK dari program_ulk_detail
            $stmtS = $pdo->prepare("
                SELECT COALESCE(SUM(COALESCE(pud.jumlah_peserta_semasa, p.bil_peserta, 0)),0) AS s
                FROM program p
                LEFT JOIN program_ulk_detail pud ON pud.program_id = p.program_id
                WHERE p.unit_id = :unit_id
                  AND p.tahun = :tahun
                  AND p.sku_aktiviti_id = :sku_id
                  AND p.status='selesai'
            ");
            $stmtS->execute([
                ':unit_id'=>$ULK_UNIT_ID,
                ':tahun'=>(int)$sku['tahun'],
                ':sku_id'=>$skuId
            ]);
            $sem = (int)($stmtS->fetchColumn() ?? 0);
        }

        $actualPct = ($sasaranNilai > 0) ? ($sem / $sasaranNilai * 100.0) : 0.0;
    }

    $skuProgress[] = [
        'sku' => $sku,
        'semasa' => $sem,
        'actual_pct' => $actualPct
    ];
}
?>
<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8">
  <title>Dashboard ULK</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">

  <style>
    body { background:#f4f6f8; padding-top:70px; }
    .offcanvas { width:290px; }
    .card-kpi .kpi-number{ font-size:26px; font-weight:800; }
    .small-muted{ font-size:12px; color:#6c757d; }
    .table thead th{ background:#e9a47f; border:1px solid #000 !important; text-align:center; }
    .table tbody td{ border:1px solid #000 !important; vertical-align:top; font-size:13px; }
  </style>
</head>
<body>

<?php
if ($role === 'editor') {
    require_once __DIR__ . '/sidebar_editor.php';
} elseif ($role === 'staff') {
    require_once __DIR__ . '/sidebar_staff.php';
} elseif ($role === 'admin') {
    require_once __DIR__ . '/../admin/sidebar.php';
}
?>

<div class="container mt-4">

  <div class="d-flex justify-content-between align-items-center mb-3 bpa-unit-dashboard-toolbar">
    <div>
      <h4 class="fw-bold mb-0">Dashboard ULK</h4>
      <div class="small-muted">Ringkasan program + progress SKU ULK (<?= htmlspecialchars($tahunLabel) ?>)</div>
    </div>

    <div class="bpa-unit-dashboard-tools">
      <form class="d-flex gap-2 bpa-unit-dashboard-year-form bpa-upp-year-action" method="get">
        <label class="visually-hidden" for="bpa-unit-dashboard-year">Tahun dashboard ULK</label>
        <span class="bpa-admin-action-icon" aria-hidden="true"><i class="bi bi-calendar3"></i></span>
        <select id="bpa-unit-dashboard-year" name="tahun"
                class="form-select bpa-admin-year-select" aria-label="Pilih tahun dashboard ULK"
                data-current-year="<?= htmlspecialchars($tahunLabel) ?>"
                data-available-years="<?= htmlspecialchars(json_encode($years), ENT_QUOTES, 'UTF-8') ?>">
          <option value="semua" <?= $showAllYears ? 'selected' : '' ?>>Semua</option>
          <?php foreach ($years as $year): ?>
            <option value="<?= (int)$year ?>" <?= !$showAllYears && (int)$year === (int)$tahun ? 'selected' : '' ?>>
              <?= (int)$year ?>
            </option>
          <?php endforeach; ?>
        </select>
        <input type="hidden" name="unit" value="ULK">
      </form>
      <nav class="bpa-admin-actions bpa-unit-dashboard-actions" aria-label="Pautan dashboard ULK">
        <a class="bpa-admin-action bpa-admin-action--program" href="/bpa/laporan/program_list?unit=ULK" data-app-navigation>
          <span class="bpa-admin-action-icon"><i class="bi bi-file-earmark-text" aria-hidden="true"></i></span>
          <span>Program</span>
        </a>
      </nav>
    </div>
  </div>

  <section class="bpa-unit-program-dashboard-content">
  <!-- KPI Cards -->
  <div class="row g-3 mb-3">
    <div class="col-md-3">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Jumlah Program (<?= htmlspecialchars($tahunLabel) ?>)</div>
          <div class="kpi-number"><?= (int)$sum['total'] ?></div>
          <div class="small-muted">Selesai: <span class="kpi-sub-number"><?= (int)$sum['selesai'] ?></span> | Aktif: <span class="kpi-sub-number"><?= (int)$sum['aktif'] ?></span></div>
        </div>
      </div>
    </div>

    <div class="col-md-3">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Jumlah Peserta</div>
          <div class="kpi-number"><?= number_format((int)$sum['total_peserta']) ?></div>
          <div class="small-muted">Berdasarkan Bilangan Peserta </div>
        </div>
      </div>
    </div>

    <div class="col-md-3">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Total Belanja Bajet (RM)</div>
          <div class="kpi-number"><?= number_format($totalBelanjaBajet, 2) ?></div>
          <div class="small-muted">Dana Wakalah: RM <span class="kpi-sub-number"><?= number_format($totalWakalahUnit, 2) ?></span></div>
        </div>
      </div>
    </div>

    <div class="col-md-3">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Total Peruntukan Bajet (RM)</div>
          <div class="kpi-number"><?= number_format($totalPeruntukanBajet, 2) ?></div>
          <div class="small-muted">% Guna Bajet: <span class="kpi-sub-number"><?= number_format($percentBajetUnit, 1) ?></span>%</div>
        </div>
      </div>
    </div>
  </div>

  <!-- KPI tambahan bajet -->
  <div class="row g-3 mb-3">
    <div class="col-md-6">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Total Baki Bajet (RM)</div>
          <div class="kpi-number"><?= number_format($totalBakiBajet, 2) ?></div>
          <div class="small-muted">Tidak ditolak Dana Wakalah</div>
        </div>
      </div>
    </div>

    <div class="col-md-6">
      <div class="card shadow-sm border-0 card-kpi">
        <div class="card-body">
          <div class="small-muted">Dana Wakalah Unit (RM)</div>
          <div class="kpi-number"><?= number_format($totalWakalahUnit, 2) ?></div>
          <div class="small-muted">Tidak ditolak dalam baki bajet</div>
        </div>
      </div>
    </div>
  </div>

  <!-- SKU Progress -->
  <div class="card shadow-sm border-0 mb-3">
    <div class="card-body">
      <div class="bpa-unit-card-header">
        <h5>Progress SKU ULK (<?= htmlspecialchars($tahunLabel) ?>)</h5>
        <span>Sasaran dan pencapaian SKU bagi <?= $showAllYears ? 'semua tahun' : 'tahun dipilih' ?>.</span>
      </div>

      <?php if (!$skuProgress): ?>
        <div class="text-muted">Tiada SKU ULK untuk tahun ini.</div>
      <?php else: ?>
        <div class="table-responsive">
          <table class="table table-bordered mb-0">
            <thead>
              <tr>
                <th style="width:60px;">BIL</th>
                <th>AKTIVITI</th>
                <th style="width:180px;">SASARAN</th>
                <th style="width:200px;">SEMASA</th>
                <th style="width:140px;">PENCAPAIAN</th>
              </tr>
            </thead>
            <tbody>
            <?php foreach ($skuProgress as $p):
                $s = $p['sku'];
                $sem = $p['semasa'];
                $pct = (float)$p['actual_pct'];

                $sasaranTxt = fmtNumberNice($s['sasaran_nilai']) . " " . htmlspecialchars($s['sasaran_unit'] ?? '');

                if ($s['jenis_sasaran'] === 'PERATUS_BAJET') {
                    $semasaTxt = "Belanja: RM " . number_format((float)$sem, 2);
                } else {
                    $unitSem = trim((string)($s['sasaran_unit'] ?? ''));
                    if ($unitSem === '') $unitSem = 'unit';
                    $semasaTxt = fmtNumberNice($sem) . " " . htmlspecialchars($unitSem);
                }
            ?>
              <tr>
                <td class="text-center fw-bold"><?= (int)$s['bil'] ?></td>
                <td>
                  <?= $showAllYears ? (int)$s['tahun'] . ' - ' : '' ?><?= nl2br(htmlspecialchars($s['nama_aktiviti'])) ?>
                </td>
                <td class="text-center">
                  <?= $sasaranTxt ?>
                  <?php if ($s['jenis_sasaran'] === 'PERATUS_BAJET' && !empty($s['sasaran_rm'])): ?>
                    <div class="small-muted">RM <?= number_format((float)$s['sasaran_rm'], 2) ?></div>
                  <?php endif; ?>
                </td>
                <td class="text-center"><?= $semasaTxt ?></td>
                <td class="text-center<?= round($pct, 1) >= 100 ? ' bpa-sku-achievement-over' : '' ?>"><?= number_format($pct, 1) ?>%</td>
              </tr>
            <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      <?php endif; ?>
    </div>
  </div>

  <!-- Latest + Upcoming -->
  <div class="row g-3">
    <div class="col-lg-6">
      <div class="card shadow-sm border-0">
        <div class="card-body">
          <div class="bpa-unit-card-header">
            <h5>10 Program Terkini (<?= htmlspecialchars($tahunLabel) ?>)</h5>
            <span>Program terkini untuk <?= $showAllYears ? 'semua tahun' : 'tahun dipilih' ?>, mengikut kemas kini terbaru.</span>
          </div>

          <?php if (!$latestPrograms): ?>
            <div class="text-muted">Tiada program untuk tahun ini.</div>
          <?php else: ?>
            <div class="table-responsive">
              <table class="table table-bordered mb-0">
                <thead>
                  <tr>
                    <th>Program</th>
                    <?php if ($showAllYears): ?><th style="width:90px;">Tahun</th><?php endif; ?>
                    <th style="width:120px;">Tarikh</th>
                    <th style="width:95px;">Status</th>
                    <th style="width:90px;">Peserta</th>
                  </tr>
                </thead>
                <tbody>
                <?php foreach ($latestPrograms as $pr): ?>
                  <tr>
                    <td>
                      <?= htmlspecialchars($pr['nama_program']) ?>
                      <div class="small-muted">ID: <?= (int)$pr['program_id'] ?></div>
                    </td>
                    <?php if ($showAllYears): ?><td class="text-center"><?= (int)$pr['tahun'] ?></td><?php endif; ?>
                    <td class="text-center">
                      <?= fmtDate($pr['tarikh_mula']) ?>
                      <?php if (!empty($pr['tarikh_tamat'])): ?>
                        <div class="small-muted">- <?= fmtDate($pr['tarikh_tamat']) ?></div>
                      <?php endif; ?>
                    </td>
                    <td class="text-center"><?= badgeStatus($pr['status']) ?></td>
                    <td class="text-center"><?= (int)$pr['bil_peserta'] ?></td>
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
      <div class="card shadow-sm border-0">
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
                  <tr>
                    <th>Program</th>
                    <th style="width:120px;">Tarikh</th>
                    <th style="width:95px;">Status</th>
                    <th style="width:90px;">Kuota</th>
                  </tr>
                </thead>
                <tbody>
                <?php foreach ($upcomingPrograms as $pr): ?>
                  <tr>
                    <td><?= htmlspecialchars($pr['nama_program']) ?></td>
                    <td class="text-center"><?= fmtDate($pr['tarikh_mula']) ?></td>
                    <td class="text-center"><?= badgeStatus($pr['status']) ?></td>
                    <td class="text-center"><?= (int)$pr['kuota'] ?></td>
                  </tr>
                <?php endforeach; ?>
                </tbody>
              </table>
            </div>
          <?php endif; ?>
        </div>
      </div>
    </div>

    </section>
  </div>

</div>

<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
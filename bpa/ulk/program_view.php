<?php
require_once __DIR__ . '/../init.php';
require_login();

$name = htmlspecialchars($_SESSION['user']['user_nama'] ?? 'User');
$role = $_SESSION['user']['role'] ?? '';
$unit_id_session = $_SESSION['user']['unit_id'] ?? null;

$stmtU = $pdo->prepare("SELECT unit_id FROM unit WHERE nama_unit='ULK' LIMIT 1");
$stmtU->execute();
$ulk = $stmtU->fetch(PDO::FETCH_ASSOC);
if (!$ulk) die("Unit ULK belum wujud dalam table unit.");
$ulk_id = (int)$ulk['unit_id'];

if ($role === 'editor' && (int)$unit_id_session !== $ulk_id) {
    header("Location: /bpa/dashboard.php?error=" . urlencode("Anda bukan editor ULK."));
    exit;
}

$id = $_GET['id'] ?? '';
if (!ctype_digit($id)) {
    header("Location: /bpa/ulk/program_list.php?msg=" . urlencode("ID tidak sah."));
    exit;
}
$program_id = (int)$id;

$stmt = $pdo->prepare("
    SELECT p.*,
           d.kuota,
           d.jumlah_sedia_ada,
           d.siri_batch,
           d.tarikh_masuk,
           d.tarikh_tamat_pengajian,
           d.tempoh_pengajian,
           d.tempat_pengajian,
           d.tarikh_mula_lanjutan,
           d.tarikh_tamat_lanjutan,
           d.jumlah_peserta_semasa,
           d.baki_jumlah_peserta,
           d.jumlah_peserta_bekerja,
           d.jumlah_peserta_tarik_diri,
           d.peruntukan_semasa_rm,
           d.baki_belanja_rm,
           s.bil AS sku_bil,
           s.nama_aktiviti AS sku_nama
    FROM program p
    LEFT JOIN program_ulk_detail d ON d.program_id = p.program_id
    LEFT JOIN sku_aktiviti s ON s.sku_aktiviti_id = p.sku_aktiviti_id
    WHERE p.program_id = ? AND p.unit_id = ?
    LIMIT 1
");
$stmt->execute([$program_id, $ulk_id]);
$program = $stmt->fetch(PDO::FETCH_ASSOC);

if (!$program) {
    header("Location: /bpa/ulk/program_list.php?msg=" . urlencode("Program tidak dijumpai."));
    exit;
}

function ulkProgramViewTokens(string $value): array
{
    $tokens = preg_split(
        '/[^\p{L}\p{N}]+/u',
        mb_strtolower(trim($value), 'UTF-8'),
        -1,
        PREG_SPLIT_NO_EMPTY
    );
    if ($tokens === false) {
        return [];
    }

    $ignoredTokens = ['program', 'kursus', 'kjp', 'juruteknik'];
    return array_values(array_unique(array_filter(
        $tokens,
        static fn(string $token): bool =>
            !in_array($token, $ignoredTokens, true) && !ctype_digit($token)
    )));
}

function ulkProgramViewNamesMatch(string $participantProgram, string $programName): bool
{
    $programTokens = ulkProgramViewTokens($programName);
    $participantTokens = ulkProgramViewTokens($participantProgram);
    if ($programTokens === [] || $participantTokens === []) {
        return false;
    }

    return count(array_intersect($programTokens, $participantTokens))
        >= min(2, count($programTokens));
}

function ulkProgramViewBatchNumbers(string $value): array
{
    preg_match_all('/\d+/', $value, $matches);
    return array_values(array_unique(array_map(
        static fn(string $number): string => ltrim($number, '0') ?: '0',
        $matches[0]
    )));
}

function ulkProgramViewBatchMatches(string $programBatch, string $participantBatch): bool
{
    $programBatch = trim($programBatch);
    if ($programBatch === '' || in_array(strtoupper($programBatch), ['-', 'N/A', 'TIADA'], true)) {
        return true;
    }

    $programNumbers = ulkProgramViewBatchNumbers($programBatch);
    $participantNumbers = ulkProgramViewBatchNumbers($participantBatch);
    if ($programNumbers !== []) {
        return array_intersect($programNumbers, $participantNumbers) !== [];
    }

    $normalize = static function (string $value): string {
        return preg_replace('/[^\p{L}\p{N}]+/u', '', mb_strtolower(trim($value), 'UTF-8')) ?? '';
    };
    return $normalize($programBatch) !== ''
        && $normalize($programBatch) === $normalize($participantBatch);
}

function ulkProgramViewBatchKey(string $batch): string
{
    $numbers = ulkProgramViewBatchNumbers($batch);
    if ($numbers !== []) {
        return 'number:' . implode(',', $numbers);
    }

    return 'label:' . (preg_replace(
        '/[^\p{L}\p{N}]+/u',
        '',
        mb_strtolower(trim($batch), 'UTF-8')
    ) ?? '');
}

$participantViewer = isset($appShellUser) && is_array($appShellUser)
    ? $appShellUser
    : [];
$participantUnitScope = $participantViewer
    ? dashboardRecordUnitScope($participantViewer, 'participants')
    : [];
$canViewUlkParticipants = $participantUnitScope === null
    || in_array('ULK', $participantUnitScope, true);
$ulkParticipantGroups = [];

if ($canViewUlkParticipants) {
    ensureActiveRecordSchema($appShellPdo);
    $participantStatement = $appShellPdo->prepare("
        SELECT
            r.id,
            r.nama,
            r.kad_pengenalan,
            r.telefon,
            r.program AS participant_program,
            d.program AS ulk_program,
            d.batch
        FROM participant_records r
        JOIN datasets ds ON ds.id = r.dataset_id
        LEFT JOIN participant_ulk_detail d ON d.participant_record_id = r.id
        WHERE r.deleted_at IS NULL
          AND UPPER(TRIM(COALESCE(NULLIF(ds.unit_incharge, ''), r.unit))) = 'ULK'
        ORDER BY ds.updated_at DESC,
                 (r.source_row_index IS NULL) ASC,
                 r.source_row_index ASC,
                 r.id ASC
    ");
    $participantStatement->execute();
    $seenParticipants = [];
    foreach ($participantStatement->fetchAll(PDO::FETCH_ASSOC) as $participant) {
        $participantName = trim((string)($participant['nama'] ?? ''));
        if ($participantName === '') {
            continue;
        }

        $programValues = [
            (string)($participant['participant_program'] ?? ''),
            (string)($participant['ulk_program'] ?? ''),
        ];
        $hasMatchingProgram = false;
        foreach ($programValues as $programValue) {
            foreach (explode(',', $programValue) as $participantProgram) {
                if (ulkProgramViewNamesMatch($participantProgram, (string)$program['nama_program'])) {
                    $hasMatchingProgram = true;
                    break 2;
                }
            }
        }
        if (!$hasMatchingProgram) {
            continue;
        }

        $participantBatch = trim((string)($participant['batch'] ?? ''));
        if (!ulkProgramViewBatchMatches(
            (string)($program['siri_batch'] ?? ''),
            $participantBatch
        )) {
            continue;
        }

        $identity = strtoupper(preg_replace(
            '/\s+/u',
            '',
            trim((string)($participant['kad_pengenalan'] ?? ''))
        ) ?? '');
        $identity = $identity !== '' ? $identity : 'RECORD:' . (int)$participant['id'];
        if (isset($seenParticipants[$identity])) {
            continue;
        }
        $seenParticipants[$identity] = true;

        $groupLabel = $participantBatch !== '' && $participantBatch !== '-'
            ? $participantBatch
            : 'Siri/Batch tidak dinyatakan';
        $groupKey = ulkProgramViewBatchKey($groupLabel);
        if (!isset($ulkParticipantGroups[$groupKey])) {
            $ulkParticipantGroups[$groupKey] = [
                'label' => $groupLabel,
                'participants' => [],
            ];
        }
        $ulkParticipantGroups[$groupKey]['participants'][] = [
            'nama' => $participantName,
            'kad_pengenalan' => trim((string)($participant['kad_pengenalan'] ?? '')),
            'telefon' => trim((string)($participant['telefon'] ?? '')),
        ];
    }

    uasort(
        $ulkParticipantGroups,
        static fn(array $left, array $right): int =>
            strnatcasecmp($left['label'], $right['label'])
    );
    foreach ($ulkParticipantGroups as &$group) {
        usort(
            $group['participants'],
            static fn(array $left, array $right): int =>
                strnatcasecmp($left['nama'], $right['nama'])
        );
    }
    unset($group);
}

function formatTarikhTempoh($mula, $tamat, $tempoh) {
    $mulaF = $mula ? date('d/m/Y', strtotime($mula)) : '';
    $tamatF = $tamat ? date('d/m/Y', strtotime($tamat)) : '';

    if ($mulaF && $tamatF) return $mulaF . " - " . $tamatF;
    if ($mulaF && !$tamatF && $tempoh) return $mulaF . " (Tempoh: " . $tempoh . ")";
    if ($mulaF && !$tamatF) return $mulaF;
    if (!$mulaF && $tempoh) return "Tempoh: " . $tempoh;
    return "-";
}

$tarikhTempoh = formatTarikhTempoh(
    $program['tarikh_mula'] ?? null,
    $program['tarikh_tamat'] ?? null,
    $program['tempoh_kontrak'] ?? null
);

$tarikhLanjutan = formatTarikhTempoh(
    $program['tarikh_mula_lanjutan'] ?? null,
    $program['tarikh_tamat_lanjutan'] ?? null,
    ''
);
?>
<!DOCTYPE html>
<html lang="ms">
<head>
  <meta charset="UTF-8">
  <title>View Program ULK</title>
  <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
  <style>
    body { background:#f4f6f8; padding-top:70px; }
    .offcanvas { width:290px; }
    .kv { font-size:14px; }
    .kv .k { color:#6c757d; font-size:12px; text-transform:uppercase; letter-spacing:.4px; }
    .kv .v { font-weight:600; }
    .money { font-variant-numeric: tabular-nums; }
    .ulk-program-participant-groups { display:grid; gap:12px; max-height:min(52vh, 430px); margin-top:10px; overflow-y:auto; padding-right:4px; }
    .ulk-program-participant-group { overflow:hidden; border:1px solid #e2e8f0; border-radius:10px; background:#fff; }
    .ulk-program-participant-group-heading { display:flex; justify-content:space-between; gap:12px; margin:0; padding:10px 12px; border-bottom:1px solid #e2e8f0; background:#f8fafc; color:#1f2937; font-size:12px; font-weight:700; }
    .ulk-program-participant-group-count { color:#64748b; font-size:11px; font-weight:600; white-space:nowrap; }
    .ulk-program-participant-table { width:100%; margin:0; font-size:12px; }
    .ulk-program-participant-table th { white-space:nowrap; }
    .ulk-program-participant-empty { margin:10px 0 0; color:#64748b; font-size:12px; }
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

  <div class="d-flex justify-content-between align-items-center mb-3">
    <div>
      <h4 class="fw-bold mb-0">Maklumat Program ULK</h4>
      <small class="text-muted">Paparan detail penuh program</small>
    </div>
    <div>
      <a href="/bpa/ulk/program_list.php" class="btn btn-outline-secondary">⬅ Kembali Senarai</a>
      <?php if (isset($bpaCanEdit) ? $bpaCanEdit : $role !== 'staff'): ?>
        <a href="/bpa/ulk/program_edit.php?id=<?= $program_id ?>" class="btn btn-primary">✏️ Edit</a>
      <?php endif; ?>
    </div>
  </div>

  <div class="card shadow-sm border-0 mb-3">
    <div class="card-body">

      <h5 class="fw-bold mb-2"><?= htmlspecialchars($program['nama_program']) ?></h5>
      <div class="mb-3">
        <span class="badge bg-dark"><?= htmlspecialchars($program['status']) ?></span>
        <span class="badge bg-secondary">Tahun <?= (int)$program['tahun'] ?></span>
      </div>

      <div class="row g-3">
        <div class="col-md-3 kv">
          <div class="k">NK / JKB</div>
          <div class="v"><?= htmlspecialchars($program['nk_jkb'] ?? '-') ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Tarikh Kontrak Asal</div>
          <div class="v"><?= htmlspecialchars($tarikhTempoh) ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Tarikh Lanjutan</div>
          <div class="v"><?= htmlspecialchars($tarikhLanjutan) ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Tempoh Pengajian</div>
          <div class="v"><?= htmlspecialchars($program['tempoh_pengajian'] ?? '-') ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Tempat Pengajian</div>
          <div class="v"><?= htmlspecialchars($program['tempat_pengajian'] ?? '-') ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Kerjasama/Konsultan</div>
          <div class="v"><?= htmlspecialchars($program['kerjasama_konsultan'] ?? '-') ?></div>
        </div>

        <div class="col-md-12 kv">
          <div class="k">Link SKU</div>
          <div class="v">
            <?php if (!empty($program['sku_aktiviti_id'])): ?>
              [<?= (int)$program['sku_bil'] ?>] <?= htmlspecialchars($program['sku_nama'] ?? '') ?>
            <?php else: ?>
              <span class="text-muted">Luar SKU</span>
            <?php endif; ?>
          </div>
        </div>
      </div>

      <hr>

      <h6 class="fw-bold mb-2">Maklumat Kemasukan</h6>
      <div class="row g-3">
        <div class="col-md-3 kv">
          <div class="k">Siri / Batch</div>
          <div class="v"><?= htmlspecialchars($program['siri_batch'] ?? '-') ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Tarikh Masuk</div>
          <div class="v">
           <?= !empty($program['tarikh_masuk']) ? date('d/m/Y', strtotime($program['tarikh_masuk'])) : '-' ?>
          </div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Tarikh Tamat </div>
          <div class="v">
           <?= !empty($program['tarikh_tamat_pengajian']) ? date('d/m/Y', strtotime($program['tarikh_tamat_pengajian'])) : '-' ?>
           </div>
        </div>

        <div class="col-md-2 kv">
          <div class="k">Kuota</div>
          <div class="v"><?= $program['kuota'] !== null ? (int)$program['kuota'] : '-' ?></div>
        </div>

        <div class="col-md-2 kv">
          <div class="k">Jumlah Sedia Ada</div>
          <div class="v"><?= (int)($program['jumlah_sedia_ada'] ?? 0) ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Jumlah Lapor Diri Tahun Semasa</div>
          <div class="v"><?= (int)($program['jumlah_peserta_semasa'] ?? 0) ?></div>
        </div>

        <div class="col-md-2 kv">
          <div class="k">Baki Peserta Diperlukan</div>
          <div class="v"><?= (int)($program['baki_jumlah_peserta'] ?? 0) ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Jumlah Peserta Bekerja</div>
          <div class="v"><?= (int)($program['jumlah_peserta_bekerja'] ?? 0) ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Jumlah Peserta Tarik Diri</div>
          <div class="v"><?= (int)($program['jumlah_peserta_tarik_diri'] ?? 0) ?></div>
        </div>
      </div>

      <hr>

      <h6 class="fw-bold mb-2">💰 Peruntukan & Perbelanjaan</h6>
      <div class="row g-3">
        <div class="col-md-3 kv">
          <div class="k">Peruntukan Kontrak (RM)</div>
          <div class="v money"><?= number_format((float)($program['peruntukan_rm'] ?? 0), 2) ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Peruntukan Semasa (RM)</div>
          <div class="v money"><?= number_format((float)($program['peruntukan_semasa_rm'] ?? 0), 2) ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Perbelanjaan (RM)</div>
          <div class="v money"><?= number_format((float)($program['perbelanjaan_rm'] ?? 0), 2) ?></div>
        </div>

        <div class="col-md-3 kv">
          <div class="k">Baki Belanja (RM)</div>
          <div class="v money"><?= number_format((float)($program['baki_belanja_rm'] ?? 0), 2) ?></div>
        </div>
      </div>

      <hr>

      <div class="kv">
        <div class="k">Catatan</div>
        <div class="v"><?= nl2br(htmlspecialchars($program['catatan'] ?? '-')) ?></div>
      </div>

      <hr>

      <h6 class="fw-bold mb-2" data-program-participants-heading>Senarai Peserta</h6>
      <div class="ulk-program-participant-groups" data-program-participants>
        <?php if (!$canViewUlkParticipants): ?>
          <p class="ulk-program-participant-empty">Akses senarai peserta tidak tersedia untuk akaun ini.</p>
        <?php elseif (!$ulkParticipantGroups): ?>
          <p class="ulk-program-participant-empty">Tiada peserta sepadan dengan program dan Siri/Batch ini.</p>
        <?php else: ?>
          <?php foreach ($ulkParticipantGroups as $group): ?>
            <section class="ulk-program-participant-group">
              <h6 class="ulk-program-participant-group-heading">
                <span><?= htmlspecialchars($group['label']) ?></span>
                <span class="ulk-program-participant-group-count">
                  <?= count($group['participants']) ?> peserta
                </span>
              </h6>
              <div class="table-responsive">
                <table class="table table-sm align-middle mb-0 ulk-program-participant-table">
                  <thead>
                    <tr>
                      <th scope="col">Nama</th>
                      <th scope="col">Kad Pengenalan</th>
                      <th scope="col">Telefon</th>
                    </tr>
                  </thead>
                  <tbody>
                    <?php foreach ($group['participants'] as $participant): ?>
                      <tr>
                        <td><?= htmlspecialchars($participant['nama'] ?: '-') ?></td>
                        <td><?= htmlspecialchars($participant['kad_pengenalan'] ?: '-') ?></td>
                        <td><?= htmlspecialchars($participant['telefon'] ?: '-') ?></td>
                      </tr>
                    <?php endforeach; ?>
                  </tbody>
                </table>
              </div>
            </section>
          <?php endforeach; ?>
        <?php endif; ?>
      </div>

    </div>
  </div>

</div>

<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/js/bootstrap.bundle.min.js"></script>
</body>
</html>
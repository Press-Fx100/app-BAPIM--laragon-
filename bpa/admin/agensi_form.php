<?php
require_once __DIR__ . '/../init.php';
require_login();

$user = $_SESSION['user'] ?? [];
$canManageAgensi = isset($bpaCanEdit)
    ? (bool)$bpaCanEdit
    : (strtolower((string)($user['role'] ?? '')) === 'admin');
if (!$canManageAgensi) {
    http_response_code(403);
    exit('Anda tidak mempunyai kebenaran untuk mengurus Agensi.');
}

$isEdit = ($agensiMode ?? '') === 'edit';
$recordId = null;
$record = null;
if ($isEdit) {
    $recordId = filter_var($_GET['id'] ?? null, FILTER_VALIDATE_INT);
    if ($recordId === false || $recordId === null || $recordId < 1) {
        http_response_code(400);
        exit('ID Agensi tidak sah.');
    }

    $statement = $pdo->prepare('SELECT * FROM agensi WHERE agensi_id = ? LIMIT 1');
    $statement->execute([$recordId]);
    $record = $statement->fetch(PDO::FETCH_ASSOC);
    if (!$record) {
        http_response_code(404);
        exit('Rekod Agensi tidak ditemui.');
    }
}

$units = $pdo->query('SELECT unit_id, nama_unit FROM unit ORDER BY nama_unit')
    ->fetchAll(PDO::FETCH_ASSOC);
$unitIds = array_map(static fn($unit): string => (string)$unit['unit_id'], $units);
$companies = $pdo->query(
    "SELECT DISTINCT nama_syarikat
     FROM agensi
     WHERE nama_syarikat IS NOT NULL AND nama_syarikat <> ''
     ORDER BY nama_syarikat"
)->fetchAll(PDO::FETCH_COLUMN);
$textFields = [
    'nama_program' => ['label' => 'Program', 'type' => 'text', 'required' => true, 'width' => 'col-md-9'],
    'no_tender_sebut_harga' => ['label' => 'No. Tender / Sebut Harga', 'type' => 'text', 'width' => 'col-md-3'],
    'nama_syarikat' => ['label' => 'Nama Syarikat', 'type' => 'text', 'required' => true, 'width' => 'col-md-9'],
    'tahap' => ['label' => 'Tahap', 'type' => 'text', 'width' => 'col-md-3'],
    'ruj_jkb' => ['label' => 'Ruj. JKB', 'type' => 'text', 'width' => 'col-md-4'],
    'ruj_sst' => ['label' => 'Ruj SST', 'type' => 'text', 'width' => 'col-md-4'],
    'tempoh_kontrak' => ['label' => 'Tempoh Kontrak', 'type' => 'text', 'width' => 'col-md-4'],
    'tempoh_pengajian' => ['label' => 'Tempoh Pengajian', 'type' => 'text', 'width' => 'col-md-4'],
    'status_perlanjutan_kontrak' => ['label' => 'Status Perlanjutan Kontrak', 'type' => 'text', 'width' => 'col-12'],
    'tempoh_perlanjutan' => ['label' => 'Tempoh Perlanjutan', 'type' => 'text', 'width' => 'col-md-4'],
    'ruj_sst_perlanjutan' => ['label' => 'Ruj SST Perlanjutan', 'type' => 'text', 'width' => 'col-md-4'],
    'pautan_surat' => ['label' => 'Pautan Surat', 'type' => 'url', 'width' => 'col-md-6'],
    'catatan' => ['label' => 'Catatan', 'type' => 'textarea', 'width' => 'col-12'],
];
$numericFields = [
    'kos_diluluskan_sst' => ['label' => 'Kos Diluluskan SST (RM)', 'kind' => 'amount', 'step' => '0.01', 'width' => 'col-md-4'],
    'kuota_peserta' => ['label' => 'Kuota Peserta', 'kind' => 'integer', 'step' => '1', 'width' => 'col-md-4'],
    'kos_individu' => ['label' => 'Kos Individu (RM)', 'kind' => 'amount', 'step' => '0.01', 'width' => 'col-md-4'],
    'elaun_rm' => ['label' => 'Elaun (RM)', 'kind' => 'amount', 'step' => '0.01', 'width' => 'col-md-4'],
    'kos_diluluskan_jkb' => ['label' => 'Kos Diluluskan JKB', 'kind' => 'decimal', 'step' => '0.01', 'width' => 'col-md-4'],
    'tahun_lulus_jkb' => ['label' => 'Tahun Lulus JKB', 'kind' => 'year', 'step' => '1', 'width' => 'col-md-4'],
];
$dateFields = [
    'tarikh_mula_kontrak' => 'Tarikh Mula Kontrak',
    'tarikh_tamat_kontrak' => 'Tarikh Tamat Kontrak',
    'tarikh_mula_perlanjutan' => 'Tarikh Mula Perlanjutan',
    'tarikh_tamat_perlanjutan' => 'Tarikh Tamat Perlanjutan',
];
$checkboxFields = [
    'buku_kontrak' => 'BUKU KONTRAK',
    'buku_kontrak_sst' => 'SST',
    'nda' => 'NDA',
    'moa_mou' => 'MOA/MOU',
    'unjuran' => 'UNJURAN',
];
$sections = [
    'Maklumat Agensi' => [
        'nama_program', 'no_tender_sebut_harga', 'nama_syarikat', 'tahap',
    ],
    'Maklumat Kontrak' => [
        'ruj_jkb', 'ruj_sst', 'kos_diluluskan_sst', 'kuota_peserta',
        'tarikh_mula_kontrak', 'tempoh_kontrak', 'tarikh_tamat_kontrak',
        'tempoh_pengajian', 'kos_individu', 'elaun_rm',
    ],
    'Perlanjutan Kontrak' => [
        'status_perlanjutan_kontrak', 'tarikh_mula_perlanjutan',
        'tempoh_perlanjutan', 'tarikh_tamat_perlanjutan', 'ruj_sst_perlanjutan',
        'catatan', 'pautan_surat', 'kos_diluluskan_jkb', 'tahun_lulus_jkb',
    ],
    'Maklumat Tambahan' => [
        'buku_kontrak', 'buku_kontrak_sst', 'nda', 'moa_mou', 'unjuran',
    ],
];
$values = array_fill_keys(
    array_merge(
        ['nama_program', 'no_tender_sebut_harga', 'nama_syarikat', 'tahap',
         'ruj_jkb', 'ruj_sst', 'tempoh_kontrak', 'tempoh_pengajian',
         'status_perlanjutan_kontrak', 'tempoh_perlanjutan', 'ruj_sst_perlanjutan',
         'pautan_surat', 'catatan'],
        array_keys($numericFields),
        array_keys($dateFields),
        array_keys($checkboxFields)
    ),
    ''
);
$initialYear = $_GET['tahun'] ?? date('Y');
$initialUnit = $_GET['unit_id'] ?? '';
$values['tahun'] = is_scalar($initialYear) ? (string)$initialYear : (string)date('Y');
$values['unit_id'] = is_scalar($initialUnit) ? (string)$initialUnit : '';
if ($record) {
    $values = array_merge($values, $record);
}

$errorMessage = '';
$errorStatus = 400;
$isAjaxRequest = ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'XMLHttpRequest';
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $submitted = array_filter($_POST, static fn($value): bool => is_scalar($value));
    $values = array_merge($values, $submitted);
    $yearRaw = trim((string)($submitted['tahun'] ?? ''));
    $unitRaw = trim((string)($submitted['unit_id'] ?? ''));
    $year = ctype_digit($yearRaw) ? (int)$yearRaw : 0;
    if ($year < 2000 || $year > 2100) {
        $errorMessage = 'Tahun rekod mesti antara 2000 hingga 2100.';
    } elseif ($unitRaw !== '' && !in_array($unitRaw, $unitIds, true)) {
        $errorMessage = 'Sila pilih unit yang sah.';
    }

    $data = [
        'tahun' => $year,
        'unit_id' => $unitRaw === '' ? null : (int)$unitRaw,
    ];
    foreach ($textFields as $field => $definition) {
        $value = trim((string)($submitted[$field] ?? ''));
        $values[$field] = $value;
        if ($errorMessage === '' && !empty($definition['required']) && $value === '') {
            $errorMessage = $definition['label'] . ' wajib diisi.';
        }
        if ($errorMessage === '' && $field === 'pautan_surat' && $value !== ''
            && filter_var($value, FILTER_VALIDATE_URL) === false) {
            $errorMessage = 'Pautan Surat mesti menggunakan URL yang sah.';
        }
        $data[$field] = $value === '' ? null : $value;
    }

    foreach ($numericFields as $field => $definition) {
        $rawValue = trim((string)($submitted[$field] ?? ''));
        $values[$field] = $rawValue;
        if ($rawValue === '') {
            $data[$field] = null;
            continue;
        }
        if ($definition['kind'] === 'integer' || $definition['kind'] === 'year') {
            $number = ctype_digit($rawValue) ? (int)$rawValue : null;
            $minimum = $definition['kind'] === 'year' ? 1900 : 0;
            $maximum = $definition['kind'] === 'year' ? 2100 : 2147483647;
            if ($number === null || $number < $minimum || $number > $maximum) {
                if ($errorMessage === '') {
                    $errorMessage = $definition['label'] . ' mesti nombor yang sah.';
                }
                $data[$field] = null;
                continue;
            }
            $data[$field] = $number;
            continue;
        }

        $normalized = str_replace(',', '', $rawValue);
        if ($definition['kind'] === 'amount' && strcasecmp($rawValue, 'Tiada') === 0) {
            $data[$field] = 'Tiada';
            continue;
        }
        if (!is_numeric($normalized) || (float)$normalized < 0) {
            if ($errorMessage === '') {
                $errorMessage = $definition['label'] . ' mesti nombor dan tidak boleh negatif.';
            }
            $data[$field] = null;
            continue;
        }
        $data[$field] = $normalized;
    }

    foreach ($dateFields as $field => $label) {
        $value = trim((string)($submitted[$field] ?? ''));
        $values[$field] = $value;
        if ($value !== '') {
            $date = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
            $dateErrors = DateTimeImmutable::getLastErrors();
            if (!$date || ($dateErrors !== false && ($dateErrors['warning_count'] > 0 || $dateErrors['error_count'] > 0))
                || $date->format('Y-m-d') !== $value) {
                if ($errorMessage === '') {
                    $errorMessage = $label . ' tidak sah.';
                }
                $data[$field] = null;
                continue;
            }
        }
        $data[$field] = $value === '' ? null : $value;
    }

    foreach ($checkboxFields as $field => $_label) {
        $checked = ($submitted[$field] ?? '') === '1';
        $values[$field] = $checked ? '1' : '0';
        $data[$field] = $checked ? 1 : 0;
    }

    if ($errorMessage === ''
        && !empty($data['tarikh_mula_kontrak'])
        && !empty($data['tarikh_tamat_kontrak'])
        && $data['tarikh_tamat_kontrak'] < $data['tarikh_mula_kontrak']) {
        $errorMessage = 'Tarikh Tamat Kontrak tidak boleh lebih awal daripada Tarikh Mula Kontrak.';
    }
    if ($errorMessage === ''
        && !empty($data['tarikh_mula_perlanjutan'])
        && !empty($data['tarikh_tamat_perlanjutan'])
        && $data['tarikh_tamat_perlanjutan'] < $data['tarikh_mula_perlanjutan']) {
        $errorMessage = 'Tarikh Tamat Perlanjutan tidak boleh lebih awal daripada Tarikh Mula Perlanjutan.';
    }

    if ($errorMessage === '') {
        $columns = array_merge(
            ['unit_id', 'tahun'],
            array_keys($textFields),
            array_keys($numericFields),
            array_keys($dateFields),
            array_keys($checkboxFields)
        );
        $params = [];
        foreach ($columns as $column) {
            $params[':' . $column] = $data[$column] ?? null;
        }

        try {
            if ($isEdit) {
                $setters = array_map(
                    static fn($column): string => $column . ' = :' . $column,
                    $columns
                );
                $statement = $pdo->prepare(
                    'UPDATE agensi SET ' . implode(', ', $setters) . ' WHERE agensi_id = :agensi_id'
                );
                $params[':agensi_id'] = $recordId;
                $statement->execute($params);
                $successMessage = 'Agensi berjaya dikemaskini.';
                record_bapim_action(
                    $pdo,
                    'agensi_update',
                    'Agensi',
                    $data['nama_syarikat'] . ' - ' . $data['nama_program'],
                    (string)($record['nama_syarikat'] ?? ''),
                    ['unit_id' => $data['unit_id'], 'year' => $data['tahun']]
                );
            } else {
                $nextCompanyCode = 1;
                foreach ($pdo->query('SELECT code_syarikat FROM agensi')->fetchAll(PDO::FETCH_COLUMN) as $existingCode) {
                    $existingCode = (string)$existingCode;
                    if (ctype_digit($existingCode)) {
                        $nextCompanyCode = max($nextCompanyCode, (int)$existingCode + 1);
                    }
                }
                $insertColumns = array_merge(['code_syarikat'], $columns);
                $insertPlaceholders = array_merge(
                    [':code_syarikat'],
                    array_map(static fn($column): string => ':' . $column, $columns)
                );
                $statement = $pdo->prepare(
                    'INSERT INTO agensi (' . implode(', ', $insertColumns) . ')
                     VALUES (' . implode(', ', $insertPlaceholders) . ')'
                );
                $statement->execute(array_merge([':code_syarikat' => (string)$nextCompanyCode], $params));
                $successMessage = 'Agensi berjaya ditambah.';
                record_bapim_action(
                    $pdo,
                    'agensi_add',
                    'Agensi',
                    $data['nama_syarikat'] . ' - ' . $data['nama_program'],
                    null,
                    ['unit_id' => $data['unit_id'], 'year' => $data['tahun']]
                );
            }

            if ($isAjaxRequest) {
                header('Content-Type: application/json; charset=utf-8');
                echo json_encode([
                    'success' => true,
                    'message' => $successMessage,
                    'record' => ['tahun' => $data['tahun'], 'unit_id' => $data['unit_id']],
                ]);
                exit;
            }

            header('Location: /bpa/admin/agensi_list.php?' . http_build_query([
                'msg' => $successMessage,
            ]));
            exit;
        } catch (Throwable $error) {
            error_log('BPA Agensi save failed: ' . $error->getMessage());
            $errorMessage = 'Rekod Agensi tidak dapat disimpan. Sila cuba lagi.';
            $errorStatus = 500;
        }
    }

    if ($isAjaxRequest) {
        http_response_code($errorStatus);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => false, 'message' => $errorMessage]);
        exit;
    }
}

$escape = static fn($value): string => htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
?>
<div class="container mt-2 bpa-agensi-form-page"
     data-bpa-modal-subtitle="<?= $escape($isEdit ? 'Kemaskini maklumat syarikat dan kontrak.' : 'Daftar maklumat syarikat dan kontrak.') ?>">
  <?php if ($errorMessage !== ''): ?>
    <div class="alert alert-danger" role="alert"><?= $escape($errorMessage) ?></div>
  <?php endif; ?>

  <form id="bpa-agensi-form" method="post" class="row g-3">
    <div class="col-md-4">
      <label class="form-label" for="agensiYear">Tahun Rekod</label>
      <input type="number" class="form-control" id="agensiYear" name="tahun"
             min="2000" max="2100" required value="<?= $escape($values['tahun']) ?>">
    </div>
    <div class="col-md-8">
      <label class="form-label" for="agensiUnit">Unit (pilihan)</label>
      <select class="form-select" id="agensiUnit" name="unit_id">
        <option value="">Tiada unit ditetapkan</option>
        <?php foreach ($units as $unit): ?>
          <option value="<?= (int)$unit['unit_id'] ?>"
            <?= (string)$values['unit_id'] === (string)$unit['unit_id'] ? 'selected' : '' ?>>
            <?= $escape($unit['nama_unit']) ?>
          </option>
        <?php endforeach; ?>
      </select>
    </div>

    <?php foreach ($sections as $sectionTitle => $fieldNames): ?>
      <div class="col-12">
        <h3 class="bpa-agensi-form-section-title"><?= $escape($sectionTitle) ?></h3>
      </div>
      <?php foreach ($fieldNames as $field): ?>
        <?php if (isset($textFields[$field])): ?>
          <?php $definition = $textFields[$field]; ?>
          <div class="<?= $escape($definition['width']) ?>">
            <label class="form-label" for="agensi_<?= $escape($field) ?>">
              <?= $escape($definition['label']) ?><?= !empty($definition['required']) ? ' *' : '' ?>
            </label>
            <?php if ($definition['type'] === 'textarea'): ?>
              <textarea class="form-control" id="agensi_<?= $escape($field) ?>"
                        name="<?= $escape($field) ?>" rows="3"><?= $escape($values[$field]) ?></textarea>
            <?php elseif ($field === 'nama_syarikat'): ?>
              <div class="bpa-agensi-company-combobox" data-agensi-company-combobox>
                <input type="text" class="form-control" id="agensi_<?= $escape($field) ?>"
                       name="<?= $escape($field) ?>" value="<?= $escape($values[$field]) ?>"
                       role="combobox" aria-autocomplete="list" aria-expanded="false"
                       aria-controls="agensiCompanyOptions" autocomplete="off"
                       data-agensi-company-input required>
                <button type="button" class="bpa-agensi-company-toggle"
                        aria-label="Tunjuk syarikat sedia ada"
                        aria-controls="agensiCompanyOptions" aria-expanded="false"
                        <?= $companies === [] ? 'disabled' : '' ?>>
                  <span class="visually-hidden">Tunjuk syarikat sedia ada</span>
                </button>
                <div id="agensiCompanyOptions" class="custom-select-menu" role="listbox">
                  <?php foreach ($companies as $companyIndex => $company): ?>
                    <button type="button" class="custom-select-option"
                            id="agensiCompanyOption<?= (int)$companyIndex ?>"
                            role="option" aria-selected="false"
                            data-agensi-company-option
                            data-value="<?= $escape($company) ?>">
                      <?= $escape($company) ?>
                    </button>
                  <?php endforeach; ?>
                </div>
              </div>
            <?php else: ?>
              <input type="<?= $escape($definition['type']) ?>" class="form-control"
                     id="agensi_<?= $escape($field) ?>" name="<?= $escape($field) ?>"
                     value="<?= $escape($values[$field]) ?>"
                     <?= !empty($definition['required']) ? 'required' : '' ?>>
            <?php endif; ?>
          </div>
        <?php elseif (isset($numericFields[$field])): ?>
          <?php $definition = $numericFields[$field]; ?>
          <div class="<?= $escape($definition['width']) ?>">
            <label class="form-label" for="agensi_<?= $escape($field) ?>"><?= $escape($definition['label']) ?></label>
            <input type="<?= $definition['kind'] === 'amount' ? 'text' : 'number' ?>"
                   class="form-control" id="agensi_<?= $escape($field) ?>"
                   name="<?= $escape($field) ?>"
                   <?= $definition['kind'] === 'amount'
                     ? 'inputmode="decimal"'
                     : 'min="' . ($definition['kind'] === 'year' ? '1900' : '0')
                       . '" max="' . ($definition['kind'] === 'year' ? '2100' : '2147483647')
                       . '" step="' . $escape($definition['step']) . '"' ?>
                   value="<?= $escape($values[$field]) ?>">
          </div>
        <?php elseif (isset($dateFields[$field])): ?>
          <div class="col-md-4">
            <label class="form-label" for="agensi_<?= $escape($field) ?>"><?= $escape($dateFields[$field]) ?></label>
            <input type="date" class="form-control" id="agensi_<?= $escape($field) ?>"
                   name="<?= $escape($field) ?>" value="<?= $escape($values[$field]) ?>">
          </div>
        <?php else: ?>
          <div class="col">
            <div class="form-check">
              <input type="checkbox" class="form-check-input" id="agensi_<?= $escape($field) ?>"
                     name="<?= $escape($field) ?>" value="1" <?= !empty($values[$field]) ? 'checked' : '' ?>>
              <label class="form-check-label" for="agensi_<?= $escape($field) ?>">
                <?= $escape($checkboxFields[$field]) ?>
              </label>
            </div>
          </div>
        <?php endif; ?>
      <?php endforeach; ?>
    <?php endforeach; ?>
  </form>

  <div class="bpa-budget-modal-footer">
    <button type="submit" form="bpa-agensi-form"
            class="budget-list-action budget-list-action--primary bpa-budget-save-button">
      <span class="budget-list-action-icon">
        <i class="bi <?= $isEdit ? 'bi-check-lg' : 'bi-plus-lg' ?>" aria-hidden="true"></i>
      </span>
      <span><?= $isEdit ? 'Simpan' : 'Tambah' ?></span>
    </button>
  </div>
</div>

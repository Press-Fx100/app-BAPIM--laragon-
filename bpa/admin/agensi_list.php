<?php
require_once __DIR__ . '/../init.php';
require_login();

$user = $_SESSION['user'] ?? [];
$canManageAgensi = isset($bpaCanEdit)
    ? (bool)$bpaCanEdit
    : (strtolower((string)($user['role'] ?? '')) === 'admin');
$qValue = $_GET['q'] ?? '';
$companyValue = $_GET['nama_syarikat'] ?? '';
$stageValue = $_GET['tahap'] ?? '';
$q = is_scalar($qValue) ? trim((string)$qValue) : '';
$companyFilter = is_scalar($companyValue) ? trim((string)$companyValue) : '';
$stageFilter = is_scalar($stageValue) ? trim((string)$stageValue) : '';

if ($_SERVER['REQUEST_METHOD'] === 'POST' && isset($_POST['delete_id'])) {
    $isAjaxRequest = ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'XMLHttpRequest';
    if (!$canManageAgensi) {
        http_response_code(403);
        if ($isAjaxRequest) {
            header('Content-Type: application/json; charset=utf-8');
            echo json_encode(['success' => false, 'message' => 'Anda tidak mempunyai kebenaran untuk mengurus Agensi.']);
            exit;
        }
        exit('Anda tidak mempunyai kebenaran untuk mengurus Agensi.');
    }

    $deleteId = filter_var($_POST['delete_id'], FILTER_VALIDATE_INT);
    if ($deleteId === false || $deleteId < 1) {
        $deleteMessage = 'Rekod Agensi tidak sah.';
        $deleteStatus = 400;
        $deleted = false;
    } else {
        try {
            $info = $pdo->prepare(
                'SELECT code_syarikat, nama_syarikat, nama_program, unit_id, tahun
                 FROM agensi WHERE agensi_id = ? LIMIT 1'
            );
            $info->execute([$deleteId]);
            $deletedRecord = $info->fetch(PDO::FETCH_ASSOC);
            $delete = $pdo->prepare('DELETE FROM agensi WHERE agensi_id = ?');
            $delete->execute([$deleteId]);
            $deleted = $delete->rowCount() > 0;
            $deleteMessage = $deleted ? 'Agensi berjaya dipadam.' : 'Rekod Agensi tidak ditemui.';
            $deleteStatus = $deleted ? 200 : 404;

            if ($deleted && $deletedRecord) {
                record_bapim_action(
                    $pdo,
                    'agensi_delete',
                    'Agensi',
                    (string)$deletedRecord['nama_syarikat'] . ' - ' . (string)$deletedRecord['nama_program'],
                    null,
                    [
                        'unit_id' => $deletedRecord['unit_id'],
                        'year' => $deletedRecord['tahun'],
                        'code_syarikat' => $deletedRecord['code_syarikat'],
                    ]
                );
            }
        } catch (Throwable $error) {
            error_log('BPA Agensi delete failed: ' . $error->getMessage());
            $deleted = false;
            $deleteMessage = 'Rekod Agensi tidak dapat dipadam. Sila cuba lagi.';
            $deleteStatus = 500;
        }
    }

    if ($isAjaxRequest) {
        if (!$deleted) {
            http_response_code($deleteStatus);
        }
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['success' => $deleted, 'message' => $deleteMessage]);
        exit;
    }

    $redirectParameters = $_GET;
    $redirectParameters['msg'] = $deleteMessage;
    header('Location: agensi_list.php?' . http_build_query($redirectParameters));
    exit;
}

$companies = $pdo->query(
    "SELECT DISTINCT nama_syarikat
     FROM agensi
     WHERE nama_syarikat IS NOT NULL AND nama_syarikat <> ''
     ORDER BY nama_syarikat"
)->fetchAll(PDO::FETCH_COLUMN);

$stages = $pdo->query(
    "SELECT DISTINCT tahap
     FROM agensi
     WHERE tahap IS NOT NULL AND TRIM(tahap) <> ''
     ORDER BY tahap"
)->fetchAll(PDO::FETCH_COLUMN);

$conditions = ['1 = 1'];
$params = [];
if ($companyFilter !== '') {
    $conditions[] = 'a.nama_syarikat = :nama_syarikat';
    $params[':nama_syarikat'] = $companyFilter;
}
if ($stageFilter !== '') {
    $conditions[] = 'a.tahap = :tahap';
    $params[':tahap'] = $stageFilter;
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
        $searchConditions[] = 'a.' . $column . ' LIKE ' . $placeholder;
        $params[$placeholder] = '%' . $q . '%';
    }
    $conditions[] = '(' . implode(' OR ', $searchConditions) . ')';
}

$statement = $pdo->prepare(
    'SELECT a.*
     FROM agensi a
     WHERE ' . implode(' AND ', $conditions) . '
     ORDER BY CAST(a.code_syarikat AS UNSIGNED), a.agensi_id'
);
$statement->execute($params);
$records = $statement->fetchAll(PDO::FETCH_ASSOC);
$recordCount = count($records);
$msg = trim((string)($_GET['msg'] ?? ''));
$escape = static fn($value): string => htmlspecialchars((string)$value, ENT_QUOTES, 'UTF-8');
?>
<div class="container mt-4" data-bpa-list-page="agensi" data-agensi-page>

  <div class="d-flex justify-content-between align-items-center mb-3 sku-page-header">
    <div>
      <h4 class="fw-bold mb-0">Kerjasama Agensi</h4>
      <small class="text-muted">Senarai agensi dan syarikat yang terlibat dalam program.</small>
    </div>

    <script data-bpa-page-script>
    document.querySelectorAll('a[href*="/bpa/admin/agensi_export_excel"]').forEach(link => {
        link.addEventListener("click", async event => {
            event.preventDefault();
            let downloadUrl;
            try {
                const response = await fetch(link.href, { credentials: "same-origin" });
                if (!response.ok) throw new Error("Eksport Excel Agensi gagal.");
                const blob = await response.blob();
                downloadUrl = URL.createObjectURL(blob);
                const download = document.createElement("a");
                download.href = downloadUrl;
                download.download = "Kerjasama_Agensi_" +
                    new Date().toISOString().slice(0, 10) + ".xlsx";
                document.body.appendChild(download);
                download.click();
                download.remove();
                window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000);
            } catch (error) {
                if (downloadUrl) URL.revokeObjectURL(downloadUrl);
                console.error("Eksport Excel Agensi gagal.", error);
                window.alert("Eksport Excel Agensi gagal. Sila cuba lagi.");
            }
        });
    });
    </script>
    <div class="sku-page-actions" aria-label="Tindakan senarai Agensi">
      <?php if ($canManageAgensi): ?>
        <a href="/bpa/admin/agensi_add.php" class="sku-list-action sku-list-action--primary">
          <span class="sku-list-action-icon"><i class="bi bi-plus-lg" aria-hidden="true"></i></span>
          <span>Tambah</span>
        </a>
      <?php endif; ?>
      <a class="sku-list-action sku-list-action--excel"
         href="/bpa/admin/agensi_export_excel.php?<?= http_build_query($_GET) ?>"
         download="Kerjasama_Agensi.xlsx">
        <span class="sku-list-action-icon"><i class="bi bi-file-earmark-spreadsheet" aria-hidden="true"></i></span>
        <span>Excel</span>
      </a>
      <a href="/bpa/admin/dashboard_admin.php" data-app-navigation class="sku-list-action">
        <span class="sku-list-action-icon"><i class="bi bi-grid-1x2" aria-hidden="true"></i></span>
        <span>Dashboard</span>
      </a>
    </div>
  </div>

  <?php if ($msg !== ''): ?>
    <div hidden data-bpa-app-alert="<?= $escape($msg) ?>"
         data-bpa-app-alert-type="<?= str_starts_with($msg, 'Gagal') ? 'danger' : 'success' ?>"></div>
  <?php endif; ?>

  <div class="content-card mb-4 dataset-page-header sku-filter-card">
    <div class="sku-filter-heading">
      <h4>Carian Agensi</h4>
      <p>Cari program, syarikat atau tahap.</p>
    </div>
    <div class="sku-filter-controls">
      <form method="get" class="sku-filter-toolbar search-toolbar-group"
            data-agensi-filter-form role="search">
        <div class="search-box sku-search-box">
          <i class="bi bi-search" aria-hidden="true"></i>
          <input type="search" name="q" value="<?= $escape($q) ?>"
                 placeholder="Cari program, syarikat atau tahap..." aria-label="Cari Kerjasama Agensi">
        </div>

        <div class="toolbar-group toolbar-control-cluster sku-filter-group"
             role="group" aria-label="Penapis syarikat dan tahap">
          <label class="visually-hidden" for="agensiCompanyFilter">Tapis mengikut syarikat</label>
          <select id="agensiCompanyFilter" name="nama_syarikat" class="sku-filter-select"
                  data-icon="bi-building" data-icon-only="true" aria-label="Pilih syarikat">
            <option value="" data-icon="bi-buildings" <?= $companyFilter === '' ? 'selected' : '' ?>>
              Semua Syarikat
            </option>
            <?php foreach ($companies as $company): ?>
              <option value="<?= $escape($company) ?>" data-icon="bi-building"
                <?= $companyFilter === (string)$company ? 'selected' : '' ?>>
                <?= $escape($company) ?>
              </option>
            <?php endforeach; ?>
          </select>

          <label class="visually-hidden" for="agensiStageFilter">Tapis mengikut tahap</label>
          <select id="agensiStageFilter" name="tahap" class="sku-filter-select"
                  data-icon="bi-mortarboard" data-icon-only="true" aria-label="Pilih tahap">
            <option value="" data-icon="bi-mortarboard" <?= $stageFilter === '' ? 'selected' : '' ?>>
              Semua Tahap
            </option>
            <?php foreach ($stages as $stage): ?>
              <option value="<?= $escape($stage) ?>" data-icon="bi-mortarboard"
                <?= $stageFilter === (string)$stage ? 'selected' : '' ?>>
                <?= $escape($stage) ?>
              </option>
            <?php endforeach; ?>
          </select>
        </div>
      </form>
    </div>
  </div>

  <div class="card shadow-sm border-0 sku-table-card">
    <div class="sku-table-header">
      <div>
        <h5>Senarai Agensi</h5>
        <span>Maklumat program, syarikat dan tahap.</span>
      </div>
      <span class="sku-record-count"><?= $recordCount ?> rekod</span>
    </div>
    <div class="card-body">
      <div class="table-responsive sku-table-wrapper">
        <table class="table sku-table agensi-table mb-0">
          <colgroup>
            <col style="width: 8%">
            <col style="width: 23%">
            <col style="width: 20%">
            <col style="width: 23%">
            <col style="width: 12%">
            <?php if ($canManageAgensi): ?><col class="w-tindakan" style="width: 120px"><?php endif; ?>
          </colgroup>
          <thead>
            <tr>
              <th scope="col" style="width: 8% !important">Bil.</th>
              <th scope="col" style="width: 23% !important">Program</th>
              <th scope="col" style="width: 20% !important">No. Tender / Sebut Harga</th>
              <th scope="col" style="width: 23% !important">Nama Syarikat</th>
              <th scope="col" style="width: 12% !important">Tahap</th>
              <?php if ($canManageAgensi): ?>
                <th scope="col" class="w-tindakan" aria-label="Tindakan"></th>
              <?php endif; ?>
            </tr>
          </thead>
          <tbody>
            <?php if ($records === []): ?>
              <tr>
                <td colspan="<?= $canManageAgensi ? 6 : 5 ?>" class="text-center text-muted py-4">
                  Tiada rekod Agensi untuk dipaparkan.
                </td>
              </tr>
            <?php else: ?>
              <?php foreach ($records as $record): ?>
                <tr>
                  <td class="center"><?= $escape($record['code_syarikat']) ?></td>
                  <td><?= $escape($record['nama_program']) ?></td>
                  <td><?= $escape($record['no_tender_sebut_harga'] ?: '-') ?></td>
                  <td><?= $escape($record['nama_syarikat']) ?></td>
                  <td><?= $escape($record['tahap'] ?: '-') ?></td>
                  <?php if ($canManageAgensi): ?>
                    <td class="center w-tindakan">
                      <div class="budget-row-actions">
                        <a class="budget-row-action" aria-label="Edit Agensi" title="Edit"
                           data-app-navigation
                           href="/bpa/admin/agensi_edit.php?id=<?= (int)$record['agensi_id'] ?>">
                          <i class="bi bi-pencil" aria-hidden="true"></i>
                        </a>
                        <form method="post" data-agensi-delete-form>
                          <input type="hidden" name="delete_id" value="<?= (int)$record['agensi_id'] ?>">
                          <button type="submit" class="budget-row-action budget-row-action--delete"
                                  aria-label="Padam Agensi" title="Padam">
                            <i class="bi bi-trash3" aria-hidden="true"></i>
                          </button>
                        </form>
                      </div>
                    </td>
                  <?php endif; ?>
                </tr>
              <?php endforeach; ?>
            <?php endif; ?>
          </tbody>
        </table>
      </div>
    </div>
  </div>

</div>

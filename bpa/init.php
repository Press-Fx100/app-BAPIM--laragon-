<?php
if (!defined('BPA_RENDER_IN_APP_SHELL')) {
    define('BPA_RENDER_IN_APP_SHELL', false);
}

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

define('APP_ROOT', __DIR__);

if (!BPA_RENDER_IN_APP_SHELL) {
    function apply_bapim_theme(): void
    {
        echo '<style>
            :root {
                --app-font-family: Arial, Helvetica, sans-serif;
                --bg-main: #f5f7fb;
                --bg-card: #ffffff;
                --border-color: #e6e9ef;
                --text-primary: #202632;
                --text-secondary: #7b8494;
                --sidebar-bg: #171b24;
                --sidebar-hover: #232936;
                --sidebar-active: #2b3342;
                --primary: #4f6df5;
                --primary-soft: #eff3ff;
            }
            html, body {
                font-family: var(--app-font-family) !important;
                background: linear-gradient(180deg, #edf3ff 0%, var(--bg-main) 100%) !important;
                color: var(--text-primary) !important;
                min-height: 100vh !important;
                animation: fadeInPage 0.25s ease !important;
            }
            body {
                margin: 0 !important;
                padding-top: 72px !important;
                padding-left: 250px !important;
            }
            @media (max-width: 991.98px) {
                body {
                    padding-left: 0 !important;
                }
            }
            *, *::before, *::after { box-sizing: border-box !important; }
            a, button, input, select, textarea { font: inherit !important; }
            .container, .container-fluid, .card, .table, .panel, .form-control, .form-select, .btn, .badge, .status-badge, .label {
                border-radius: 12px !important;
            }
            .container, .container-fluid {
                max-width: calc(100% - 24px) !important;
            }
            .card, .table, .panel, .table-responsive, .form-control, .form-select, .input-group, .input-group-text {
                box-shadow: 0 8px 24px rgba(15, 23, 42, 0.04) !important;
                border: 1px solid var(--border-color) !important;
                background: var(--bg-card) !important;
            }
            .btn, .btn-primary, .btn-secondary, .btn-outline-dark, .btn-danger, .btn-success {
                font-size: 12px !important;
                font-weight: 600 !important;
                border-radius: 8px !important;
                transition: all 0.2s ease !important;
            }
            .btn-primary {
                background: var(--primary) !important;
                border-color: var(--primary) !important;
                box-shadow: 0 8px 18px rgba(79, 109, 245, 0.22) !important;
            }
            .btn-primary:hover, .btn-primary:focus {
                background: #3d5ae3 !important;
                border-color: #3d5ae3 !important;
            }
            .btn-outline-dark {
                color: #212935 !important;
                border-color: rgba(33, 41, 53, 0.2) !important;
                background: transparent !important;
            }
            .btn-outline-dark:hover {
                background: #eef2ff !important;
                border-color: var(--primary) !important;
                color: #1d2b4e !important;
            }
            .btn-danger {
                background: #dc3545 !important;
                border-color: #dc3545 !important;
            }
            .table thead th {
                background: var(--primary-soft) !important;
                color: #2a3142 !important;
                font-weight: 700 !important;
                letter-spacing: 0.02em !important;
            }
            .table td, .table th {
                vertical-align: middle !important;
                color: var(--text-primary) !important;
                border-color: #edf0f5 !important;
            }
            .badge, .status-badge, .label {
                border-radius: 999px !important;
                font-weight: 700 !important;
                letter-spacing: 0.01em !important;
            }
            .navbar-dark.bg-dark,
            .offcanvas.offcanvas-start.text-bg-dark,
            .bg-dark {
                background: var(--sidebar-bg) !important;
                color: white !important;
            }
            .navbar-brand, .nav-link, .offcanvas-title {
                color: white !important;
            }
            .form-label, label, .small-muted, .text-muted {
                color: var(--text-secondary) !important;
            }
            .kpi-card, .card-body, .card-header {
                border-radius: 16px !important;
            }
            .shadow, .shadow-sm {
                box-shadow: 0 8px 24px rgba(15, 23, 42, 0.08) !important;
            }
            @keyframes fadeInPage {
                from { opacity: 0; transform: translateY(6px); }
                to { opacity: 1; transform: translateY(0); }
            }
        </style>';
    }
}

if (!BPA_RENDER_IN_APP_SHELL) {
    apply_bapim_theme();
}

require_once APP_ROOT . '/db_connect.php';
require_once APP_ROOT . '/auth.php';

require_once __DIR__ . '/migrations/import_program_big_data_2022_2025.php';
require_once __DIR__ . '/migrations/remove_excluded_program_big_data_2022_2025.php';
require_once __DIR__ . '/migrations/correct_excluded_program_big_data_2022_2025.php';
require_once __DIR__ . '/migrations/add_upp_unit.php';
require_once __DIR__ . '/migrations/add_upu_siri_batch.php';
require_once __DIR__ . '/migrations/add_ulk_tahap.php';
require_once __DIR__ . '/migrations/create_agensi_table.php';
require_once __DIR__ . '/migrations/upgrade_agensi_sample_schema.php';
require_once __DIR__ . '/migrations/seed_agensi_sample_rows.php';
require_once __DIR__ . '/migrations/import_agensi_remaining_20261229.php';
require_once __DIR__ . '/migrations/create_upa_participant_detail.php';

try {
    $bpaProgramImportResult = importBpaProgramBigData2022To2025($pdo);
    if (
        !$bpaProgramImportResult['skipped'] &&
        ($bpaProgramImportResult['inserted'] > 0 || $bpaProgramImportResult['duplicates'] > 0)
    ) {
        error_log(
            'BPA program 2022-2025 import: inserted=' .
            $bpaProgramImportResult['inserted'] .
            ', duplicates=' .
            $bpaProgramImportResult['duplicates']
        );
    }
} catch (Throwable $error) {
    error_log('BPA program 2022-2025 import failed: ' . $error->getMessage());
}

try {
    $bpaExcludedProgramCleanupResult =
        removeExcludedBpaProgramBigData2022To2025($pdo);
    if (!$bpaExcludedProgramCleanupResult['skipped']) {
        error_log(
            'BPA excluded program cleanup: deleted=' .
            $bpaExcludedProgramCleanupResult['deleted']
        );
    }
} catch (Throwable $error) {
    error_log('BPA excluded program cleanup failed: ' . $error->getMessage());
}

try {
    $bpaExcludedProgramCorrectionResult =
        correctExcludedBpaProgramBigData2022To2025($pdo);
    if (!$bpaExcludedProgramCorrectionResult['skipped']) {
        error_log(
            'BPA excluded program correction: restored=' .
            $bpaExcludedProgramCorrectionResult['restored']
        );
    }
} catch (Throwable $error) {
    error_log('BPA excluded program correction failed: ' . $error->getMessage());
}

try {
    if (addBpaUppUnit($pdo)) {
        error_log('BPA UPP unit added to the unit table.');
    }
} catch (Throwable $error) {
    error_log('BPA UPP unit migration failed: ' . $error->getMessage());
}

try {
    if (addBpaUpuSiriBatchColumn($pdo)) {
        error_log('UPU Siri/Batch column added to program details.');
    }
} catch (Throwable $error) {
    error_log('UPU Siri/Batch migration failed: ' . $error->getMessage());
}

try {
    if (addBpaUlkTahapColumn($pdo)) {
        error_log('ULK Tahap column added to program details.');
    }
} catch (Throwable $error) {
    error_log('ULK Tahap migration failed: ' . $error->getMessage());
}

try {
    if (createBpaUpaParticipantDetailTable($pdo)) {
        error_log('BPA UPA participant detail table created.');
    }
} catch (Throwable $error) {
    error_log('BPA UPA participant detail table migration failed: ' . $error->getMessage());
}

try {
    if (createBpaAgensiTable($pdo)) {
        error_log('BPA Agensi table created.');
    }
} catch (Throwable $error) {
    error_log('BPA Agensi table migration failed: ' . $error->getMessage());
}

try {
    if (upgradeBpaAgensiSampleSchema($pdo)) {
        error_log('BPA Agensi sample schema upgraded.');
    }
} catch (Throwable $error) {
    error_log('BPA Agensi sample schema upgrade failed: ' . $error->getMessage());
}

try {
    $agensiSampleRowsInserted = seedBpaAgensiSampleRows($pdo);
    if ($agensiSampleRowsInserted > 0) {
        error_log('BPA Agensi sample rows inserted: ' . $agensiSampleRowsInserted);
    }
} catch (Throwable $error) {
    error_log('BPA Agensi sample data seed failed: ' . $error->getMessage());
}

try {
    $agensiRemainingRowsInserted = importBpaAgensiRemaining20261229($pdo);
    if ($agensiRemainingRowsInserted > 0) {
        error_log('BPA Agensi workbook rows inserted: ' . $agensiRemainingRowsInserted);
    }
} catch (Throwable $error) {
    error_log('BPA Agensi workbook import failed: ' . $error->getMessage());
}

function ensureBpaSkuUnitPositionSchema(PDO $pdo): void
{
    if (!$pdo->query("SHOW COLUMNS FROM sku_aktiviti LIKE 'sasaran_unit_position'")->fetch()) {
        $pdo->exec("ALTER TABLE sku_aktiviti ADD COLUMN sasaran_unit_position VARCHAR(8) NOT NULL DEFAULT 'suffix' AFTER sasaran_unit");
    }
}

ensureBpaSkuUnitPositionSchema($pdo);

function record_bapim_action(
    PDO $pdo,
    string $action,
    string $module,
    string $target,
    ?string $oldValue = null,
    array $context = []
): void
{
    $username = trim((string)($_SESSION['username'] ?? 'unknown'));
    try {
        $config = require __DIR__ . '/../config/database.php';
        $dsn = sprintf(
            'mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4',
            $config['host'],
            $config['port'],
            $config['database']
        );
        $bapimPdo = new PDO($dsn, $config['username'], $config['password'], [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $rowId = null;
        $columnName = $module;
        $year = trim((string)($context['year'] ?? ''));

        if ($module === 'Bajet' && array_key_exists('unit_id', $context)) {
            $unitId = $context['unit_id'];
            $unitName = 'BPA';
            if ($unitId !== null && $unitId !== '') {
                $unitStatement = $bapimPdo->prepare('SELECT nama_unit FROM unit WHERE unit_id = ? LIMIT 1');
                $unitStatement->execute([(int)$unitId]);
                $unitName = (string)($unitStatement->fetchColumn() ?: 'Unit #' . (int)$unitId);
            }
            $rowId = trim($unitName . ' ' . $year);
            $columnName = 'Tahun Bajet';
        } elseif ($module === 'SKU' && array_key_exists('scope_type', $context)) {
            $unitName = 'BPA';
            if (($context['scope_type'] ?? '') === 'UNIT') {
                $unitId = $context['unit_id'] ?? null;
                if ($unitId !== null && $unitId !== '') {
                    $unitStatement = $bapimPdo->prepare('SELECT nama_unit FROM unit WHERE unit_id = ? LIMIT 1');
                    $unitStatement->execute([(int)$unitId]);
                    $unitName = (string)($unitStatement->fetchColumn() ?: 'Unit #' . (int)$unitId);
                }
            }
            $bil = trim((string)($context['bil'] ?? ''));
            $rowId = trim('BIL ' . $bil . ' ' . $unitName . ' ' . $year);
            $columnName = 'Nama Aktiviti';
        } elseif (preg_match('/^Program ([A-Z]+)$/', $module, $matches) && isset($context['program'])) {
            $unitName = trim((string)($context['unit'] ?? $matches[1]));
            $programName = trim((string)$context['program']);
            $rowId = trim($unitName . ' ' . $programName . ' ' . $year);
            $columnName = 'Nama Program';
        }

        $statement = $bapimPdo->prepare(
            'INSERT INTO user_activity
                (username, dataset_id, dataset_name, action, row_id, column_name, old_value, new_value, progress_change)
             VALUES (?, NULL, ?, ?, ?, ?, ?, ?, 0)'
        );
        $statement->execute([$username, $target, $action, $rowId, $columnName, $oldValue, $target]);
    } catch (Throwable $error) {
        error_log('BAPIM action log failed: ' . $error->getMessage());
    }
}
if (!BPA_RENDER_IN_APP_SHELL) {
    apply_bapim_theme();
}

require_once APP_ROOT . '/db_connect.php'; // $pdo
require_once APP_ROOT . '/auth.php';

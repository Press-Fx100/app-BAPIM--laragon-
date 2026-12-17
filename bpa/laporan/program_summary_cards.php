<div class="row g-3 mb-3 no-print program-summary-cards">
    <?php
    $programSummaryCards = [
        ['programs', 'Jumlah Program', number_format((int)$summary['jumlah_program'])],
        ['participants', 'Jumlah Peserta', number_format((int)$summary['jumlah_peserta'])],
        ['allocation', 'Jumlah Peruntukan', 'RM ' . number_format((float)$summary['jumlah_peruntukan'], 2)],
        ['spending', 'Jumlah Perbelanjaan', 'RM ' . number_format((float)$summary['jumlah_perbelanjaan'], 2)],
        ['wakalah', 'Dana Wakalah', 'RM ' . number_format((float)$summary['jumlah_dana_wakalah'], 2)],
    ];
    foreach ($programSummaryCards as [$key, $label, $value]):
    ?>
        <div class="col-md">
            <div class="card shadow-sm border-0 summary-card h-100">
                <div class="card-body">
                    <small class="text-muted"><?= htmlspecialchars($label) ?></small>
                    <div class="summary-number" data-program-summary="<?= htmlspecialchars($key) ?>">
                        <?= htmlspecialchars($value) ?>
                    </div>
                </div>
            </div>
        </div>
    <?php endforeach; ?>
</div>

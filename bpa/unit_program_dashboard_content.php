<?php
if (!isset($unitProgramDashboard) || !is_array($unitProgramDashboard)) {
    http_response_code(404);
    exit;
}

$unitProgramDashboardEscape = static fn($value): string => htmlspecialchars(
    (string)$value,
    ENT_QUOTES,
    'UTF-8'
);
$unitProgramDashboardStatusClass = static function (string $status): string {
    return [
        'draft' => 'secondary',
        'aktif' => 'primary',
        'selesai' => 'success',
        'batal' => 'danger',
    ][$status] ?? 'secondary';
};
$unitProgramDashboardRows = array_chunk($unitProgramDashboard['kpis'], 4);
$unitProgramDashboardProgramCards = [
    [
        'title' => '10 Program Terkini (' . $unitProgramDashboard['year'] . ')',
        'description' => 'Program terkini untuk ' . ($unitProgramDashboard['year'] === 'Semua' ? 'semua tahun.' : 'tahun dipilih.'),
        'emptyMessage' => 'Tiada program untuk ' . ($unitProgramDashboard['year'] === 'Semua' ? 'semua tahun.' : 'tahun ini.'),
        'programs' => $unitProgramDashboard['latestPrograms'],
        'showEndDate' => true,
    ],
    [
        'title' => 'Program Akan Datang',
        'description' => 'Program yang dijadualkan bermula dalam 30 hari akan datang.',
        'emptyMessage' => 'Tiada program akan datang dalam 30 hari.',
        'programs' => $unitProgramDashboard['upcomingPrograms'],
        'showEndDate' => false,
    ],
];
?>
<section class="bpa-unit-program-dashboard-content"
    data-dashboard-unit="<?= $unitProgramDashboardEscape($unitProgramDashboard['unit']) ?>"
    data-dashboard-year="<?= $unitProgramDashboardEscape($unitProgramDashboard['year']) ?>">
  <?php foreach ($unitProgramDashboardRows as $rowIndex => $kpis): ?>
    <div class="row g-3 mb-3">
      <?php foreach ($kpis as $kpi): ?>
        <div class="<?= $rowIndex === 0 ? 'col-md-3' : 'col-md-6' ?>">
          <div class="card shadow-sm border-0 card-kpi">
            <div class="card-body">
              <div class="small-muted"><?= $unitProgramDashboardEscape($kpi['label']) ?></div>
              <div class="kpi-number"><?= $unitProgramDashboardEscape($kpi['value']) ?></div>
              <div class="small-muted">
                <?php foreach ($kpi['descriptionParts'] as $part): ?>
                  <?php if (array_key_exists('value', $part)): ?>
                    <span class="kpi-sub-number"><?= $unitProgramDashboardEscape($part['value']) ?><?= $unitProgramDashboardEscape($part['suffix'] ?? '') ?></span>
                  <?php else: ?>
                    <?= $unitProgramDashboardEscape($part['text']) ?>
                  <?php endif; ?>
                <?php endforeach; ?>
              </div>
            </div>
          </div>
        </div>
      <?php endforeach; ?>
    </div>
  <?php endforeach; ?>

  <div class="card shadow-sm border-0 mb-3">
    <div class="card-body">
      <div class="bpa-unit-card-header">
        <h5>Progress SKU <?= $unitProgramDashboardEscape($unitProgramDashboard['unit']) ?> (<?= $unitProgramDashboardEscape($unitProgramDashboard['year']) ?>)</h5>
        <span>Sasaran dan pencapaian SKU bagi tahun dipilih.</span>
      </div>
      <?php if (!$unitProgramDashboard['skuRows']): ?>
        <div class="text-muted"><?= $unitProgramDashboardEscape($unitProgramDashboard['skuEmptyMessage']) ?></div>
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
              <?php foreach ($unitProgramDashboard['skuRows'] as $sku): ?>
                <tr>
                  <td class="text-center fw-bold"><?= (int)$sku['bil'] ?></td>
                  <td><?= nl2br($unitProgramDashboardEscape($sku['activity'])) ?></td>
                  <td class="text-center">
                    <?= $unitProgramDashboardEscape($sku['target']) ?>
                    <?php if ($sku['targetBudget'] !== null): ?>
                      <div class="small-muted">RM <?= $unitProgramDashboardEscape($sku['targetBudget']) ?></div>
                    <?php endif; ?>
                  </td>
                  <td class="text-center"><?= $unitProgramDashboardEscape($sku['current']) ?></td>
                  <td class="text-center<?= $sku['over'] ? ' bpa-sku-achievement-over' : '' ?>"><?= $unitProgramDashboardEscape($sku['percent']) ?>%</td>
                </tr>
              <?php endforeach; ?>
            </tbody>
          </table>
        </div>
      <?php endif; ?>
    </div>
  </div>

  <div class="row g-3">
    <?php foreach ($unitProgramDashboardProgramCards as $programCard): ?>
      <div class="col-lg-6">
        <div class="card shadow-sm border-0">
          <div class="card-body">
            <div class="bpa-unit-card-header">
              <h5><?= $unitProgramDashboardEscape($programCard['title']) ?></h5>
              <span><?= $unitProgramDashboardEscape($programCard['description']) ?></span>
            </div>
            <?php if (!$programCard['programs']): ?>
              <div class="text-muted"><?= $unitProgramDashboardEscape($programCard['emptyMessage']) ?></div>
            <?php else: ?>
              <div class="table-responsive">
                <table class="table table-bordered mb-0">
                  <thead>
                    <tr>
                      <th>Program</th>
                      <?php if ($unitProgramDashboard['year'] === 'Semua'): ?><th style="width:80px;">Tahun</th><?php endif; ?>
                      <th style="width:115px;">Tarikh</th>
                      <th style="width:90px;">Status</th>
                      <th style="width:95px;">Peserta</th>
                    </tr>
                  </thead>
                  <tbody>
                    <?php foreach ($programCard['programs'] as $program): ?>
                      <tr>
                        <td>
                          <?= $unitProgramDashboardEscape($program['name']) ?>
                          <?php if ($program['id'] !== null): ?>
                            <div class="small-muted">ID: <?= (int)$program['id'] ?></div>
                          <?php endif; ?>
                        </td>
                        <?php if ($unitProgramDashboard['year'] === 'Semua'): ?><td class="text-center"><?= (int)($program['year'] ?? 0) ?></td><?php endif; ?>
                        <td class="text-center">
                          <?= $unitProgramDashboardEscape($program['startDate']) ?>
                          <?php if ($programCard['showEndDate'] && $program['endDate'] !== null): ?>
                            <div class="small-muted">- <?= $unitProgramDashboardEscape($program['endDate']) ?></div>
                          <?php endif; ?>
                        </td>
                        <td class="text-center">
                          <span class="badge status-badge bg-<?= $unitProgramDashboardStatusClass($program['status']) ?> text-uppercase"><?= $unitProgramDashboardEscape($program['status']) ?></span>
                        </td>
                        <td class="text-center"><?= (int)$program['participants'] ?></td>
                      </tr>
                    <?php endforeach; ?>
                  </tbody>
                </table>
              </div>
            <?php endif; ?>
          </div>
        </div>
      </div>
    <?php endforeach; ?>
  </div>
</section>

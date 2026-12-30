(() => {
let datasets = [];
let currentDataset = null;
let currentHeaders = [];
let currentRows = [];
let filteredRows = [];

let currentPage = 1;
let pageSize = 50;
let sortColumn = -1;
let sortDirection = "asc";
let selectedPIC = "";
let selectedParticipantUnit = "";
let selectedParticipantYear = "";
let currentUserUnit = "";
let participantUnitDefaultInitialized = false;
let participantYearDefaultInitialized = false;
let dashboardMode = "recipients";
let recipientRows = [];
let recipientRowsLoaded = false;
let uppRecipientChartCategory = "status";
let participantRows = [];
let dashboardRowsLoaded = false;
let participantRowsLoaded = false;
let uppParticipantDashboardRowsCache = null;
const UPP_PARTICIPANT_DASHBOARD_CACHE_TTL_MS = 10 * 60 * 1000;
const unitParticipantRowsCache = new Map();
const unitParticipantRowsPromises = new Map();
let ulkParticipantRecords = [];
let uakParticipantRecords = [];
let upaParticipantRecords = [];
let ulkParticipantStartYearByIdentity = new Map();
let ulkParticipantBatchByIdentity = new Map();
let ulkParticipantChartEntranceObserver = null;
const ulkParticipantChartEntranceAnimations = new WeakMap();
const ulkParticipantChartsScheduled = new WeakSet();
const ulkParticipantChartsAnimated = new WeakSet();
let participantProgramDrilldown = null;
let participantRowsVersion = 0;
let participantChartEntriesCacheKey = "";
let participantChartEntriesCache = [];
let barChartViewKey = null;

let lineChart = null;
let barChart = null;
let pieChart = null;
let uppRecipientPieChart = null;
let uppRecipientBarChart = null;
let uppUsahawan10kRecords = null;
let uppUsahawan10kLoadError = "";
let uppUsahawan10kChartLoadPromise = null;
let uppActivityStatusRecords = null;
let uppActivityStatusLoadError = "";
let uppActivityStatusChartLoadPromise = null;
let uppActivityStatusRequestedMonth = "";
let uppActivityStatusLoadedMonth = "";
let uppActivityStatusEarliestMonth = "";
let uppActivityStatusRequestId = 0;
let uppActivityStatusSelectedUser = "";
let uppActivityStatusMonth = new Date(
    new Date().getFullYear(),
    new Date().getMonth(),
    1
);

document.addEventListener("app:page-loaded", () => {
    const pathname = typeof window.appPathname === "function"
        ? window.appPathname(window.location.pathname)
        : window.location.pathname;
    if (pathname !== "/bpa/dashboard") {
        unitParticipantRowsCache.clear();
    }
});
let uppRecipientChartLoadPromise = null;
let pieChartExitInProgress = false;
let pieChartExitVersion = 0;
let barChartEntranceTimeout = null;

let picSelect;
let totalRecords;
let totalRecipients;
let totalParticipants;
let contactedRecipients;
let uncontactedRecipients;
let multiProgramParticipants;
let currentDateTime;
let currentDate;
let currentTime;
let dashboardLegendList;
let dashboardLegendSignature = null;
let dashboardLegendEntryPending = false;
let clockInterval = null;
let statsSection;
let tableSearch;
let pageSizeSelect;
let dataTableHead;
let dataTableBody;
let paginationInfo;
let paginationButtons;
let recipientNoData;
let analysisDescription;
let analysisSummary;
let analysisColumns;
let barColumnSelect;
let pieColumnSelect;
let pieTotal;
let pieLegend;
let lineLegend;
let barLegend;
const chartColorCache = new Map();
const statNumberAnimationFrames = new WeakMap();
const chartPalette = [
    "#60A5FA",
    "#FB923C",
    "#34D399",
    "#A78BFA",
    "#F472B6",
    "#FACC15",
    "#22D3EE",
    "#F87171",
    "#A3E635",
    "#C084FC",
    "#2DD4BF",
    "#FDBA74",
    "#F9A8D4",
    "#93C5FD",
    "#86EFAC",
    "#FDE047",
    "#C4B5FD",
    "#67E8F9",
    "#FCA5A5",
    "#818CF8",
    "#6EE7B7",
    "#E879F9",
    "#FBBF24",
    "#7DD3FC"
];

function shouldReduceDashboardMotion(isUnitDashboardChart = false) {
    if (window.bpaDashboardUnitEntryNumberTransition) return true;
    if (isUnitDashboardChart) return false;

    const isUppDashboard = Boolean(
        document.querySelector(".bpa-shell-page.dashboard-page")
    );
    return !isUppDashboard
        && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

const barHoverLiftPlugin = {
    id: "barHoverLift",
    afterDatasetsDraw(chart) {
        const active = chart.getActiveElements().find(
            element => element.datasetIndex === 0
        );
        if (!active) {
            return;
        }

        const bar = chart.getDatasetMeta(active.datasetIndex).data[active.index];
        if (!bar?.getProps) {
            return;
        }
        const { x, y, base, width } = bar.getProps(["x", "y", "base", "width"]);
        const left = x - width / 2;
        const top = Math.max(chart.chartArea.top, y);
        const right = x + width / 2;
        const radius = Math.min(5, width / 2, Math.max(0, (base - top) / 2));
        const ctx = chart.ctx;

        ctx.save();
        ctx.beginPath();
        ctx.rect(
            chart.chartArea.left,
            chart.chartArea.top,
            chart.chartArea.right - chart.chartArea.left,
            chart.chartArea.bottom - chart.chartArea.top
        );
        ctx.clip();
        ctx.fillStyle = bar.options.backgroundColor;
        ctx.shadowColor = "rgba(15, 23, 42, .28)";
        ctx.shadowBlur = 12;
        ctx.shadowOffsetY = 3;
        ctx.beginPath();
        ctx.moveTo(left + radius, top);
        ctx.lineTo(right - radius, top);
        ctx.quadraticCurveTo(right, top, right, top + radius);
        ctx.lineTo(right, base - radius);
        ctx.quadraticCurveTo(right, base, right - radius, base);
        ctx.lineTo(left + radius, base);
        ctx.quadraticCurveTo(left, base, left, base - radius);
        ctx.lineTo(left, top + radius);
        ctx.quadraticCurveTo(left, top, left + radius, top);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }
};

function finishDashboardBarChartEntrance(canvas) {
    if (barChartEntranceTimeout !== null) {
        window.clearTimeout(barChartEntranceTimeout);
        barChartEntranceTimeout = null;
    }
    canvas?.classList.remove("dashboard-chart-animating");
}

const dashboardChartTooltipPlugin = {
    id: "dashboardChartTooltip",
    afterDraw(chart) {
        const tooltip = chart.tooltip;
        const canvas = chart.canvas;
        const wrapper = canvas.parentElement;
        let tooltipElement = wrapper.querySelector(".dashboard-chart-tooltip");

        if (!tooltipElement) {
            tooltipElement = document.createElement("div");
            tooltipElement.className = "dashboard-chart-tooltip";
            tooltipElement.setAttribute("role", "tooltip");
            wrapper.append(tooltipElement);
        }

        if (!tooltip || tooltip.opacity === 0) {
            tooltipElement.style.opacity = "0";
            return;
        }

        tooltipElement.replaceChildren();
        tooltip.title.forEach((titleText, index) => {
            const title = document.createElement("div");
            title.className = "dashboard-chart-tooltip-title";
            title.textContent = titleText;
            if (index === tooltip.title.length - 1 && tooltip.body.length) {
                title.style.marginBottom = "4px";
            }
            tooltipElement.append(title);
        });

        tooltip.body.forEach((bodyItem, index) => {
            const point = tooltip.dataPoints[index];
            bodyItem.lines.forEach(lineText => {
                const row = document.createElement("div");
                row.className = "dashboard-chart-tooltip-row";

                if (tooltip.options.displayColors && point) {
                    const marker = document.createElement("span");
                    marker.className = "dashboard-chart-tooltip-marker";
                    marker.style.backgroundColor = Array.isArray(point.dataset.backgroundColor)
                        ? point.dataset.backgroundColor[point.dataIndex]
                        : point.dataset.backgroundColor;
                    row.append(marker);
                }

                const text = document.createElement("span");
                text.textContent = lineText;
                row.append(text);
                tooltipElement.append(row);
            });
        });

        const canvasRect = canvas.getBoundingClientRect();
        const wrapperRect = wrapper.getBoundingClientRect();
        tooltipElement.style.left = `${canvasRect.left - wrapperRect.left + tooltip.x}px`;
        tooltipElement.style.top = `${canvasRect.top - wrapperRect.top + tooltip.y}px`;
        tooltipElement.style.opacity = "1";
    }
};

async function initializeDashboard(
    animateCharts = false,
    resetToDefault = false,
    skipChartUpdate = false,
    { initialMode, participantOnly = false } = {}
) {
    const uppProfile = participantOnly
        ? window.__bpaUppDataProfile || {}
        : null;
    if (uppProfile) {
        uppProfile.initializeStart = performance.now();
        window.__bpaUppDataProfile = uppProfile;
    }
    if (resetToDefault) {
        dashboardMode = "recipients";
        selectedPIC = "";
        selectedParticipantUnit = "";
        selectedParticipantYear = "";
        currentUserUnit = "";
        participantUnitDefaultInitialized = false;
        participantYearDefaultInitialized = false;
        participantProgramDrilldown = null;
        currentPage = 1;
    }
    if (initialMode === "participants" || initialMode === "recipients") {
        dashboardMode = initialMode;
    }
    participantProgramDrilldown = null;
    barChartViewKey = null;
    const participantYearSelect = document.getElementById("participantYearSelect");
    if (resetToDefault && participantYearSelect) {
        const currentYear = String(new Date().getFullYear());
        selectedParticipantYear = [...participantYearSelect.options]
            .some(option => option.value === currentYear)
            ? currentYear
            : "";
        participantYearSelect.value = selectedParticipantYear;
    }
    picSelect = document.getElementById("picSelect");
    totalRecords = document.getElementById("totalRecords");
    totalRecipients = document.getElementById("totalRecipients");
    totalParticipants = document.getElementById("totalParticipants");
    contactedRecipients = document.getElementById("contactedRecipients");
    uncontactedRecipients = document.getElementById("uncontactedRecipients");
    multiProgramParticipants = document.getElementById("multiProgramParticipants");
    currentDateTime = document.getElementById("currentDateTime");
    currentDate = document.getElementById("currentDate");
    currentTime = document.getElementById("currentTime");
    dashboardLegendList = document.getElementById("dashboardLegendList");
    dashboardLegendSignature = null;
    dashboardLegendEntryPending = true;
    totalRecords = totalRecipients;
    statsSection = document.getElementById("statsSection");
    tableSearch = document.getElementById("tableSearch");
    pageSizeSelect = document.getElementById("pageSize");
    dataTableHead = document.getElementById("dataTableHead");
    dataTableBody = document.getElementById("dataTableBody");
    paginationInfo = document.getElementById("paginationInfo");
    paginationButtons = document.getElementById("paginationButtons");
    recipientNoData = document.getElementById("recipientNoData");
    analysisDescription = document.getElementById("analysisDescription");
    analysisSummary = document.getElementById("analysisSummary");
    analysisColumns = document.getElementById("analysisColumns");
    barColumnSelect = document.getElementById("barColumnSelect");
    pieColumnSelect = document.getElementById("pieColumnSelect");
    pieTotal = document.getElementById("pieTotal");
    pieLegend = document.getElementById("pieLegend");
    lineLegend = document.getElementById("lineLegend");
    barLegend = document.getElementById("barLegend");

    if (!picSelect) {
        if (clockInterval) {
            clearInterval(clockInterval);
            clockInterval = null;
        }
        return false;
    }

    if (animateCharts) {
        [
            totalRecipients,
            totalParticipants,
            contactedRecipients,
            uncontactedRecipients,
            multiProgramParticipants
        ].forEach(startDashboardStatNumberJumble);
    }

    dashboardRowsLoaded = false;
    updateDashboardClock();

    if (clockInterval) {
        clearInterval(clockInterval);
    }

    clockInterval = setInterval(updateDashboardClock, 1000);

    if (picSelect.dataset.initialized !== "true") {
        picSelect.dataset.initialized = "true";

        setupDashboardStatCards();
        document.getElementById("programChartBackButton")?.addEventListener("click", () => {
            participantProgramDrilldown = null;
            updateCharts(false, true);
        });
        tableSearch?.addEventListener("input", () => applyFilters());
        pageSizeSelect?.addEventListener("change", () => {
            pageSize = Number(pageSizeSelect.value);
            currentPage = 1;
            renderTable();
        });
        picSelect?.addEventListener("change", () => {
            selectedPIC = picSelect.value;
            if (isUppStackedChartsEnabled()) {
                animateUppModeControl(
                    picSelect.closest(".bpa-upp-pic-action")
                );
                updateUppRecipientDashboardCharts(true);
                return;
            }
            applyFilters(true);
        });
        document.addEventListener("change", event => {
            let animateUnitChange = false;
            let animateYearChange = false;
            if (event.target?.id === "participantUnitSelect") {
                selectedParticipantUnit = event.target.value;
                populateParticipantYearOptions();
                animateUnitChange = true;
                if (isUppStackedChartsEnabled()) {
                    animateUppModeControl(
                        event.target.closest(".bpa-upp-unit-action")
                    );
                }
            } else if (event.target?.id === "participantYearSelect") {
                selectedParticipantYear = event.target.value;
                animateYearChange = true;
            } else {
                return;
            }
            participantProgramDrilldown = null;
            updateParticipantFilterStatCards(true, animateUnitChange, animateYearChange);
            if (animateYearChange) {
                updateChartsForParticipantYearChange();
            } else {
                updateCharts(false, true);
            }
            window.requestAnimationFrame(() => {
                animateDashboardChartHeaders();
            });
        });
    }

    const uppRoot = document.querySelector(".bpa-shell-page.dashboard-page");
    if (uppRoot) {
        uppRoot.dataset.uppDashboardInitialized = "true";
    }
    setDashboardMode(dashboardMode, false, false, !skipChartUpdate);
    if (uppProfile) uppProfile.beforeCombinedLoad = performance.now();
    arrangeDashboard();
    if (!document.querySelector(".bpa-shell-page.dashboard-page")) {
        document.querySelector(".dashboard-page")?.classList.add(
            "dashboard-data-pending"
        );
    }
    const dataLoaded = await loadCombinedRecipientData(
        animateCharts,
        skipChartUpdate,
        participantOnly
    );
    if (uppProfile) {
        uppProfile.initializeComplete = performance.now();
        uppProfile.initializeDuration =
            uppProfile.initializeComplete - uppProfile.initializeStart;
    }
    if (dataLoaded) {
        if (uppRoot) {
            uppRoot.dataset.uppParticipantDataReady = "true";
            if (!participantOnly) {
                uppRoot.dataset.uppDashboardDataReady = "true";
            }
        }
    }
    return dataLoaded;
}

window.initializeDashboard = initializeDashboard;

async function loadUnitDashboardParticipantRows(unit) {
    const requestedUnit = String(unit || "").trim().toUpperCase() || "BPA";
    if (unitParticipantRowsCache.has(requestedUnit)) {
        return unitParticipantRowsCache.get(requestedUnit);
    }
    if (unitParticipantRowsPromises.has(requestedUnit)) {
        return unitParticipantRowsPromises.get(requestedUnit);
    }

    const requestPromise = (async () => {
        const params = new URLSearchParams();
        if (requestedUnit !== "BPA" && requestedUnit !== "UPP") {
            params.set("unit", requestedUnit);
        }
        const query = params.toString();
        const response = await fetch(
            `/api/peserta-program${query ? `?${query}` : ""}`,
            { cache: "no-store" }
        );
        if (!response.ok) {
            throw new Error("Gagal memuatkan data peserta program.");
        }

        const payload = await response.json();
        if (!Array.isArray(payload.participants)) {
            throw new Error("Data peserta program tidak sah.");
        }
        unitParticipantRowsCache.set(requestedUnit, payload.participants);
        return payload.participants;
    })();
    unitParticipantRowsPromises.set(requestedUnit, requestPromise);
    try {
        return await requestPromise;
    } finally {
        unitParticipantRowsPromises.delete(requestedUnit);
    }
}

window.preloadUnitDashboardParticipantRows = loadUnitDashboardParticipantRows;

window.initializeUnitDashboardParticipantCharts = async (
    container,
    unit,
    year,
    preferredYear = "",
    deferChartUpdate = false
) => {
    if (!(container instanceof Element)) {
        throw new Error("Bahagian carta peserta unit tidak ditemui.");
    }

    const requestedUnit = String(unit || "").trim().toUpperCase() || "BPA";
    const participants = await loadUnitDashboardParticipantRows(requestedUnit);

    setUlkParticipantRecords(participants);
    uakParticipantRecords = requestedUnit === "UAK"
        ? participants
        : uakParticipantRecords;
    upaParticipantRecords = requestedUnit === "UPA"
        ? participants
        : upaParticipantRecords;
    participantRows = mapParticipantDashboardRows(participants);
    participantRowsLoaded = requestedUnit === "BPA";
    participantRowsVersion += 1;
    if (participantRowsLoaded) cacheUppParticipantDashboardRows();

    const pieCanvas = container.querySelector("#pieChart");
    const barCanvas = container.querySelector("#barChart");
    if (!pieCanvas || !barCanvas || !window.Chart) {
        throw new Error("Komponen carta peserta unit tidak lengkap.");
    }

    dashboardMode = "participants";
    currentHeaders = ["NAMA", "KAD PENGENALAN", "KATEGORI", "JUMLAH PROGRAM", "PROGRAM", "UNIT"];
    currentRows = participantRows;
    selectedPIC = "";
    selectedParticipantUnit = String(unit || "").trim().toUpperCase();
    const availableYears = getUnitParticipantDashboardYears(selectedParticipantUnit);
    const requestedYear = String(preferredYear || year || "");
    const requestedYearNumber = Number(requestedYear);
    selectedParticipantYear = requestedYear === "semua"
        ? ""
        : /^\d{4}$/.test(requestedYear) &&
        requestedYearNumber >= 2000 &&
        requestedYearNumber <= 2100
        ? requestedYear
        : availableYears.find(value => Number(value) <= new Date().getFullYear())
            || availableYears[0]
            || "";
    const hasParticipantData = getParticipantUnitFilteredRows().length > 0;
    participantProgramDrilldown = null;
    participantChartEntriesCacheKey = "";
    barChartViewKey = null;
    dashboardRowsLoaded = true;
    updateUnitBarChartCountBadge(container.querySelector("#barChartTitle"));
    dashboardLegendList = container.querySelector("#dashboardLegendList");
    dashboardLegendSignature = null;
    dashboardLegendEntryPending = true;
    pieLegend = container.querySelector("#pieLegend");
    barLegend = container.querySelector("#barLegend");
    pieTotal = container.querySelector("#pieTotal");
    pieChart = Chart.getChart(pieCanvas) || null;
    barChart = Chart.getChart(barCanvas) || null;

    const pieCenterLabel = container.querySelector("#pieCenterLabel");
    if (pieCenterLabel) {
        pieCenterLabel.textContent = "Penyertaan Program";
    }
    container.querySelector("#programChartBackButton")?.addEventListener("click", () => {
        participantProgramDrilldown = null;
        updateCharts(false, true);
    });

    await new Promise(resolve => window.requestAnimationFrame(resolve));
    if (!hasParticipantData) {
        pieChartExitVersion += 1;
        pieChartExitInProgress = false;
        finishDashboardBarChartEntrance(barCanvas);
        barChart?.stop();
        barChart?.destroy();
        barChart = null;
        barChartViewKey = null;
        const pieWrapper = container.querySelector(".pie-wrapper");
        const barWrapper = container.querySelector(".chart-wrapper");
        if (pieWrapper) pieWrapper.style.display = "";
        if (barWrapper) barWrapper.style.display = "";
        if (pieLegend) pieLegend.style.display = "none";
        if (barLegend) barLegend.style.display = "none";
        dashboardLegendList?.replaceChildren();
        updatePieTotal(0, false);
        updatePieChart(false, true);
    } else if (container.isConnected && !deferChartUpdate) {
        updateCharts(false, true);
    }

    return {
        availableYears,
        selectedYear: requestedYear === "semua" ? "semua" : selectedParticipantYear,
        hasParticipantData
    };
};

window.updateUnitDashboardParticipantYear = (unit, year) => {
    const selectedUnit = String(unit || "").trim().toUpperCase();
    const selectedYear = String(year || "");
    const selectedYearNumber = Number(selectedYear);
    const hasValidYear = selectedYear === "semua" || (/^\d{4}$/.test(selectedYear) &&
        selectedYearNumber >= 2000 &&
        selectedYearNumber <= 2100);
    if (
        dashboardMode !== "participants" ||
        selectedParticipantUnit !== selectedUnit ||
        !hasValidYear
    ) {
        throw new Error("Tahun peserta tidak tersedia untuk unit dashboard ini.");
    }

    selectedParticipantYear = selectedYear === "semua" ? "" : selectedYear;
    participantProgramDrilldown = null;
    updateChartsForParticipantYearChange();
    const chartsSection = document.querySelector(".bpa-unit-participant-charts");
    const barCanvas = chartsSection?.querySelector("#barChart");
    const barNoData = chartsSection?.querySelector("#barChartNoData");
    const legendSection = chartsSection?.querySelector("#dashboardLegendSection");
    const hasParticipantData = getParticipantUnitFilteredRows().length > 0;
    if (barCanvas) barCanvas.hidden = !hasParticipantData;
    if (barNoData) barNoData.hidden = hasParticipantData;
    if (legendSection) legendSection.hidden = !hasParticipantData;
    if (selectedUnit === "UAK") {
        window.renderUakParticipantCharts?.();
    }
    if (selectedUnit === "UPA") {
        window.renderUpaParticipantCharts?.();
    }
};

function updateDashboardClock() {
    if (!currentDate || !currentTime) {
        return;
    }

    const now = new Date();

    currentDate.textContent = new Intl.DateTimeFormat("ms-MY", {
        dateStyle: "medium"
    }).format(now);

    currentTime.textContent = new Intl.DateTimeFormat("ms-MY", {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false
    }).format(now);
}

function startDashboardStatNumberJumble(element) {
    if (
        !element ||
        element.textContent.trim() !== "—" ||
        shouldReduceDashboardMotion()
    ) {
        return;
    }

    const update = now => {
        const previousTick = Number(element.dataset.jumbleTick || "0");
        if (now - previousTick >= 65) {
            element.dataset.jumbleTick = String(now);
            element.textContent = `${Math.floor(Math.random() * 10)},${Array.from(
                { length: 3 },
                () => Math.floor(Math.random() * 10)
            ).join("")}`;
        }
        statNumberAnimationFrames.set(element, window.requestAnimationFrame(update));
    };

    element.dataset.jumbleTick = "0";
    statNumberAnimationFrames.set(element, window.requestAnimationFrame(update));
}

function stopDashboardStatNumberJumble(element) {
    if (!element || !element.dataset.jumbleTick) return;

    const frame = statNumberAnimationFrames.get(element);
    if (frame !== undefined) {
        window.cancelAnimationFrame(frame);
        statNumberAnimationFrames.delete(element);
    }
    delete element.dataset.jumbleTick;
    element.removeAttribute("aria-label");
    element.textContent = "—";
}

function animateDashboardStatNumber(
    element,
    value,
    duration = 450,
    isUnitDashboardChart = false,
    preserveAriaLabel = false
) {
    const target = String(value);
    const previousFrame = statNumberAnimationFrames.get(element);
    if (previousFrame !== undefined) {
        window.cancelAnimationFrame(previousFrame);
        statNumberAnimationFrames.delete(element);
    }
    delete element.dataset.jumbleTick;

    if (shouldReduceDashboardMotion(isUnitDashboardChart)) {
        element.textContent = target;
        element.removeAttribute("aria-label");
        return;
    }

    element.setAttribute("aria-label", target);
    const digitCount = (target.match(/\d/g) || []).length;
    const startedAt = performance.now();

    const update = now => {
        const progress = Math.min((now - startedAt) / duration, 1);
        let digitIndex = 0;
        element.textContent = target.replace(/\d/g, digit => {
            const lockAt = .58 + ((digitIndex + 1) / digitCount) * .4;
            digitIndex += 1;
            if (progress >= lockAt) return digit;

            const randomDigit = Math.floor(Math.random() * 10);
            return String(randomDigit === Number(digit) ? (randomDigit + 1) % 10 : randomDigit);
        });

        if (progress < 1) {
            statNumberAnimationFrames.set(element, window.requestAnimationFrame(update));
        } else {
            statNumberAnimationFrames.delete(element);
            element.textContent = target;
            if (!preserveAriaLabel) {
                element.removeAttribute("aria-label");
            }
        }
    };

    statNumberAnimationFrames.set(element, window.requestAnimationFrame(update));
}

function updatePieTotal(value, animate = true) {
    if (!pieTotal) {
        return;
    }

    const target = Number(value).toLocaleString();
    if (window.bpaDashboardUnitEntryNumberTransition) {
        animate = false;
    }
    if (!animate) {
        const frame = statNumberAnimationFrames.get(pieTotal);
        if (frame !== undefined) {
            window.cancelAnimationFrame(frame);
            statNumberAnimationFrames.delete(pieTotal);
        }
        pieTotal.dataset.jumbleTarget = target;
        pieTotal.textContent = target;
        pieTotal.removeAttribute("aria-label");
        return;
    }

    if (
        pieTotal.dataset.jumbleTarget === target &&
        statNumberAnimationFrames.has(pieTotal)
    ) {
        return;
    }

    pieTotal.dataset.jumbleTarget = target;
    if (pieTotal.textContent.trim() === target) return;
    const isUnitDashboardChart = Boolean(
        pieTotal.closest(".bpa-unit-participant-charts")
    );
    animateDashboardStatNumber(pieTotal, target, 1900, isUnitDashboardChart);
}

function updateParticipantFilterStatCards(animate = true, animateUnitChange = false, animateYearChange = false) {
    const yearSelect = document.getElementById("participantYearSelect");
    const unitSelect = document.getElementById("participantUnitSelect");
    const selectedYear = yearSelect?.value || "";
    const unitValue = unitSelect?.value || selectedParticipantUnit;
    const selectedUnit = [...(unitSelect?.options || [])]
        .find(option => option.value === unitValue)?.textContent.trim()
        || currentUserUnit
        || "Semua";
    const participantCardLabel = document.getElementById("participantCardLabel");
    const participantCardUnit = document.getElementById("participantCardUnit");
    const previousUnitLabel = participantCardUnit?.textContent.trim();
    const previousYearLabel = participantCardLabel?.textContent.trim();
    const participantCardUnitDisplay = participantCardUnit?.closest(".participant-card-unit");
    if (participantCardUnitDisplay) {
        participantCardUnitDisplay.hidden = false;
    }
    if (participantCardLabel) {
        participantCardLabel.textContent = selectedYear
            ? `JUMLAH PESERTA PROGRAM (${selectedYear})`
            : "JUMLAH PESERTA PROGRAM";
        if (
            animateYearChange &&
            previousYearLabel &&
            previousYearLabel !== participantCardLabel.textContent.trim()
        ) {
            animateDashboardStatCardLabel(
                participantCardLabel,
                "participant-card-unit-enter"
            );
        }
    }
    if (participantCardUnit) {
        participantCardUnit.textContent = selectedUnit;
    }
    if (!dashboardRowsLoaded) return;

    let participantCount = 0;
    let multiProgramCount = 0;
    participantRows.forEach(row => {
        const units = String(row[5] ?? "")
            .split(",")
            .map(unit => unit.trim())
            .filter(Boolean);
        const matchesUnit = !selectedParticipantUnit
            || (selectedParticipantUnit === "__NO_UNIT__"
                ? units.length === 0
                : units.includes(selectedParticipantUnit));
        if (!matchesUnit) return;
        if (!participantMatchesYearFilter(row)) return;

        const programs = [...new Set(
            String(row[4] ?? "")
                .split(",")
                .map(program => program.trim())
                .filter(program => program && participantMatchesYearFilter(row, program))
        )];
        if (
            selectedParticipantYear &&
            selectedParticipantUnit !== "ULK" &&
            !programs.length
        ) return;

        participantCount += 1;
        if (programs.length > 1) multiProgramCount += 1;
    });

    if (participantCardUnitDisplay) {
        participantCardUnitDisplay.hidden = participantCount === 0;
    }
    if (
        animateUnitChange &&
        participantCount > 0 &&
        participantCardUnit &&
        previousUnitLabel !== selectedUnit
    ) {
        animateDashboardStatCardLabel(
            participantCardUnit,
            "participant-card-unit-enter"
        );
    }

    if (totalParticipants) {
        const value = participantCount.toLocaleString();
        if (animate) {
            animateDashboardStatNumber(totalParticipants, value);
        } else {
            const previousFrame = statNumberAnimationFrames.get(totalParticipants);
            if (previousFrame !== undefined) {
                window.cancelAnimationFrame(previousFrame);
                statNumberAnimationFrames.delete(totalParticipants);
            }
            totalParticipants.textContent = value;
            totalParticipants.removeAttribute("aria-label");
        }
    }
    if (multiProgramParticipants) {
        const value = multiProgramCount.toLocaleString();
        if (animate) {
            animateDashboardStatNumber(multiProgramParticipants, value);
        } else {
            const previousFrame = statNumberAnimationFrames.get(multiProgramParticipants);
            if (previousFrame !== undefined) {
                window.cancelAnimationFrame(previousFrame);
                statNumberAnimationFrames.delete(multiProgramParticipants);
            }
            multiProgramParticipants.textContent = value;
            multiProgramParticipants.removeAttribute("aria-label");
        }
    }
}

function animateDashboardStatCardLabel(element, className) {
    element.classList.remove(className);
    void element.offsetWidth;
    element.classList.add(className);
    element.addEventListener("animationend", event => {
        if (event.target === element) {
            element.classList.remove(className);
        }
    }, { once: true });
}

function updateRecipientCardPic() {
    const recipientCardPic = document.getElementById("recipientCardPic");
    if (!recipientCardPic) return;

    const selectedLabel = picSelect?.selectedOptions[0]?.textContent.trim() || "Semua";
    const nextLabel = selectedLabel === "Semua" ? "" : selectedLabel;
    if (recipientCardPic.textContent === nextLabel) return;

    recipientCardPic.textContent = nextLabel;
    if (nextLabel) {
        animateDashboardStatCardLabel(
            recipientCardPic,
            "recipient-card-pic-enter"
        );
    }
}

function arrangeDashboard() {
    const dashboardContent =
        document.querySelector(".dashboard-content");

    if (!dashboardContent || !statsSection) {
        return;
    }

    const dashboardTitle = dashboardContent.querySelector(".bpa-upp-dashboard-title");
    const chartsSection = dashboardContent.querySelector("#chartsSection");
    if (dashboardTitle && chartsSection) {
        chartsSection.before(statsSection);
        return;
    }
    if (dashboardTitle) {
        dashboardTitle.after(statsSection);
    } else {
        dashboardContent.prepend(statsSection);
    }
}

function setupDashboardStatCards() {
    document.querySelectorAll(".stat-card[data-dashboard-mode]").forEach(card => {
        if (card.dataset.clickBound === "true") {
            return;
        }

        card.dataset.clickBound = "true";
        const activate = () => {
            const mode = card.dataset.dashboardMode;
            if (mode === "recipients" || mode === "participants") {
                setDashboardMode(mode, true);
            }
        };

        card.addEventListener("click", activate);
        card.addEventListener("keydown", event => {
            if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                activate();
            }
        });
    });
}

function animateUppModeHeaderAndControls(root) {
    const title = root.querySelector(".bpa-upp-dashboard-title");
    const controls = [...root.querySelectorAll(
        ".bpa-upp-dashboard-actions > .bpa-admin-action, " +
        ".bpa-upp-participant-filters > .bpa-admin-action"
    )]
        .filter(control => control.getClientRects().length > 0);

    const targets = [
        ...(title ? [[title, "bpa-upp-mode-title-enter", 0]] : []),
        ...controls.map((control, index) => [
            control,
            "bpa-upp-mode-control-enter",
            index * 70
        ])
    ];
    targets.forEach(([element, className, delay]) => {
        animateUppModeControl(element, delay, className);
    });
}

function animateUppModeControl(element, delay = 0, className = "bpa-upp-mode-control-enter") {
    if (!element || !element.getClientRects().length) return;

    element.classList.remove(className);
    element.style.setProperty("--bpa-upp-mode-enter-delay", `${delay}ms`);
    void element.offsetWidth;
    element.classList.add(className);

    let timeoutId;
    const cleanup = () => {
        element.classList.remove(className);
        element.style.removeProperty("--bpa-upp-mode-enter-delay");
        element.removeEventListener("animationend", finishAnimation);
        window.clearTimeout(timeoutId);
    };
    const finishAnimation = event => {
        if (event.target === element && event.animationName === "bpa-upp-fade-in-up") {
            cleanup();
        }
    };

    element.addEventListener("animationend", finishAnimation);
    timeoutId = window.setTimeout(cleanup, delay + 700);
}

function setDashboardMode(
    mode,
    animateEntrance = true,
    animateParticipantStats = false,
    updateChartsNow = true
) {
    const previousMode = dashboardMode;
    if (previousMode !== mode) {
        participantProgramDrilldown = null;
    }
    dashboardMode = mode;
    const isParticipants = mode === "participants";
    const recordsOverviewSection = document.getElementById("recordsOverviewSection");
    if (!dashboardRowsLoaded && recordsOverviewSection) {
        recordsOverviewSection.style.display = isParticipants ? "none" : "";
    }
    if (isParticipants) {
        updateParticipantFilterStatCards(animateParticipantStats);
    }
    const dashboardContentTitle = document.getElementById("dashboardDataTitle");
    const dashboardContentDescription = document.getElementById("dashboardDataDescription");
    const analysisTitle = document.getElementById("datasetAnalysisTitle");
    const noDataTitle = document.getElementById("dashboardNoDataTitle");
    const noDataMessage = document.getElementById("dashboardNoDataMessage");
    const recordsTitle = document.getElementById("dashboardRecordsTitle");
    const recordsDescription = document.getElementById("dashboardRecordsDescription");
    const picControl = document.querySelector(".pic-control");
    const unitControl = document.querySelector(".bpa-upp-unit-action");
    const yearControl = document.getElementById("participantYearSelect")
        ?.closest(".bpa-upp-year-action");
    const programYearControl = document.querySelector(".bpa-upp-program-year-control");
    const activeDashboardPage = document.querySelector(
        ".bpa-unit-dashboard-page:not([hidden])"
    )?.dataset.bpaUnitDashboardPage;
    const uppStackedCharts = isUppStackedChartsEnabled();
    const showingUppRecipients = Boolean(
        uppStackedCharts &&
        document.querySelector(
            '.bpa-unit-dashboard-page--participants[data-upp-chart-view="penerima"]'
        )
    );
    const pieCenterLabel = document.getElementById("pieCenterLabel");
    const dashboardLegendTitle = document.getElementById("dashboardLegendTitle");

    if (dashboardLegendTitle) {
        dashboardLegendTitle.textContent = isParticipants ? "PROGRAM" : "STATUS";
        if (
            previousMode !== mode &&
            !document.querySelector(".bpa-shell-page.dashboard-page.bpa-upp-dashboard-preloading")
        ) {
            dashboardLegendTitle.classList.remove("dashboard-legend-content-enter");
            void dashboardLegendTitle.offsetWidth;
            dashboardLegendTitle.classList.add("dashboard-legend-content-enter");
            dashboardLegendTitle.addEventListener("animationend", () => {
                dashboardLegendTitle.classList.remove("dashboard-legend-content-enter");
            }, { once: true });
        }
    }

    document.querySelectorAll(".stat-card[data-dashboard-mode]").forEach(card => {
        const selected = card.dataset.dashboardMode === mode;
        if (card.dataset.dashboardMode !== "unchanged") {
            card.classList.toggle("is-selected", selected);
            card.setAttribute("aria-pressed", String(selected));
        }
    });

    if (dashboardContentTitle) {
        dashboardContentTitle.textContent = uppStackedCharts
            ? "Carta Peserta & Penerima"
            : isParticipants
            ? "Peserta Program"
            : "Penerima Bantuan";
    }
    if (dashboardContentDescription) {
        dashboardContentDescription.textContent = uppStackedCharts
            ? "Data gabungan peserta program dan penerima bantuan"
            : isParticipants
            ? "Data gabungan semua peserta program"
            : "Data gabungan semua penerima bantuan";
    }
    if (analysisTitle) {
        analysisTitle.textContent = isParticipants
            ? "Analisis Peserta Program"
            : "Analisis Penerima Bantuan";
    }
    if (noDataTitle) {
        noDataTitle.textContent = isParticipants
            ? "Tiada data peserta program"
            : "Tiada data penerima bantuan";
    }
    if (noDataMessage) {
        noDataMessage.textContent = isParticipants
            ? "Tiada data peserta program untuk dipaparkan."
            : "Tiada data penerima bantuan untuk dipaparkan.";
    }
    if (recordsTitle) {
        recordsTitle.textContent = isParticipants
            ? "Rekod Peserta Program"
            : "Rekod Penerima Bantuan";
    }
    if (recordsDescription) {
        recordsDescription.textContent = isParticipants
            ? "Lihat, cari dan susun rekod peserta program"
            : "Lihat, cari dan susun rekod penerima bantuan";
    }
    if (tableSearch) {
        tableSearch.placeholder = isParticipants
            ? "Cari peserta program..."
            : "Cari penerima bantuan...";
    }
    if (picControl) {
        const showPicFilter = uppStackedCharts
            ? activeDashboardPage === "peserta"
            : !isParticipants;
        picControl.style.display = showPicFilter ? "" : "none";
        const picAction = picControl.closest(".bpa-upp-pic-action");
        if (picAction) {
            picAction.style.display = showPicFilter ? "" : "none";
        }
    }
    if (unitControl) {
        unitControl.style.display = uppStackedCharts
            ? activeDashboardPage === "peserta" ? "" : "none"
            : isParticipants && !showingUppRecipients ? "" : "none";
    }
    if (yearControl) {
        yearControl.style.display = isParticipants ? "" : "none";
    }
    if (programYearControl) {
        programYearControl.hidden = activeDashboardPage !== "program";
    }
    const unitSelect = document.getElementById("participantUnitSelect");
    if (unitSelect) {
        unitSelect.value = selectedParticipantUnit;
    }
    const yearSelect = document.getElementById("participantYearSelect");
    if (yearSelect) {
        yearSelect.value = selectedParticipantYear;
    }
    if (animateEntrance && previousMode !== mode) {
        const root = document.querySelector(".bpa-shell-page.dashboard-page");
        if (root) animateUppModeHeaderAndControls(root);
    }
    const showParticipantCharts = uppStackedCharts || isParticipants;
    if (pieCenterLabel) {
        pieCenterLabel.textContent = showParticipantCharts
            ? "Penyertaan Program"
            : "Penerima Bantuan";
    }

    const pieChartTitle = document.getElementById("pieChartTitle");
    const pieChartDescription = document.getElementById("pieChartDescription");
    const barChartTitle = document.getElementById("barChartTitle");
    const barChartDescription = document.getElementById("barChartDescription");
    if (pieChartTitle) {
        pieChartTitle.textContent = showParticipantCharts
            ? "Taburan Program Peserta"
            : "Taburan Status Penerima Bantuan";
    }
    if (pieChartDescription) {
        pieChartDescription.textContent = showParticipantCharts
            ? "Peratus dan jumlah penyertaan bagi setiap program."
            : "Peratus dan jumlah penerima bagi setiap status.";
    }
    if (barChartTitle) {
        barChartTitle.textContent = showParticipantCharts
            ? "Bilangan Peserta Mengikut Program"
            : "Bilangan Penerima Mengikut Status";
    }
    if (barChartDescription) {
        barChartDescription.textContent = showParticipantCharts
            ? "Program dengan nama yang sama digabungkan. Pilih program untuk melihat pecahan mengikut tahun."
            : "Jumlah penerima bantuan dalam setiap kategori status.";
    }
    if (previousMode !== mode && !shouldSkipDashboardChartHeaderTransition()) {
        window.requestAnimationFrame(() => {
            animateDashboardChartHeaders();
        });
    }

    if (!dashboardRowsLoaded) {
        return;
    }

    currentHeaders = isParticipants
        ? ["NAMA", "KAD PENGENALAN", "KATEGORI", "JUMLAH PROGRAM", "PROGRAM"]
        : ["NAMA", "KAD PENGENALAN", "TELEFON", "EMAIL", "STATUS", "CATATAN", "PIC"];
    currentRows = isParticipants ? participantRows : recipientRows;
    currentDataset = {
        id: `combined-${mode}`,
        name: isParticipants ? "Peserta Program" : "Penerima Bantuan"
    };
    selectedPIC = "";
    currentPage = 1;
    sortColumn = -1;
    sortDirection = "asc";
    if (picSelect) {
        picSelect.value = "";
    }
    if (tableSearch) {
        tableSearch.value = "";
    }

    populatePICFilter();
    filteredRows = [...currentRows];
    renderTable();
    renderAnalysis();
    if (updateChartsNow) {
        updateCharts(animateEntrance, true);
    }
    syncUnitParticipantEmptyState();
}

window.setDashboardMode = setDashboardMode;

function getHeaders() {
    if (currentHeaders.length) {
        return currentHeaders;
    }

    const columnCount = currentRows.reduce(
        (count, row) => Math.max(count, row.length),
        0
    );

    return Array.from(
        { length: columnCount },
        (_, index) => `Column ${index + 1}`
    );
}

function normalizeFilterValue(value) {
    const text = String(value ?? "").trim();

    return text === "(Kosong)"
        ? "__EMPTY__"
        : text;
}

function getDatasetViewerUrl(datasetId, filters) {
    const params = new URLSearchParams();

    Object.entries(filters).forEach(
        ([column, value]) => {
            if (
                column &&
                value !== undefined &&
                value !== null
            ) {
                params.set(
                    column,
                    normalizeFilterValue(value)
                );
            }
        }
    );

    const query = params.toString();

    const detailParams = new URLSearchParams(query);
    detailParams.set("id", datasetId);

    return `/set-data?${detailParams.toString()}`;
}

function openChartFilter(columnIndex, value) {
    if (
        columnIndex === undefined ||
        columnIndex === null
    ) {
        return;
    }

    if (
        value === undefined ||
        value === null
    ) {
        return;
    }

    const headers = getHeaders();

    const clickedColumn =
        headers[columnIndex];

    if (!clickedColumn) {
        return;
    }

    const filters = {};

    const normalizedColumn =
        String(clickedColumn)
            .trim()
            .toLowerCase();

    const clickedValue =
        normalizeFilterValue(value);

    const normalizedFilterColumn =
        normalizedColumn === "status"
            ? "status"
            : normalizedColumn === "pic"
                ? "pic"
                : normalizedColumn === "program"
                    ? "program"
                : "";

    if (!normalizedFilterColumn) {
        return;
    }

    filters[normalizedFilterColumn] = clickedValue;

    if (
        selectedPIC &&
        normalizedColumn !== "pic"
    ) {
        filters.pic = selectedPIC;
    }

    const params = new URLSearchParams();

    Object.entries(filters).forEach(([column, filterValue]) => {
        if (filterValue !== undefined && filterValue !== null) {
            params.set(column, filterValue);
        }
    });

    const isParticipantView = dashboardMode === "participants";
    if (!isParticipantView) params.set("view", "recipients");
    const query = params.toString();
    const destination = isParticipantView ? "/peserta-program" : "/penerima-bantuan";
    const url = `${destination}${query ? `?${query}` : ""}`;

    window.dispatchEvent(
        new CustomEvent("app:navigate", {
            detail: {
                url
            }
        })
    );
}

function handleChartEntrySelection(entry, columnIndex) {
    const value = entry?.[0];
    if (value === undefined) {
        return;
    }

    if (dashboardMode === "participants") {
        if (!participantProgramDrilldown) {
            participantProgramDrilldown = {
                key: entry[2],
                label: value,
                programFilter: entry[3] || value
            };
            window.requestAnimationFrame(() => updateCharts(false, true));
        } else if (selectedParticipantUnit === "ULK") {
            openUlkProgramBatchFilter(
                participantProgramDrilldown.programFilter,
                entry[3]
            );
        } else {
            openChartFilter(columnIndex, entry[3]);
        }
    } else {
        openChartFilter(columnIndex, value);
    }
}

function isUppStackedChartsEnabled() {
    return Boolean(
        document.querySelector(".bpa-shell-page.dashboard-page #uppRecipientChartsSection")
    );
}

function populatePICFilter() {
    picSelect = picSelect || document.getElementById("picSelect");
    if (!picSelect) {
        return;
    }

    picSelect.innerHTML = "";

    const allOption =
        document.createElement("option");

    allOption.value = "";
    allOption.textContent = "Semua";

    picSelect.appendChild(allOption);

    const useUppRecipientRows = isUppStackedChartsEnabled();
    const headers = getHeaders();
    const picIndex = useUppRecipientRows
        ? 6
        : headers.findIndex(
            header => String(header).trim().toLowerCase() === "pic"
        );

    if (picIndex === -1) {
        picSelect.disabled = true;
        selectedPIC = "";
        updateRecipientCardPic();
        return;
    }

    const picValues = new Set();
    const rows = useUppRecipientRows ? recipientRows : currentRows;
    rows.forEach(row => {
        const value =
            String(
                row[picIndex] ?? ""
            ).trim();

        if (value) {
            picValues.add(value);
        }
    });

    [...picValues]
        .sort((a, b) =>
            a.localeCompare(b)
        )
        .forEach(pic => {
            const option =
                document.createElement("option");

            option.value = pic;
            option.textContent = pic;

            picSelect.appendChild(option);
        });

    picSelect.disabled = false;

    if (
        selectedPIC &&
        picValues.has(selectedPIC)
    ) {
        picSelect.value =
            selectedPIC;
    } else {
        selectedPIC = "";
        picSelect.value = "";
    }
    updateRecipientCardPic();
}

function getPICFilteredRows() {
    const headers = getHeaders();

    const picIndex =
        headers.findIndex(
            header =>
                String(header)
                    .trim()
                    .toLowerCase() === "pic"
        );

    if (picIndex === -1 || !selectedPIC) {
        return [...currentRows];
    }

    return currentRows.filter(
        row =>
            selectedPIC === "__NO_PIC__"
                ? !String(row[picIndex] ?? "").trim()
                : String(row[picIndex] ?? "").trim() === selectedPIC
    );
}

function getSearchFilteredRows() {
    let rows =
        getPICFilteredRows();

    const search =
        tableSearch
            ? tableSearch.value
                .toLowerCase()
                .trim()
            : "";

    if (!search) {
        return rows;
    }

    return rows.filter(row =>
        row.some(value =>
            String(value ?? "")
                .toLowerCase()
                .includes(search)
        )
    );
}

function updateRecipientStatCards() {
    if (dashboardMode !== "recipients" || !dashboardRowsLoaded) return;

    const rows = getPICFilteredRows();
    const contactedCount = rows.filter(row => String(row[4] ?? "").trim()).length;
    const values = [
        [totalRecipients, rows.length],
        [contactedRecipients, contactedCount],
        [uncontactedRecipients, rows.length - contactedCount]
    ];

    values.forEach(([element, value]) => {
        if (!element) return;
        const target = value.toLocaleString();
        if (
            element.getAttribute("aria-label") === target ||
            (element.textContent.trim() === target && !statNumberAnimationFrames.has(element))
        ) {
            return;
        }
        animateDashboardStatNumber(element, target);
    });
}

function applyFilters(animateChartDataInPlace = false) {
    updateRecipientCardPic();
    updateRecipientStatCards();
    filteredRows =
        getSearchFilteredRows();

    currentPage = 1;

    renderTable();
    renderAnalysis();
    updateCharts(false, animateChartDataInPlace);
}

function renderTable() {
    dataTableHead.innerHTML = "";
    dataTableBody.innerHTML = "";

    const headers = getHeaders();
    const tableContainer = document.getElementById("recipientTableContainer");
    const tableFooter = paginationInfo?.closest(".table-footer");
    const analysisSection = document.getElementById("datasetAnalysisSection");
    const chartsSection = document.getElementById("chartsSection");
    const recordsSection = document.getElementById("datasetRecordsSection");
    const hasRecipientData = currentRows.length > 0;

    if (recipientNoData) {
        recipientNoData.style.display = hasRecipientData ? "none" : "block";
    }
    [analysisSection, chartsSection, recordsSection].forEach(section => {
        if (section) {
            section.style.display = hasRecipientData ? "" : "none";
        }
    });
    if (tableContainer) {
        tableContainer.style.display = hasRecipientData ? "" : "none";
    }
    if (tableFooter) {
        tableFooter.style.display = hasRecipientData ? "" : "none";
    }

    if (!headers.length) {
        paginationInfo.textContent =
            "0 rekod";

        paginationButtons.innerHTML = "";

        return;
    }

    const headerRow =
        document.createElement("tr");

    headers.forEach(
        (header, index) => {
            const th =
                document.createElement("th");

            th.textContent =
                header ||
                `Column ${index + 1}`;

            const indicator =
                document.createElement(
                    "span"
                );

            indicator.className =
                "sort-indicator";

            if (
                sortColumn === index
            ) {
                indicator.textContent =
                    sortDirection === "asc"
                        ? " ▲"
                        : " ▼";
            }

            th.appendChild(
                indicator
            );

            th.addEventListener(
                "click",
                () => {
                    sortTable(index);
                }
            );

            headerRow.appendChild(th);
        }
    );

    dataTableHead.appendChild(
        headerRow
    );

    const total =
        filteredRows.length;

    const totalPages =
        Math.max(
            Math.ceil(
                total / pageSize
            ),
            1
        );

    if (
        currentPage >
        totalPages
    ) {
        currentPage =
            totalPages;
    }

    const start =
        (currentPage - 1) *
        pageSize;

    const end =
        Math.min(
            start + pageSize,
            total
        );

    filteredRows
        .slice(start, end)
        .forEach(row => {
            const tr =
                document.createElement(
                    "tr"
                );

            headers.forEach(
                (_, index) => {
                    const td =
                        document.createElement(
                            "td"
                        );

                    td.textContent =
                        row[index] ?? "";

                    tr.appendChild(td);
                }
            );

            dataTableBody.appendChild(
                tr
            );
        });

    paginationInfo.textContent =
        total
            ? `Memaparkan ${(
                start + 1
            ).toLocaleString()}–${end.toLocaleString()} daripada ${total.toLocaleString()} rekod`
            : "0 rekod";

    renderPagination(
        totalPages
    );
}

function sortTable(column) {
    if (
        sortColumn === column
    ) {
        sortDirection =
            sortDirection === "asc"
                ? "desc"
                : "asc";
    } else {
        sortColumn = column;
        sortDirection = "asc";
    }

    filteredRows.sort(
        (a, b) => {
            const valueA =
                String(
                    a[column] ?? ""
                )
                    .trim()
                    .toLowerCase();

            const valueB =
                String(
                    b[column] ?? ""
                )
                    .trim()
                    .toLowerCase();

            const numberA =
                Number(
                    valueA.replace(
                        /,/g,
                        ""
                    )
                );

            const numberB =
                Number(
                    valueB.replace(
                        /,/g,
                        ""
                    )
                );

            let comparison;

            if (
                valueA !== "" &&
                valueB !== "" &&
                Number.isFinite(
                    numberA
                ) &&
                Number.isFinite(
                    numberB
                )
            ) {
                comparison =
                    numberA -
                    numberB;
            } else {
                comparison =
                    valueA.localeCompare(
                        valueB
                    );
            }

            return sortDirection ===
                "asc"
                ? comparison
                : -comparison;
        }
    );

    currentPage = 1;

    renderTable();
}

function renderPagination(totalPages) {
    paginationButtons.innerHTML = "";

    if (totalPages <= 1) {
        return;
    }

    const previous =
        document.createElement(
            "button"
        );

    previous.className =
        "btn btn-sm btn-outline-secondary";

    previous.textContent = "‹";

    previous.disabled =
        currentPage === 1;

    previous.addEventListener(
        "click",
        () => {
            if (
                currentPage > 1
            ) {
                currentPage--;
                renderTable();
            }
        }
    );

    paginationButtons.appendChild(
        previous
    );

    const maxButtons = 7;

    let startPage =
        Math.max(
            1,
            currentPage -
                Math.floor(
                    maxButtons / 2
                )
        );

    let endPage =
        Math.min(
            totalPages,
            startPage +
                maxButtons -
                1
        );

    if (
        endPage -
            startPage +
            1 <
        maxButtons
    ) {
        startPage =
            Math.max(
                1,
                endPage -
                    maxButtons +
                    1
            );
    }

    for (
        let page = startPage;
        page <= endPage;
        page++
    ) {
        const button =
            document.createElement(
                "button"
            );

        button.className =
            page === currentPage
                ? "btn btn-sm btn-primary"
                : "btn btn-sm btn-outline-secondary";

        button.textContent =
            page;

        button.addEventListener(
            "click",
            () => {
                currentPage =
                    page;

                renderTable();
            }
        );

        paginationButtons.appendChild(
            button
        );
    }

    const next =
        document.createElement(
            "button"
        );

    next.className =
        "btn btn-sm btn-outline-secondary";

    next.textContent = "›";

    next.disabled =
        currentPage ===
        totalPages;

    next.addEventListener(
        "click",
        () => {
            if (
                currentPage <
                totalPages
            ) {
                currentPage++;
                renderTable();
            }
        }
    );

    paginationButtons.appendChild(
        next
    );
}

function mapParticipantDashboardRows(participants) {
    return participants.map(participant => [
        participant.nama || "",
        participant.kadPengenalan || "",
        participant.ketegori || participant.kategori || "",
        Number(participant.jumlahProgram) || 0,
        Array.isArray(participant.programs)
            ? participant.programs.join(", ")
            : String(participant.programs || ""),
        participant.unit || ""
    ]);
}

function filterUlkParticipantRecords(participants) {
    return participants.filter(participant =>
        String(participant.unit ?? "")
            .split(",")
            .some(unit => unit.trim().toLocaleUpperCase() === "ULK")
    );
}

function getUlkParticipantStartYear(participant) {
    const value = String(participant.ulkTarikhMula ?? "").trim();
    let year;
    let month;
    let day;
    let match = value.match(/^(\d{1,2})[/-](\d{1,2})[/-]((?:19|20|21)\d{2})$/);
    if (match) {
        day = Number(match[1]);
        month = Number(match[2]);
        year = Number(match[3]);
    } else {
        match = value.match(/^((?:19|20|21)\d{2})-(\d{1,2})-(\d{1,2})$/);
        if (!match) return "";
        year = Number(match[1]);
        month = Number(match[2]);
        day = Number(match[3]);
    }

    const date = new Date(Date.UTC(year, month - 1, day));
    if (
        date.getUTCFullYear() !== year ||
        date.getUTCMonth() !== month - 1 ||
        date.getUTCDate() !== day
    ) {
        return "";
    }
    return String(year);
}

function setUlkParticipantRecords(participants) {
    ulkParticipantRecords = filterUlkParticipantRecords(participants);
    ulkParticipantStartYearByIdentity = new Map();
    ulkParticipantBatchByIdentity = new Map();
    ulkParticipantRecords.forEach(participant => {
        const identity = String(participant.kadPengenalan ?? "").trim();
        const year = getUlkParticipantStartYear(participant);
        const batch = String(participant.ulkBatch ?? "").trim();
        if (identity && year) {
            ulkParticipantStartYearByIdentity.set(identity, year);
        }
        if (identity) {
            ulkParticipantBatchByIdentity.set(identity, batch);
        }
    });
}

function cacheUppParticipantDashboardRows() {
    uppParticipantDashboardRowsCache = {
        rows: participantRows,
        ulkRecords: ulkParticipantRecords,
        startYearByIdentity: ulkParticipantStartYearByIdentity,
        batchByIdentity: ulkParticipantBatchByIdentity,
        cachedAt: Date.now()
    };
}

function restoreUppParticipantDashboardRows(cache) {
    participantRows = cache.rows;
    ulkParticipantRecords = cache.ulkRecords;
    ulkParticipantStartYearByIdentity = cache.startYearByIdentity;
    ulkParticipantBatchByIdentity = cache.batchByIdentity;
    participantRowsLoaded = true;
    participantRowsVersion += 1;
}

function getParticipantRowStartYear(row) {
    return ulkParticipantStartYearByIdentity.get(
        String(row[1] ?? "").trim()
    ) || "";
}

function getUlkParticipantBatch(identity) {
    return ulkParticipantBatchByIdentity.get(String(identity ?? "").trim()) || "";
}

function participantMatchesYearFilter(row, program) {
    if (!selectedParticipantYear) return true;
    if (selectedParticipantUnit === "ULK") {
        return getParticipantRowStartYear(row) === selectedParticipantYear;
    }
    if (program === undefined) {
        return String(row[4] ?? "")
            .split(",")
            .some(value => getProgramYear(value.trim()) === selectedParticipantYear);
    }
    return getProgramYear(program) === selectedParticipantYear;
}

async function loadCombinedRecipientData(
    animateCharts = false,
    skipChartUpdate = false,
    participantOnly = false
) {
    try {
        const uppProfile = participantOnly
            ? window.__bpaUppDataProfile || {}
            : null;
        if (uppProfile) {
            uppProfile.combinedLoadStart = performance.now();
            window.__bpaUppDataProfile = uppProfile;
        }
        const uppProfileMark = name => {
            if (!uppProfile) return;
            uppProfile.subphases = uppProfile.subphases || {};
            uppProfile.subphases[name] = performance.now();
            window.__bpaUppDataProfile = uppProfile;
        };
        const cachedUppParticipantRows =
            participantOnly &&
            !participantRowsLoaded &&
            uppParticipantDashboardRowsCache &&
            Date.now() - uppParticipantDashboardRowsCache.cachedAt <
                UPP_PARTICIPANT_DASHBOARD_CACHE_TTL_MS
                ? uppParticipantDashboardRowsCache
                : null;
        const uppPreloadedParticipants =
            participantOnly
                ? unitParticipantRowsCache.get("UPP")
                : null;
        const uppParticipantPreloadPromise =
            participantOnly
                ? unitParticipantRowsPromises.get("UPP")
                : null;
        const recipientRequest = participantOnly
            ? Promise.resolve(null)
            : fetch("/api/penerima-bantuan", { cache: "no-store" });
        const participantRequest = participantRowsLoaded ||
            cachedUppParticipantRows ||
            uppPreloadedParticipants ||
            uppParticipantPreloadPromise
            ? Promise.resolve(null)
            : fetch("/api/peserta-program", { cache: "no-store" });
        updateParticipantFilterStatCards(false);
        if (participantOnly) {
            currentUserUnit = "UPP";
            selectedParticipantUnit = "UPP";
        } else {
            const currentUserResponse = await fetch("/api/auth/me", { cache: "no-store" });
            if (!currentUserResponse.ok) {
                throw new Error("Gagal memuatkan maklumat pengguna dashboard.");
            }
            const currentUserPayload = await currentUserResponse.json();
            currentUserUnit = String(currentUserPayload.unit ?? "").trim().toUpperCase();
        }

        if (!participantOnly && !participantUnitDefaultInitialized && currentUserUnit) {
            selectedParticipantUnit = currentUserUnit;
        }
        updateParticipantFilterStatCards(false);

        const [recipientResponse, participantResponse, participantPreload] = await Promise.all([
            recipientRequest,
            participantRequest,
            uppParticipantPreloadPromise || Promise.resolve(null)
        ]);
        uppProfileMark("requests_complete");
        if (
            (recipientResponse && !recipientResponse.ok) ||
            (participantResponse && !participantResponse.ok)
        ) {
            throw new Error("Gagal memuatkan data dashboard.");
        }

        const recipientPayload = recipientResponse
            ? await recipientResponse.json()
            : null;
        const participantPayload = participantPreload
            ? { participants: participantPreload }
            : uppPreloadedParticipants
            ? { participants: uppPreloadedParticipants }
            : participantResponse
            ? await participantResponse.json()
            : null;
        const recipients = recipientPayload?.recipients || [];
        const participants = participantPayload?.participants || [];
        const contactedRecipientTotal = recipients.filter(recipient =>
            String(recipient.status ?? "").trim()
        ).length;
        const uncontactedRecipientTotal = recipients.length - contactedRecipientTotal;

        if (recipientPayload) {
            recipientRows = recipients.map(recipient => [
                recipient.nama || "",
                recipient.kadPengenalan || "",
                recipient.telefon || "",
                recipient.email || "",
                recipient.status || "",
                recipient.catatan || "",
                recipient.pic || "",
                recipient.statusPekerjaan || ""
            ]);
            recipientRowsLoaded = true;
        }
        if (participantPayload) {
            participantRows = mapParticipantDashboardRows(participants);
            setUlkParticipantRecords(participants);
            participantRowsLoaded = true;
            participantRowsVersion += 1;
            cacheUppParticipantDashboardRows();
        } else if (cachedUppParticipantRows) {
            restoreUppParticipantDashboardRows(cachedUppParticipantRows);
        }
        uppProfileMark("rows_restored");
        populateParticipantUnitOptions();
        populateParticipantYearOptions();
        dashboardRowsLoaded = true;
        sortColumn = -1;
        sortDirection = "asc";

        if (totalRecipients) {
            const value = recipients.length.toLocaleString();
            if (animateCharts) {
                animateDashboardStatNumber(totalRecipients, value);
            } else {
                totalRecipients.textContent = value;
            }
        }
        if (contactedRecipients) {
            const value = contactedRecipientTotal.toLocaleString();
            if (animateCharts) {
                animateDashboardStatNumber(contactedRecipients, value);
            } else {
                contactedRecipients.textContent = value;
            }
        }
        if (uncontactedRecipients) {
            const value = uncontactedRecipientTotal.toLocaleString();
            if (animateCharts) {
                animateDashboardStatNumber(uncontactedRecipients, value);
            } else {
                uncontactedRecipients.textContent = value;
            }
        }
        updateParticipantFilterStatCards(animateCharts);
        updateDashboardClock();
        uppProfileMark("filters_prepared");

        document.querySelector(".dashboard-page")?.classList.remove(
            "dashboard-data-pending"
        );
        setDashboardMode(dashboardMode, animateCharts, animateCharts, !skipChartUpdate);
        uppProfileMark("mode_and_participant_charts_complete");
        updateUppRecipientDashboardCharts();
        uppProfileMark("upp_recipient_charts_complete");
        renderUlkParticipantCharts();
        uppProfileMark("ulk_charts_complete");
        if (uppProfile) {
            uppProfile.combinedLoadComplete = performance.now();
            uppProfile.combinedLoadDuration =
                uppProfile.combinedLoadComplete - uppProfile.combinedLoadStart;
        }
        return true;
    } catch (error) {
        [
            totalRecipients,
            totalParticipants,
            contactedRecipients,
            uncontactedRecipients,
            multiProgramParticipants
        ].forEach(stopDashboardStatNumberJumble);
        console.error("Dashboard loading error:", error);
        document.querySelectorAll(".dashboard-data-pending .dashboard-loading-state").forEach(
            state => {
                state.textContent = "Gagal memuatkan data. Sila muat semula halaman untuk mencuba lagi.";
                state.classList.add("dashboard-loading-error");
            }
        );
        alert(error.message);
        return false;
    }
}

async function loadDatasets() {
    try {
        const response =
            await fetch(
                "/api/datasets"
            );

        if (!response.ok) {
            throw new Error(
                "Unable to load datasets."
            );
        }

        const payload =
            await response.json();

        datasets =
            Array.isArray(payload)
                ? payload
                : payload.datasets ||
                  payload.data ||
                  [];

        totalDatasets.textContent =
            datasets.length.toLocaleString();

        updateDatabaseSize();

        datasetSelect.innerHTML =
            "";

        if (!datasets.length) {
            datasetSelect.innerHTML =
                '<option value="">Tiada set data tersedia</option>';

            showNoDataset();

            return;
        }

        datasets.forEach(
            dataset => {
                const option =
                    document.createElement(
                        "option"
                    );

                option.value =
                    dataset.id;

                option.textContent =
                    `${dataset.name} (${Number(
                        dataset.row_count ||
                        0
                    ).toLocaleString()} baris)`;

                datasetSelect.appendChild(
                    option
                );
            }
        );

        await loadDataset(
            datasets[0].id
        );
    } catch (error) {
        console.error(
            "Dataset loading error:",
            error
        );

        alert(
            error.message
        );
    }
}

async function loadDataset(id) {
    if (!id) {
        showNoDataset();
        return;
    }

    try {
        datasetSelect.disabled =
            true;

        const response =
            await fetch(
                `/api/datasets/${encodeURIComponent(
                    id
                )}`
            );

        const result =
            await response.json();

        if (!response.ok) {
            throw new Error(
                result.error ||
                "Unable to load dataset."
            );
        }

        currentDataset =
            result.dataset ||
            result.data ||
            result;

        parseCSV(
            currentDataset.csv ||
            ""
        );

        selectedPIC = "";
        currentPage = 1;
        sortColumn = -1;
        sortDirection = "asc";

        if (tableSearch) {
            tableSearch.value = "";
        }

        populatePICFilter();
        populateChartColumnSelectors();

        filteredRows =
            [...currentRows];

        totalRecords.textContent =
            currentRows.length.toLocaleString();

        renderTable();
        renderAnalysis();
        updateCharts();
    } catch (error) {
        console.error(
            "Dataset error:",
            error
        );

        alert(
            error.message
        );
    } finally {
        datasetSelect.disabled =
            false;
    }
}

function parseCSV(csv) {
    currentRows = [];
    currentHeaders = [];

    if (!csv) {
        return;
    }

    const rows = [];

    let row = [];
    let value = "";
    let insideQuotes = false;

    for (
        let i = 0;
        i < csv.length;
        i++
    ) {
        const char = csv[i];
        const next = csv[i + 1];

        if (char === '"') {
            if (
                insideQuotes &&
                next === '"'
            ) {
                value += '"';
                i++;
            } else {
                insideQuotes =
                    !insideQuotes;
            }
        } else if (
            char === "," &&
            !insideQuotes
        ) {
            row.push(value);
            value = "";
        } else if (
            (
                char === "\n" ||
                char === "\r"
            ) &&
            !insideQuotes
        ) {
            if (
                char === "\r" &&
                next === "\n"
            ) {
                i++;
            }

            row.push(value);
            value = "";

            if (
                row.some(
                    cell =>
                        cell !== ""
                )
            ) {
                rows.push(row);
            }

            row = [];
        } else {
            value += char;
        }
    }

    if (
        value !== "" ||
        row.length > 0
    ) {
        row.push(value);

        if (
            row.some(
                cell =>
                    cell !== ""
            )
        ) {
            rows.push(row);
        }
    }

    if (!rows.length) {
        return;
    }

    currentHeaders =
        rows[0].map(
            (header, index) =>
                String(header).trim() ||
                `Column ${index + 1}`
        );

    currentRows =
        rows
            .slice(1)
            .map(row => {
                const normalized =
                    [...row];

                while (
                    normalized.length <
                    currentHeaders.length
                ) {
                    normalized.push(
                        ""
                    );
                }

                return normalized.slice(
                    0,
                    currentHeaders.length
                );
            });
}

function updateDatabaseSize() {
    const size =
        datasets.reduce(
            (total, dataset) =>
                total +
                Number(
                    dataset.file_size ||
                    0
                ),
            0
        );

    databaseSize.textContent =
        formatFileSize(size);
}

function formatFileSize(bytes) {
    if (bytes < 1024) {
        return `${bytes} B`;
    }

    if (
        bytes <
        1024 * 1024
    ) {
        return `${(
            bytes / 1024
        ).toFixed(1)} KB`;
    }

    if (
        bytes <
        1024 *
            1024 *
            1024
    ) {
        return `${(
            bytes /
            1024 /
            1024
        ).toFixed(1)} MB`;
    }

    return `${(
        bytes /
        1024 /
        1024 /
        1024
    ).toFixed(2)} GB`;
}

function showNoDataset() {
    currentDataset = null;

    currentRows = [];
    currentHeaders = [];
    filteredRows = [];

    selectedPIC = "";

    picSelect.innerHTML =
        '<option value="">Semua</option>';

    picSelect.disabled =
        true;

    totalRecords.textContent =
        "0";

    dataTableHead.innerHTML =
        "";

    dataTableBody.innerHTML =
        "";

    paginationInfo.textContent =
        "0 records";

    paginationButtons.innerHTML =
        "";

    analysisDescription.textContent =
        "Pilih set data untuk melihat analisis kualiti data";

    analysisSummary.innerHTML =
        "";

    analysisColumns.innerHTML =
        "";

    destroyCharts();
}

function getCategoryCounts(columnIndex) {
    const counts = new Map();

    const rows = dashboardMode === "participants"
        ? getParticipantUnitFilteredRows()
        : getPICFilteredRows();

    rows.forEach(row => {
        const rawValue =
            String(
                row[columnIndex] ?? ""
            ).trim();

        if (!rawValue) {
            return;
        }

        const categories = dashboardMode === "participants"
            ? rawValue
                .split(",")
                .map(value => value.trim())
                .filter(program => participantMatchesYearFilter(row, program))
            : rawValue
                .split(",")
                .map(
                    value =>
                        value.trim()
                )
                .filter(Boolean);

        categories.forEach(
            category => {
                counts.set(
                    category,
                    (
                        counts.get(
                            category
                        ) || 0
                    ) + 1
                );
            }
        );
    });

    return [
        ...counts.entries()
    ].sort(
        (a, b) =>
            b[1] - a[1]
    );
}

function getParticipantUnitFilteredRows() {
    if (!selectedParticipantUnit || dashboardMode !== "participants") {
        return getPICFilteredRows();
    }
    return getPICFilteredRows().filter(row => {
        const unit = String(row[5] ?? "").trim();
        return selectedParticipantUnit === "__NO_UNIT__"
            ? !unit
            : unit.split(",").map(value => value.trim()).includes(selectedParticipantUnit);
    });
}

function getProgramYear(program) {
    const yearMatch = String(program).replace(/\s+/g, " ").trim().match(
        /^(.*?)(?:\s+|[-–—]\s*|\(\s*)((?:19|20)\d{2})\s*\)?$/
    );
    return yearMatch?.[2] || "";
}

function getUnitParticipantDashboardYears(unit) {
    const selectedUnit = String(unit || "").trim().toUpperCase();
    const years = new Set();
    if (selectedUnit === "ULK") {
        ulkParticipantRecords.forEach(participant => {
            const year = getUlkParticipantStartYear(participant);
            if (year) years.add(year);
        });
        return [...years].sort((a, b) => Number(b) - Number(a));
    }

    participantRows.forEach(row => {
        const rowUnits = String(row[5] ?? "")
            .split(",")
            .map(value => value.trim())
            .filter(Boolean);
        if (!rowUnits.includes(selectedUnit)) return;

        String(row[4] ?? "")
            .split(",")
            .map(program => getProgramYear(program.trim()))
            .filter(Boolean)
            .forEach(year => years.add(year));
    });
    return [...years].sort((a, b) => Number(b) - Number(a));
}

function populateParticipantYearOptions() {
    const select = document.getElementById("participantYearSelect");
    if (!select) return;

    const selectedValue = selectedParticipantYear;
    const years = new Set();
    participantRows.forEach(row => {
        const rowUnits = String(row[5] ?? "")
            .split(",")
            .map(unit => unit.trim())
            .filter(Boolean);
        const matchesUnit = !selectedParticipantUnit
            || (selectedParticipantUnit === "__NO_UNIT__"
                ? rowUnits.length === 0
                : rowUnits.includes(selectedParticipantUnit));
        if (!matchesUnit) return;

        if (selectedParticipantUnit === "ULK") {
            const year = getParticipantRowStartYear(row);
            if (year) years.add(year);
            return;
        }

        String(row[4] ?? "")
            .split(",")
            .map(program => getProgramYear(program))
            .filter(Boolean)
            .forEach(year => years.add(year));
    });

    select.replaceChildren();
    const options = [["", "Semua"]];
    [...years]
        .sort((a, b) => Number(b) - Number(a))
        .forEach(year => options.push([year, year]));
    options.forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        select.appendChild(option);
    });
    const availableYears = [...years].sort((a, b) => Number(b) - Number(a));
    const selectedYearIsAvailable = availableYears.includes(selectedValue);
    if (selectedYearIsAvailable) {
        select.value = selectedValue;
    } else if (!participantYearDefaultInitialized || selectedValue) {
        const currentYear = new Date().getFullYear();
        const defaultYear = availableYears.find(year => Number(year) <= currentYear)
            || availableYears[0]
            || "";
        select.value = defaultYear;
    } else {
        select.value = "";
    }
    selectedParticipantYear = select.value;
    participantYearDefaultInitialized = true;
}

function populateParticipantUnitOptions() {
    const select = document.getElementById("participantUnitSelect");
    if (!select) return;

    const selectedValue = selectedParticipantUnit || (
        !participantUnitDefaultInitialized
            ? currentUserUnit
            : ""
    );
    const units = new Set();
    participantRows.forEach(row => {
        String(row[5] ?? "")
            .split(",")
            .map(unit => unit.trim())
            .filter(Boolean)
            .forEach(unit => units.add(unit));
    });

    select.replaceChildren();
    const options = [["", "Semua"]];
    [...units]
        .sort((a, b) => a.localeCompare(b))
        .forEach(unit => options.push([unit, unit]));
    const hasUnassignedParticipants = participantRows.some(row =>
        !String(row[5] ?? "").split(",").some(unit => unit.trim())
    );
    if (hasUnassignedParticipants) {
        options.push(["__NO_UNIT__", "Tiada"]);
    }
    options.forEach(([value, label]) => {
        const option = document.createElement("option");
        option.value = value;
        option.textContent = label;
        select.appendChild(option);
    });
    select.value = [...select.options].some(option => option.value === selectedValue)
        ? selectedValue
        : "";
    selectedParticipantUnit = select.value;
    participantUnitDefaultInitialized = true;
}

function getParticipantProgramGroupName(program) {
    const displayName = String(program).replace(/\s+/g, " ").trim();
    const yearMatch = displayName.match(
        /^(.*?)(?:\s+|[-–—]\s*|\(\s*)((?:19|20)\d{2})\s*\)?$/
    );
    return (yearMatch ? yearMatch[1] : displayName)
        .replace(/\s+siri\s+\d+\s*$/i, "")
        .replace(/\s+\d+\.0\s*$/i, "")
        .replace(/[\s(–—-]+$/, "")
        .trim();
}

function getProgramNameSimilarity(left, right) {
    const first = left.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const second = right.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
    const longestLength = Math.max(first.length, second.length);
    if (!longestLength) return 1;
    if (Math.min(first.length, second.length) / longestLength < 0.7) return 0;

    let previousRow = Array.from({ length: second.length + 1 }, (_, index) => index);
    for (let firstIndex = 1; firstIndex <= first.length; firstIndex += 1) {
        const currentRow = [firstIndex];
        for (let secondIndex = 1; secondIndex <= second.length; secondIndex += 1) {
            const substitutionCost = first[firstIndex - 1] === second[secondIndex - 1] ? 0 : 1;
            currentRow[secondIndex] = Math.min(
                currentRow[secondIndex - 1] + 1,
                previousRow[secondIndex] + 1,
                previousRow[secondIndex - 1] + substitutionCost
            );
        }
        previousRow = currentRow;
    }

    return 1 - previousRow[second.length] / longestLength;
}

function getParticipantProgramChartEntries(columnIndex, includeAllGroups = false) {
    const drilldownKey = !includeAllGroups
        ? participantProgramDrilldown?.key || ""
        : "";
    const cacheKey = [
        participantRowsVersion,
        columnIndex,
        selectedParticipantUnit,
        selectedParticipantYear,
        drilldownKey,
        includeAllGroups ? "all-groups" : "current-view"
    ].join(":");
    if (cacheKey === participantChartEntriesCacheKey) {
        return participantChartEntriesCache;
    }

    const programs = new Map();
    getParticipantUnitFilteredRows().forEach(row => {
        const categories = new Set(
            String(row[columnIndex] ?? "")
                .split(",")
                .map(value => value.trim())
                .filter(program => program && participantMatchesYearFilter(row, program))
        );
        const participant = String(row[1] ?? "");
        categories.forEach(program => {
            const displayProgram = program.replace(/\s+/g, " ").trim();
            const variantKey = displayProgram.toLocaleLowerCase();
            let variant = programs.get(variantKey);
            if (!variant) {
                const groupName = getParticipantProgramGroupName(displayProgram) || displayProgram;
                variant = {
                    label: displayProgram,
                    filterValue: program,
                    normalizedName: groupName.toLocaleLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim(),
                    participants: new Set()
                };
                programs.set(variantKey, variant);
            }
            variant.participants.add(participant);
        });
    });

    const groups = new Map();
    programs.forEach(variant => {
        let groupKey;
        let group;
        let bestSimilarity = 0.7;
        groups.forEach((candidate, key) => {
            const similarity = getProgramNameSimilarity(variant.normalizedName, candidate.normalizedName);
            if (similarity >= bestSimilarity) {
                bestSimilarity = similarity;
                groupKey = key;
                group = candidate;
            }
        });

        if (!group) {
            groupKey = variant.normalizedName || `program-${groups.size}`;
            group = {
                label: getParticipantProgramGroupName(variant.label) || variant.label,
                normalizedName: variant.normalizedName,
                participants: new Set(),
                variants: new Map()
            };
            groups.set(groupKey, group);
        }

        variant.participants.forEach(participant => group.participants.add(participant));
        group.variants.set(variant.label.toLocaleLowerCase(), variant);
    });

    let entries;
    if (participantProgramDrilldown && !includeAllGroups) {
        const group = groups.get(participantProgramDrilldown.key);
        if (!group) {
            entries = [];
        } else if (selectedParticipantUnit === "ULK") {
            const batches = new Map();
            group.participants.forEach(identity => {
                const batch = getUlkParticipantBatch(identity);
                const isUnspecified = !batch || ["-", "N/A", "TIADA"].includes(
                    batch.toLocaleUpperCase()
                );
                const label = isUnspecified
                    ? "Siri/Batch tidak dinyatakan"
                    : batch;
                const batchKey = isUnspecified ? "__EMPTY__" : batch.toLocaleUpperCase();
                if (!batches.has(batchKey)) {
                    batches.set(batchKey, {
                        label,
                        filterValue: isUnspecified ? "__EMPTY__" : batch,
                        participants: new Set()
                    });
                }
                batches.get(batchKey).participants.add(identity);
            });
            entries = [...batches.values()]
                .map(batch => [
                    batch.label,
                    batch.participants.size,
                    group.label,
                    batch.filterValue
                ])
                .sort((left, right) =>
                    right[1] - left[1] ||
                    left[0].localeCompare(right[0], undefined, { numeric: true })
                );
        } else {
            entries = [...group.variants.values()]
                .map(variant => [
                    variant.label,
                    variant.participants.size,
                    group.label,
                    variant.filterValue
                ])
                .sort((left, right) =>
                    right[1] - left[1] || left[0].localeCompare(right[0])
                );
        }
    } else {
        entries = [...groups.entries()]
            .map(([key, group]) => [
                group.variants.size === 1
                    ? group.variants.values().next().value.label
                    : group.label,
                group.participants.size,
                key,
                [...group.variants.values()]
                    .sort((left, right) => right.participants.size - left.participants.size)[0]
                    ?.filterValue
            ])
            .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]));
    }
    participantChartEntriesCacheKey = cacheKey;
    participantChartEntriesCache = entries;
    return entries;
}

function openUlkProgramBatchFilter(program, batch) {
    if (!program || batch === undefined) return;
    const params = new URLSearchParams({
        unit: "ULK",
        program,
        ulkBatch: batch
    });
    window.dispatchEvent(new CustomEvent("app:navigate", {
        detail: { url: `/peserta-program?${params.toString()}` }
    }));
}

function chartColors(labels, mode = dashboardMode) {
    let modeColorCache = chartColorCache.get(mode);
    if (!modeColorCache) {
        modeColorCache = new Map();
        chartColorCache.set(mode, modeColorCache);
    }

    return labels.map(label => {
        const key = String(label);
        if (!modeColorCache.has(key)) {
            modeColorCache.set(key, chartPalette[modeColorCache.size % chartPalette.length]);
        }
        return modeColorCache.get(key);
    });
}

function getUlkParticipantCategoryEntries(field) {
    const counts = new Map();
    ulkParticipantRecords.forEach(participant => {
        const value = String(participant[field] ?? "").trim();
        if (!value) return;
        const label = value.toLocaleUpperCase();
        counts.set(label, (counts.get(label) || 0) + 1);
    });

    return [...counts.entries()].sort(
        (left, right) => right[1] - left[1] || left[0].localeCompare(right[0])
    );
}

function getUlkAdmissionYearEntries() {
    const counts = new Map();
    ulkParticipantRecords.forEach(participant => {
        const year = String(participant.ulkTahunKemasukan ?? "").trim();
        if (!/^\d{4}$/.test(year)) return;
        counts.set(year, (counts.get(year) || 0) + 1);
    });

    return [...counts.entries()].sort(
        (left, right) => Number(left[0]) - Number(right[0])
    );
}

function openUlkParticipantChartFilter(definition, value) {
    const filters = {
        unit: "ULK",
        [definition.filterField]: value,
        ...definition.additionalFilters
    };
    const params = new URLSearchParams(filters);
    window.dispatchEvent(new CustomEvent("app:navigate", {
        detail: { url: `/peserta-program?${params.toString()}` }
    }));
}

function renderUlkChartLegend(legend, definition, colors, total) {
    legend.replaceChildren();
    definition.entries.forEach(([label, count], index) => {
        const value = definition.type === "doughnut"
            ? `${total ? (count / total * 100).toFixed(1) : "0.0"}% (${count.toLocaleString()})`
            : count.toLocaleString();
        const item = document.createElement("div");
        item.setAttribute("role", "listitem");

        const button = document.createElement("button");
        button.type = "button";
        button.className = "legend-item dashboard-legend-item";
        button.setAttribute(
            "aria-label",
            `${label}: ${value}. Buka senarai peserta.`
        );
        button.addEventListener("click", () => {
            openUlkParticipantChartFilter(definition, label);
        });

        const dot = document.createElement("span");
        dot.className = "legend-dot";
        dot.style.backgroundColor = colors[index];
        const text = document.createElement("span");
        text.textContent = label;
        const countLabel = document.createElement("span");
        countLabel.className = "legend-count";
        countLabel.textContent = value;
        button.append(dot, text, countLabel);
        item.append(button);
        legend.append(item);
    });
}

function startUlkParticipantChartEntrance(chart) {
    if (ulkParticipantChartsAnimated.has(chart)) return;
    ulkParticipantChartsScheduled.delete(chart);
    ulkParticipantChartsAnimated.add(chart);

    const animation = ulkParticipantChartEntranceAnimations.get(chart);
    if (animation) {
        chart.options.animation = { ...animation };
    }
    chart.reset();
    chart.update();
}

const ulkParticipantChartEntranceVisibilityPlugin = {
    id: "ulkParticipantChartEntranceVisibility",
    afterDraw(chart) {
        if (!ulkParticipantChartsAnimated.has(chart)) return;
        chart.canvas.closest(".bpa-ulk-additional-chart-card")
            ?.classList.remove("bpa-ulk-chart-pending");
    }
};

function observeUlkParticipantChartEntrance(chart) {
    const card = chart.canvas.closest(".bpa-ulk-additional-chart-card");
    if (
        !card ||
        ulkParticipantChartsScheduled.has(chart) ||
        ulkParticipantChartsAnimated.has(chart)
    ) return;

    if (typeof window.IntersectionObserver !== "function") {
        startUlkParticipantChartEntrance(chart);
        return;
    }

    if (!ulkParticipantChartEntranceObserver) {
        ulkParticipantChartEntranceObserver = new window.IntersectionObserver(entries => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;

                const canvas = entry.target.querySelector("canvas");
                const visibleChart = canvas && window.Chart.getChart(canvas);
                if (!visibleChart) return;

                ulkParticipantChartEntranceObserver.unobserve(entry.target);
                ulkParticipantChartsScheduled.add(visibleChart);
                window.setTimeout(() => {
                    if (window.Chart.getChart(visibleChart.canvas) !== visibleChart) return;
                    startUlkParticipantChartEntrance(visibleChart);
                }, 200);
            });
        }, { threshold: 0.12 });
    }

    ulkParticipantChartEntranceObserver.observe(card);
}

function getUakParticipantCategoryEntries(field) {
    const counts = new Map();
    uakParticipantRecords.forEach(participant => {
        const value = String(participant[field] ?? "").trim();
        if (!value) return;
        const label = value.toLocaleUpperCase();
        counts.set(label, (counts.get(label) || 0) + 1);
    });
    return [...counts.entries()].sort(
        (left, right) => right[1] - left[1] || left[0].localeCompare(right[0])
    );
}

function renderUakParticipantCharts() {
    const chartGrid = document.querySelector(
        ".bpa-unit-dashboard-page--participants .bpa-uak-additional-chart-grid"
    );
    if (!chartGrid || !window.Chart) return;

    const definitions = [
        {
            id: "uakParticipantAsnafChart",
            type: "doughnut",
            filterField: "asnaf",
            entries: getUakParticipantCategoryEntries("asnaf")
        },
        {
            id: "uakParticipantAssistanceChart",
            type: "bar",
            filterField: "jenisBantuan",
            entries: getUakParticipantCategoryEntries("jenisBantuan")
        }
    ];

    definitions.forEach(definition => {
        const canvas = chartGrid.querySelector(`#${definition.id}`);
        if (!canvas) return;

        const labels = definition.entries.map(([label]) => label);
        const values = definition.entries.map(([, count]) => count);
        const colors = chartColors(labels, "participants");
        const total = values.reduce((sum, value) => sum + value, 0);
        const isPie = definition.type === "doughnut";
        const pieTotal = chartGrid.querySelector(
            `[data-uak-chart-total="${definition.id}"]`
        );
        if (pieTotal) pieTotal.textContent = total.toLocaleString();

        const legend = chartGrid.querySelector(
            `[data-uak-chart-legend="${definition.id}"]`
        );
        if (legend) {
            legend.replaceChildren();
            definition.entries.forEach(([label, count], index) => {
                const item = document.createElement("div");
                item.setAttribute("role", "listitem");
                const button = document.createElement("button");
                button.type = "button";
                button.className = "legend-item dashboard-legend-item";
                button.addEventListener("click", () => {
                    const params = new URLSearchParams({
                        unit: "UAK",
                        [definition.filterField]: label
                    });
                    window.dispatchEvent(new CustomEvent("app:navigate", {
                        detail: { url: `/peserta-program?${params.toString()}` }
                    }));
                });
                const dot = document.createElement("span");
                dot.className = "legend-dot";
                dot.style.backgroundColor = colors[index];
                const text = document.createElement("span");
                text.textContent = label;
                const countLabel = document.createElement("span");
                countLabel.className = "legend-count";
                countLabel.textContent = isPie
                    ? `${total ? (count / total * 100).toFixed(1) : "0.0"}% (${count.toLocaleString()})`
                    : count.toLocaleString();
                button.append(dot, text, countLabel);
                item.append(button);
                legend.append(item);
            });
        }

        const existingChart = window.Chart.getChart(canvas);
        existingChart?.destroy();
        const chart = new window.Chart(canvas, {
            type: definition.type,
            data: {
                labels,
                datasets: [{
                    label: "Bilangan peserta",
                    data: values,
                    backgroundColor: isPie ? colors : colors,
                    borderColor: isPie ? "#ffffff" : colors,
                    borderWidth: isPie ? 3 : 0,
                    hoverOffset: isPie ? 12 : undefined
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: isPie ? undefined : "y",
                cutout: isPie ? "64%" : undefined,
                animation: { duration: isPie ? 1100 : 1300, easing: "easeOutCubic" },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: context => {
                                const value = context.parsed;
                                const count = typeof value === "number"
                                    ? value
                                    : (value.x ?? value.y ?? 0);
                                if (isPie) {
                                    const percentage = total
                                        ? (count / total * 100).toFixed(1)
                                        : "0.0";
                                    return `Peratusan: ${percentage}% (${count.toLocaleString()})`;
                                }
                                return `Bilangan: ${count.toLocaleString()}`;
                            }
                        }
                    }
                },
                scales: isPie ? undefined : {
                    x: {
                        beginAtZero: true,
                        grid: { color: "rgba(148, 163, 184, .2)" },
                        ticks: { precision: 0, font: { size: 10 } }
                    },
                    y: {
                        beginAtZero: false,
                        grid: { display: false },
                        ticks: { autoSkip: false, font: { size: 10 } }
                    }
                },
                onClick: (event, elements) => {
                    const entry = definition.entries[elements[0]?.index];
                    if (!entry) return;
                    const params = new URLSearchParams({
                        unit: "UAK",
                        [definition.filterField]: entry[0]
                    });
                    window.dispatchEvent(new CustomEvent("app:navigate", {
                        detail: { url: `/peserta-program?${params.toString()}` }
                    }));
                }
            },
            plugins: [dashboardChartTooltipPlugin]
        });
        if (chart) canvas.closest(".bpa-ulk-additional-chart-card")?.classList.remove("bpa-ulk-chart-pending");
    });
}

window.renderUakParticipantCharts = renderUakParticipantCharts;

function renderUpaParticipantCharts() {
    const chartGrid = document.querySelector(
        ".bpa-unit-dashboard-page--participants .bpa-upa-additional-chart-grid"
    );
    if (!chartGrid || !window.Chart) return;

    const ssmCounts = new Map([
        ["ADA SSM", 0],
        ["TIADA SSM", 0]
    ]);
    const ssmByProgram = new Map();
    upaParticipantRecords.forEach(participant => {
        const hasSsm = ["TRUE", "1", "YES", "YA"].includes(
            String(participant.upaSsm ?? "").trim().toUpperCase()
        );
        ssmCounts.set(hasSsm ? "ADA SSM" : "TIADA SSM",
            (ssmCounts.get(hasSsm ? "ADA SSM" : "TIADA SSM") || 0) + 1);
        if (!hasSsm) return;
        const programs = Array.isArray(participant.programs)
            ? participant.programs
            : String(participant.programs ?? "").split(",");
        programs.map(program => String(program).trim()).filter(Boolean).forEach(program => {
            ssmByProgram.set(program, (ssmByProgram.get(program) || 0) + 1);
        });
    });

    const ssmEntries = [...ssmCounts.entries()].filter(([, count]) => count > 0);
    const programEntries = [...ssmByProgram.entries()].sort(
        (left, right) => right[1] - left[1] ||
            left[0].localeCompare(right[0], undefined, { numeric: true })
    );
    const definitions = [
        {
            id: "upaParticipantSsmChart",
            type: "doughnut",
            entries: ssmEntries,
            legendType: "pie"
        },
        {
            id: "upaParticipantSsmProgramChart",
            type: "bar",
            entries: programEntries,
            legendType: "bar"
        }
    ];

    definitions.forEach(definition => {
        const canvas = chartGrid.querySelector(`#${definition.id}`);
        if (!canvas) return;

        const labels = definition.entries.map(([label]) => label);
        const values = definition.entries.map(([, count]) => count);
        const colors = chartColors(labels, "participants");
        const total = values.reduce((sum, value) => sum + value, 0);
        const isPie = definition.type === "doughnut";
        const pieTotal = chartGrid.querySelector(
            `[data-upa-chart-total="${definition.id}"]`
        );
        if (pieTotal) pieTotal.textContent = total.toLocaleString();

        const legend = chartGrid.querySelector(
            `[data-upa-chart-legend="${definition.id}"]`
        );
        if (legend) {
            legend.replaceChildren();
            definition.entries.forEach(([label, count], index) => {
                const item = document.createElement("div");
                item.setAttribute("role", "listitem");
                const legendItem = document.createElement("span");
                legendItem.className = "legend-item dashboard-legend-item";
                const dot = document.createElement("span");
                dot.className = "legend-dot";
                dot.style.backgroundColor = colors[index];
                const text = document.createElement("span");
                text.textContent = label;
                const countLabel = document.createElement("span");
                countLabel.className = "legend-count";
                countLabel.textContent = isPie
                    ? `${total ? (count / total * 100).toFixed(1) : "0.0"}% (${count.toLocaleString()})`
                    : count.toLocaleString();
                legendItem.append(dot, text, countLabel);
                item.append(legendItem);
                legend.append(item);
            });
        }

        const existingChart = window.Chart.getChart(canvas);
        existingChart?.destroy();
        const chart = new window.Chart(canvas, {
            type: definition.type,
            data: {
                labels,
                datasets: [{
                    label: "Bilangan peserta",
                    data: values,
                    backgroundColor: colors,
                    borderColor: isPie ? "#ffffff" : colors,
                    borderWidth: isPie ? 3 : 0,
                    hoverOffset: isPie ? 12 : undefined
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                indexAxis: isPie ? undefined : "y",
                cutout: isPie ? "64%" : undefined,
                animation: { duration: isPie ? 1100 : 1300, easing: "easeOutCubic" },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: context => {
                                const parsed = context.parsed;
                                const count = typeof parsed === "number"
                                    ? parsed
                                    : (parsed.x ?? parsed.y ?? 0);
                                if (isPie) {
                                    const percentage = total
                                        ? (count / total * 100).toFixed(1)
                                        : "0.0";
                                    return `Peratusan: ${percentage}% (${count.toLocaleString()})`;
                                }
                                return `Bilangan SSM: ${count.toLocaleString()}`;
                            }
                        }
                    }
                },
                scales: isPie ? undefined : {
                    x: {
                        beginAtZero: true,
                        grid: { color: "rgba(148, 163, 184, .2)" },
                        ticks: { precision: 0, font: { size: 10 } }
                    },
                    y: {
                        beginAtZero: false,
                        grid: { display: false },
                        ticks: { autoSkip: false, font: { size: 10 } }
                    }
                }
            },
            plugins: [dashboardChartTooltipPlugin]
        });
        if (chart) canvas.closest(".bpa-ulk-additional-chart-card")?.classList.remove("bpa-ulk-chart-pending");
    });
}

window.renderUpaParticipantCharts = renderUpaParticipantCharts;

function renderUlkParticipantCharts() {
    const chartGrid = document.querySelector(
        ".bpa-unit-dashboard-page--participants .bpa-ulk-additional-chart-grid"
    );
    if (!chartGrid || !window.Chart) return;

    const admissionYears = getUlkAdmissionYearEntries();
    const workingCounts = new Map(admissionYears.map(([year]) => [year, 0]));
    ulkParticipantRecords.forEach(participant => {
        const year = String(participant.ulkTahunKemasukan ?? "").trim();
        const status = String(participant.ulkStatusTerkini ?? "").trim().toLocaleUpperCase();
        if (workingCounts.has(year) && status === "BEKERJA") {
            workingCounts.set(year, workingCounts.get(year) + 1);
        }
    });

    const definitions = [
        {
            id: "ulkBshChildrenChart",
            type: "doughnut",
            filterField: "ulkKetuaKeluargaPenerimaBsh",
            entries: getUlkParticipantCategoryEntries("ulkKetuaKeluargaPenerimaBsh")
        },
        {
            id: "ulkStatusStudentChart",
            type: "bar",
            indexAxis: "y",
            filterField: "ulkStatusTerkini",
            entries: getUlkParticipantCategoryEntries("ulkStatusTerkini")
        },
        {
            id: "ulkParticipantLevelChart",
            type: "bar",
            filterField: "ulkTahap",
            entries: getUlkParticipantCategoryEntries("ulkTahap")
        },
        {
            id: "ulkParticipantRegionChart",
            type: "doughnut",
            filterField: "ulkLokasiWilayah",
            entries: getUlkParticipantCategoryEntries("ulkLokasiWilayah")
        },
        {
            id: "ulkParticipantAsnafChart",
            type: "bar",
            filterField: "asnaf",
            entries: getUlkParticipantCategoryEntries("asnaf")
        },
        {
            id: "ulkAdmissionYearChart",
            type: "line",
            filterField: "ulkTahunKemasukan",
            entries: admissionYears
        },
        {
            id: "ulkWorkingAdmissionYearChart",
            type: "line",
            filterField: "ulkTahunKemasukan",
            additionalFilters: { ulkStatusTerkini: "BEKERJA" },
            entries: admissionYears.map(([year]) => [
                year,
                workingCounts.get(year) || 0
            ])
        }
    ];

    definitions.forEach(definition => {
        const canvas = chartGrid.querySelector(`#${definition.id}`);
        if (!canvas) {
            throw new Error(`Carta tambahan ULK tidak ditemui: ${definition.id}.`);
        }

        const labels = definition.entries.map(([label]) => label);
        const values = definition.entries.map(([, count]) => count);
        const colors = chartColors(labels, "participants");
        const total = values.reduce((sum, value) => sum + value, 0);
        const isPie = definition.type === "doughnut";
        const isBar = definition.type === "bar";
        const isLine = definition.type === "line";
        const isHorizontal = definition.indexAxis === "y";
        const pieTotal = chartGrid.querySelector(
            `[data-ulk-chart-total="${definition.id}"]`
        );
        if (pieTotal) {
            pieTotal.textContent = total.toLocaleString();
        }

        const legend = chartGrid.querySelector(
            `[data-ulk-chart-legend="${definition.id}"]`
        );
        if (legend) {
            renderUlkChartLegend(legend, definition, colors, total);
        }

        const dataset = {
            label: "Bilangan peserta",
            data: values,
            backgroundColor: isPie
                ? colors
                : isLine ? "rgba(147, 51, 234, .12)" : colors,
            borderColor: isPie
                ? "#ffffff"
                : isLine ? "rgba(147, 51, 234, .78)" : colors,
            borderWidth: isPie ? 3 : isLine ? 2 : 0,
            clip: isPie ? false : undefined,
            hoverOffset: isPie ? 12 : undefined,
            pointRadius: isLine ? 3 : undefined,
            pointHoverRadius: isLine ? 6 : undefined,
            pointHitRadius: isLine ? 10 : undefined,
            pointBackgroundColor: isLine ? "rgba(147, 51, 234, .16)" : undefined,
            pointBorderColor: isLine ? "rgba(147, 51, 234, .9)" : undefined,
            pointBorderWidth: isLine ? 2 : undefined,
            pointHoverBackgroundColor: isLine ? "#9333ea" : undefined,
            pointHoverBorderColor: isLine ? "#ffffff" : undefined,
            pointHoverBorderWidth: isLine ? 3 : undefined,
            hoverBorderWidth: isLine ? 3 : undefined,
            tension: isLine ? 0 : undefined,
            spanGaps: isLine ? true : undefined,
            fill: isLine
        };
        const existingChart = window.Chart.getChart(canvas);
        if (existingChart && existingChart.config.type === definition.type) {
            existingChart.data.labels = labels;
            existingChart.data.datasets[0] = {
                ...existingChart.data.datasets[0],
                ...dataset
            };
            existingChart.update("none");
            observeUlkParticipantChartEntrance(existingChart);
            return;
        }
        existingChart?.destroy();

        const options = {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 500 },
            plugins: {
                legend: { display: false },
                tooltip: {
                    mode: isLine ? "index" : undefined,
                    intersect: isLine ? false : undefined,
                    backgroundColor: isLine ? "rgba(15, 23, 42, .94)" : "rgba(0,0,0,0)",
                    titleColor: isLine ? "#ffffff" : "rgba(255,255,255,0)",
                    bodyColor: isLine ? "#e2e8f0" : "rgba(255,255,255,0)",
                    borderColor: isLine ? "rgba(255,255,255,.16)" : "rgba(0,0,0,0)",
                    borderWidth: isLine ? 1 : 0,
                    caretSize: isLine ? 5 : 0,
                    displayColors: !isLine,
                    callbacks: {
                        label: context => {
                            const value = typeof context.parsed === "number"
                                ? context.parsed
                                : isHorizontal
                                    ? context.parsed.x ?? 0
                                    : context.parsed.y ?? 0;
                            if (isPie) {
                                const percentage = total
                                    ? (value / total * 100).toFixed(1)
                                    : "0.0";
                                return `Peratusan: ${percentage}% (${value.toLocaleString()})`;
                            }
                            if (isLine) {
                                return `Bilangan peserta: ${value.toLocaleString()}`;
                            }
                            return `Bilangan: ${value.toLocaleString()}`;
                        }
                    }
                }
            }
        };

        if (definition.filterField) {
            options.onClick = (event, elements) => {
                const entry = definition.entries[elements[0]?.index];
                if (entry) {
                    openUlkParticipantChartFilter(definition, entry[0]);
                }
            };
        }

        if (isPie) {
            options.layout = { padding: 14 };
            options.cutout = "64%";
            options.animation = {
                duration: 1100,
                animateRotate: true,
                animateScale: false,
                easing: "easeOutQuart"
            };
            options.transitions = { resize: { animation: { duration: 0 } } };
        } else if (isLine) {
            options.animation = { duration: 900, easing: "easeOutCubic" };
            options.transitions = { resize: { animation: { duration: 0 } } };
            options.interaction = {
                intersect: false,
                mode: "index",
                axis: "x"
            };
            options.scales = {
                x: {
                    grid: { color: "rgba(148, 163, 184, .2)" },
                    title: {
                        display: true,
                        text: "TAHUN KEMASUKAN"
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: { color: "rgba(148, 163, 184, .2)" },
                    title: {
                        display: true,
                        text: "BILANGAN PESERTA"
                    },
                    ticks: { precision: 0 }
                }
            };
        } else if (isBar) {
            options.scales = {
                x: {
                    beginAtZero: true,
                    grid: {
                        display: isHorizontal,
                        color: "rgba(148, 163, 184, .2)"
                    },
                    ticks: {
                        ...(isHorizontal
                            ? { precision: 0 }
                            : { display: !shouldHideBarXAxisLabels(labels, canvas) }),
                        font: { size: 10 }
                    }
                },
                y: {
                    beginAtZero: !isHorizontal,
                    grid: {
                        display: !isHorizontal,
                        color: "rgba(148, 163, 184, .2)"
                    },
                    ticks: {
                        ...(isHorizontal
                            ? { autoSkip: false }
                            : { precision: 0 }),
                        font: { size: 10 }
                    }
                }
            };
            options.animation = { duration: 1300, easing: "easeOutCubic" };
            options.transitions = {
                attach: { animation: { duration: 0 } },
                resize: { animation: { duration: 0 } }
            };
            const animatedAxis = isHorizontal ? "x" : "y";
            options.animations = {
                [animatedAxis]: {
                    from: context => context.chart.scales[animatedAxis].getPixelForValue(0)
                }
            };
        }

        const chartAnimation = { ...(options.animation || { duration: 500 }) };
        options.animation = { ...chartAnimation, duration: 0 };
        canvas.closest(".bpa-ulk-additional-chart-card")
            ?.classList.add("bpa-ulk-chart-pending");
        const chartPlugins = isPie
            ? [dashboardChartTooltipPlugin]
            : isBar
                ? [
                    ...(!isHorizontal ? [barHoverLiftPlugin] : []),
                    dashboardChartTooltipPlugin
                ]
                : [];
        chartPlugins.push(ulkParticipantChartEntranceVisibilityPlugin);
        const chart = new window.Chart(canvas, {
            type: definition.type,
            data: { labels, datasets: [dataset] },
            options: {
                ...options,
                ...(definition.indexAxis ? { indexAxis: definition.indexAxis } : {})
            },
            plugins: chartPlugins
        });
        ulkParticipantChartEntranceAnimations.set(chart, chartAnimation);
        observeUlkParticipantChartEntrance(chart);
    });
}

window.renderUlkParticipantCharts = renderUlkParticipantCharts;

function shouldHideBarXAxisLabels(labels, canvas) {
    if (labels.length < 2) {
        return false;
    }

    const context = canvas.getContext("2d");
    const font = Chart.defaults.font;
    context.save();
    context.font = `${font.size}px ${font.family}`;
    const maxLabelWidth = Math.max(
        ...labels.map(label => context.measureText(String(label)).width)
    );
    context.restore();

    const availableTickWidth = Math.max(
        0,
        (canvas.clientWidth - 60) / labels.length
    );

    return maxLabelWidth > availableTickWidth;
}

function createLegendItem(
    container,
    label,
    count,
    color
) {
    const item =
        document.createElement(
            "div"
        );

    item.className =
        "legend-item";

    const dot =
        document.createElement(
            "span"
        );

    dot.className =
        "legend-dot";
    dot.style.backgroundColor =
        color;

    const text =
        document.createElement(
            "span"
        );

    text.textContent =
        label;

    const countElement =
        document.createElement(
            "span"
        );

    countElement.className =
        "legend-count";

    countElement.textContent =
        typeof count === "number"
            ? count.toLocaleString()
            : count;

    item.append(
        dot,
        text,
        countElement
    );

    container.appendChild(
        item
    );
}

function renderCategoryLegend(
    container,
    entries,
    showPercentages,
    onDashboardLegendSelect,
    mode = dashboardMode
) {
    container.innerHTML =
        "";

    const total =
        entries.reduce(
            (sum, [, count]) =>
                sum + count,
            0
        );

    const colors = chartColors(entries.map(([label]) => label), mode);

    entries.forEach(
        ([label, count], index) => {
            const percentage =
                total
                    ? (
                        count /
                        total *
                        100
                    ).toFixed(1)
                    : "0.0";

            createLegendItem(
                container,
                label,
                showPercentages
                    ? `${percentage}% (${count.toLocaleString()})`
                    : count,
                colors[index]
            );
        }
    );

    if (container === pieLegend && dashboardLegendList) {
        const signature = JSON.stringify({ mode: dashboardMode, entries, showPercentages });
        const shouldUpdate = dashboardLegendSignature !== signature
            || dashboardLegendList.children.length !== pieLegend.children.length;
        if (shouldUpdate) {
            dashboardLegendList.replaceChildren(
                ...[...pieLegend.children].map((item, index) => {
                    const listItem = document.createElement("div");
                    listItem.setAttribute("role", "listitem");

                    const button = document.createElement("button");
                    button.type = "button";
                    button.className = "legend-item dashboard-legend-item";
                    button.append(
                        ...[...item.childNodes].map(child => child.cloneNode(true))
                    );
                    if (onDashboardLegendSelect) {
                        button.addEventListener("click", () => {
                            onDashboardLegendSelect(entries[index]);
                        });
                    }

                    listItem.appendChild(button);
                    return listItem;
                })
            );
            dashboardLegendSignature = signature;
            animateDashboardLegendContent();
        }
    }
}

function getUppRecipientCategoryEntries() {
    const counts = new Map();
    const rows = selectedPIC
        ? recipientRows.filter(row => String(row[6] ?? "").trim() === selectedPIC)
        : recipientRows;
    const categoryIndex = uppRecipientChartCategory === "pekerjaan" ? 7 : 4;

    rows.forEach(row => {
        const value = String(row[categoryIndex] ?? "").trim();
        const categories = uppRecipientChartCategory === "pekerjaan"
            ? [value]
            : value.split(",").map(status => status.trim());
        categories
            .filter(Boolean)
            .forEach(category => {
                counts.set(category, (counts.get(category) || 0) + 1);
            });
    });

    return [...counts.entries()].sort(
        (left, right) => right[1] - left[1] || left[0].localeCompare(right[0])
    );
}

function openUppRecipientChartFilter(category) {
    const filterName = uppRecipientChartCategory === "pekerjaan"
        ? "pekerjaan"
        : "status";
    const params = new URLSearchParams({ view: "recipients" });
    params.set(filterName, normalizeFilterValue(category));
    if (selectedPIC) params.set("pic", selectedPIC);
    window.dispatchEvent(new CustomEvent("app:navigate", {
        detail: { url: `/penerima-bantuan?${params.toString()}` }
    }));
}

function renderUppRecipientDashboardLegend(entries) {
    const list = document.getElementById("uppRecipientDashboardLegendList");
    if (!list) return;

    const categoryLabel = uppRecipientChartCategory === "pekerjaan"
        ? "Status Pekerjaan"
        : "Status";
    const legendTitle = document.querySelector(
        "#uppRecipientLegendSection .stat-label"
    );
    if (legendTitle) legendTitle.textContent = categoryLabel.toLocaleUpperCase();
    list.setAttribute("aria-label", `${categoryLabel} penerima dan jumlah`);

    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    const colors = chartColors(entries.map(([label]) => label), "recipients");
    list.replaceChildren(...entries.map(([label, count], index) => {
        const listItem = document.createElement("div");
        listItem.setAttribute("role", "listitem");

        const item = document.createElement("button");
        item.type = "button";
        item.className = "legend-item dashboard-legend-item";
        item.setAttribute("aria-label", `${label}: ${count.toLocaleString()} penerima`);
        item.addEventListener("click", () => openUppRecipientChartFilter(label));

        const dot = document.createElement("span");
        dot.className = "legend-dot";
        dot.style.backgroundColor = colors[index];

        const text = document.createElement("span");
        text.textContent = label;

        const value = document.createElement("span");
        value.className = "legend-count";
        value.textContent = `${total ? (count / total * 100).toFixed(1) : "0.0"}% (${count.toLocaleString()})`;

        item.append(dot, text, value);
        listItem.appendChild(item);
        return listItem;
    }));
    animateDashboardLegendItems(list);
}

function getUppRecipientChart(canvas, chart) {
    const registeredChart = Chart.getChart(canvas);
    if (registeredChart) return registeredChart;

    if (chart && chart.canvas !== canvas) {
        if (Chart.getChart(chart.canvas) === chart) {
            chart.destroy();
        }
        return null;
    }

    return canvas.isConnected ? chart : null;
}

function getUppAdditionalCategoryEntries(rows, columnIndex, splitValues = false) {
    const counts = new Map();
    rows.forEach(row => {
        const value = String(row[columnIndex] ?? "").trim();
        const categories = splitValues ? value.split(",") : [value];
        categories
            .map(category => category.trim())
            .filter(Boolean)
            .forEach(category => {
                counts.set(category, (counts.get(category) || 0) + 1);
            });
    });

    return [...counts.entries()].sort(
        (left, right) => right[1] - left[1] || left[0].localeCompare(right[0])
    );
}

function getUppUsahawan10kStatusEntries() {
    const counts = new Map();
    uppUsahawan10kRecords.forEach(record => {
        const status = String(record.status ?? "").trim() || "(Kosong)";
        counts.set(status, (counts.get(status) || 0) + 1);
    });

    return [...counts.entries()].sort(
        (left, right) => right[1] - left[1] || left[0].localeCompare(right[0])
    );
}

function openUppAdditionalChartFilter(definition, value) {
    const params = new URLSearchParams();
    let path = "/penerima-bantuan";

    if (definition.mode === "activity") {
        path = "/aktiviti-pengguna";
        params.set("username", value);
        params.set("month", getUppActivityMonthKey(uppActivityStatusMonth));
    } else if (definition.mode === "usahawan10k") {
        params.set("view", definition.view);
        params.set("status", normalizeFilterValue(value));
    } else {
        params.set("view", definition.view);
        params.set(definition.filterParam, normalizeFilterValue(value));
        if (selectedPIC) params.set("pic", selectedPIC);
    }

    window.dispatchEvent(new CustomEvent("app:navigate", {
        detail: { url: `${path}?${params.toString()}` }
    }));
}

function renderUppAdditionalChartLegend(legend, entries, colors, total, isPie, definition) {
    const legendEntries = entries
        .map((entry, index) => ({ entry, index }))
        .filter(({ entry: [label] }) =>
            definition.mode !== "usahawan10k" || label !== "(Kosong)"
        );
    legend.replaceChildren(...legendEntries.map(({ entry: [label, count], index }) => {
        const item = document.createElement("div");
        item.setAttribute("role", "listitem");

        const button = document.createElement("button");
        button.type = "button";
        button.className = "legend-item dashboard-legend-item";
        const formattedValue = isPie
            ? `${total ? (count / total * 100).toFixed(1) : "0.0"}% (${count.toLocaleString()})`
            : count.toLocaleString();
        if (definition.mode === "activity") {
            const isSelected = uppActivityStatusSelectedUser === label;
            button.setAttribute("aria-pressed", String(isSelected));
            button.setAttribute(
                "aria-label",
                isSelected
                    ? "Paparkan semua pengguna dalam carta aktiviti."
                    : `Paparkan hanya aktiviti ${label} dalam carta.`
            );
            button.addEventListener("click", () => {
                uppActivityStatusSelectedUser = isSelected ? "" : label;
                const chartGrid = document.querySelector(
                    ".bpa-unit-dashboard-page--participants .bpa-upp-additional-chart-grid"
                );
                if (chartGrid) renderUppActivityStatusChart(chartGrid);
            });
        } else {
            button.setAttribute(
                "aria-label",
                `${label}: ${formattedValue}. Buka senarai ${definition.listLabel}.`
            );
            button.addEventListener("click", () =>
                openUppAdditionalChartFilter(definition, label)
            );
        }
        const dot = document.createElement("span");
        dot.className = "legend-dot";
        dot.style.backgroundColor = colors[index];
        if (definition.mode === "activity") {
            dot.style.width = "14px";
            dot.style.height = "3px";
            dot.style.borderRadius = "999px";
        }

        const text = document.createElement("span");
        text.textContent = label;

        const value = document.createElement("span");
        value.className = "legend-count";
        value.textContent = formattedValue;
        button.append(dot, text);
        if (definition.mode !== "activity") button.append(value);
        item.append(button);
        return item;
    }));
}

function renderUppAdditionalDashboardCharts() {
    const chartGrid = document.querySelector(
        ".bpa-unit-dashboard-page--participants .bpa-upp-additional-chart-grid"
    );
    if (!chartGrid || !window.Chart) return;
    const shouldAnimate = !shouldReduceDashboardMotion();

    const filteredRecipients = recipientRows.filter(
        row => !selectedPIC || String(row[6] ?? "").trim() === selectedPIC
    );
    const definitions = [
        {
            id: "uppRecipientStatusChart",
            entries: getUppAdditionalCategoryEntries(filteredRecipients, 4, true),
            type: "doughnut",
            mode: "recipients",
            view: "recipients",
            filterParam: "status",
            listLabel: "penerima bantuan",
            label: "Bilangan penerima",
            centerLabel: "Penerima"
        },
        {
            id: "uppEmploymentStatusChart",
            entries: getUppAdditionalCategoryEntries(filteredRecipients, 7),
            type: "bar",
            indexAxis: "y",
            mode: "recipients",
            view: "recipients",
            filterParam: "pekerjaan",
            listLabel: "penerima bantuan",
            label: "Bilangan penerima"
        },
        {
            id: "uppUsahawan10kStatusChart",
            entries: uppUsahawan10kRecords === null
                ? []
                : getUppUsahawan10kStatusEntries(),
            type: "doughnut",
            mode: "usahawan10k",
            view: "usahawan10k",
            listLabel: "Usahawan 10K",
            label: "Bilangan usahawan",
            centerLabel: "Usahawan"
        }
    ];

    definitions.forEach(definition => {
        const canvas = chartGrid.querySelector(`#${definition.id}`);
        const card = canvas?.closest(".bpa-upp-additional-chart-card");
        const legend = card?.querySelector(`[data-upp-chart-legend="${definition.id}"]`);
        const message = card?.querySelector(`[data-upp-chart-message="${definition.id}"]`);
        if (!canvas || !card || !legend || !message) {
            throw new Error(`Komponen carta UPP tidak lengkap: ${definition.id}.`);
        }

        const labels = definition.entries.map(([category]) => category);
        const values = definition.entries.map(([, count]) => count);
        const colors = chartColors(labels, definition.mode);
        const emptyStatusIndex = labels.indexOf("(Kosong)");
        const completedStatusIndex = labels.findIndex(
            label => String(label).trim().toLocaleLowerCase() === "selesai"
        );
        if (definition.mode === "usahawan10k" && completedStatusIndex >= 0) {
            colors[completedStatusIndex] = "#4ade80";
        }
        if (definition.mode === "usahawan10k" && emptyStatusIndex >= 0) {
            colors[emptyStatusIndex] = "#94a3b8";
        }
        const total = values.reduce((sum, value) => sum + value, 0);
        const pieTotal = card.querySelector(`[data-upp-chart-total="${definition.id}"]`);
        if (pieTotal) pieTotal.textContent = total.toLocaleString();

        if (definition.id === "uppUsahawan10kStatusChart" && uppUsahawan10kRecords === null) {
            message.textContent = uppUsahawan10kLoadError ||
                "Memuatkan data Usahawan 10K...";
            message.hidden = false;
        } else if (definition.entries.length === 0) {
            message.textContent = "Tiada data untuk dipaparkan.";
            message.hidden = false;
        } else {
            message.hidden = true;
        }
        card.classList.toggle("bpa-upp-chart-no-data", definition.entries.length === 0);
        renderUppAdditionalChartLegend(
            legend,
            definition.entries,
            colors,
            total,
            definition.type === "doughnut",
            definition
        );

        const isPie = definition.type === "doughnut";
        const tooltipLabel = context => {
            const value = isPie ? context.parsed : context.parsed.x;
            if (isPie) {
                const percentage = total ? (value / total * 100).toFixed(1) : "0.0";
                return `Peratusan: ${percentage}% (${value.toLocaleString()})`;
            }
            return `Bilangan: ${value.toLocaleString()}`;
        };
        const options = {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: "rgba(0,0,0,0)",
                    titleColor: "rgba(255,255,255,0)",
                    bodyColor: "rgba(255,255,255,0)",
                    borderColor: "rgba(0,0,0,0)",
                    borderWidth: 0,
                    caretSize: 0,
                    displayColors: false,
                    callbacks: { label: tooltipLabel }
                }
            },
            onClick: (_event, elements) => {
                const entry = definition.entries[elements[0]?.index];
                if (entry) {
                    openUppAdditionalChartFilter(definition, entry[0]);
                }
            },
            animation: isPie
                ? {
                    duration: shouldAnimate ? 1100 : 0,
                    animateRotate: true,
                    animateScale: false,
                    easing: "easeOutQuart"
                }
                : { duration: shouldAnimate ? 1300 : 0, easing: "easeOutCubic" },
            transitions: {
                attach: { animation: { duration: 0 } },
                resize: { animation: { duration: 0 } }
            }
        };
        const dataset = {
            label: definition.label,
            data: values,
            backgroundColor: colors,
            borderColor: isPie ? "#ffffff" : colors,
            borderWidth: isPie ? 3 : 0,
            clip: isPie ? false : undefined,
            hoverOffset: isPie ? 12 : undefined
        };
        if (isPie) {
            options.layout = { padding: 14 };
            options.cutout = "64%";
        } else {
            options.indexAxis = "y";
            options.scales = {
                x: {
                    beginAtZero: true,
                    grid: { color: "rgba(148, 163, 184, .2)" },
                    ticks: { precision: 0, font: { size: 10 } }
                },
                y: {
                    beginAtZero: false,
                    grid: { display: false, color: "rgba(148, 163, 184, .2)" },
                    ticks: { autoSkip: false, font: { size: 10 } }
                }
            };
            options.animations = {
                x: {
                    from: context => context.chart.scales.x.getPixelForValue(0)
                }
            };
        }

        const existingChart = Chart.getChart(canvas);
        if (existingChart && existingChart.config.type === definition.type) {
            existingChart.data.labels = labels;
            existingChart.data.datasets[0] = dataset;
            Object.assign(existingChart.options, options);
            existingChart.update();
            return;
        }
        existingChart?.destroy();

        card.classList.add("bpa-ulk-chart-pending");
        const chart = new Chart(canvas, {
            type: definition.type,
            data: { labels, datasets: [dataset] },
            options: {
                ...options,
                ...(definition.indexAxis ? { indexAxis: definition.indexAxis } : {})
            },
            plugins: [
                dashboardChartTooltipPlugin,
                ulkParticipantChartEntranceVisibilityPlugin
            ]
        });
        ulkParticipantChartEntranceAnimations.set(chart, { ...options.animation });
        observeUlkParticipantChartEntrance(chart);
    });
    renderUppActivityStatusChart(chartGrid);
}

function activityChartColorWithOpacity(color, opacity) {
    const channels = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(color);
    if (!channels) return color;
    return `rgba(${Number.parseInt(channels[1], 16)}, ${Number.parseInt(channels[2], 16)}, ${Number.parseInt(channels[3], 16)}, ${opacity})`;
}

function getUppActivityStatusChartData() {
    const now = new Date();
    const year = uppActivityStatusMonth.getFullYear();
    const monthIndex = uppActivityStatusMonth.getMonth();
    const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
    const visibleDays = year === now.getFullYear() &&
        monthIndex === now.getMonth()
        ? now.getDate()
        : daysInMonth;
    const activityByUser = new Map();

    uppActivityStatusRecords.forEach(activity => {
        const username = String(activity.username || "").trim() || "Unknown";
        const day = Number(activity.day);
        const progressChange = Number(
            activity.progress_change ?? activity.progressChange ?? 0
        );
        if (
            !Number.isInteger(day) ||
            day < 1 ||
            day > daysInMonth ||
            !Number.isFinite(progressChange)
        ) return;

        if (!activityByUser.has(username)) {
            activityByUser.set(username, Array(daysInMonth).fill(0));
        }
        activityByUser.get(username)[day - 1] += progressChange;
    });

    const usernames = [...activityByUser.keys()].sort((first, second) =>
        first.localeCompare(second)
    );
    const colors = usernames.map((_, index) =>
        index === 0 ? "#9333ea" : chartPalette[(index - 1) % chartPalette.length]
    );
    const datasets = usernames.map((username, index) => {
        let cumulative = 0;
        const values = activityByUser.get(username);
        return {
            label: username,
            data: values.map((value, dayIndex) => {
                cumulative += value;
                return dayIndex < visibleDays ? cumulative : null;
            }),
            borderColor: activityChartColorWithOpacity(colors[index], 0.78),
            backgroundColor: activityChartColorWithOpacity(colors[index], 0.12),
            borderWidth: 2,
            tension: 0,
            fill: true,
            pointRadius: 3,
            pointHoverRadius: 6,
            pointHitRadius: 10,
            pointBackgroundColor: activityChartColorWithOpacity(colors[index], 0.16),
            pointBorderColor: activityChartColorWithOpacity(colors[index], 0.9),
            pointBorderWidth: 2,
            pointHoverBackgroundColor: colors[index],
            pointHoverBorderColor: "#ffffff",
            pointHoverBorderWidth: 3,
            hoverBorderWidth: 3,
            spanGaps: true
        };
    });
    const progressValues = datasets.flatMap(dataset =>
        dataset.data.filter(Number.isFinite)
    );
    const lowestProgress = progressValues.length
        ? Math.min(...progressValues)
        : 0;
    const highestProgress = progressValues.length
        ? Math.max(...progressValues)
        : 0;
    const axisPadding = Math.max(
        1,
        Math.ceil((highestProgress - lowestProgress) * 0.05)
    );

    return {
        labels: Array.from({ length: daysInMonth }, (_, index) => String(index + 1)),
        datasets,
        minimum: lowestProgress < 0 ? lowestProgress - axisPadding : 0,
        maximum: Math.max(10, highestProgress + axisPadding)
    };
}

function getUppActivityMonthKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function changeUppActivityStatusMonth(offset) {
    if (!Number.isInteger(offset) || ![-1, 1].includes(offset)) return;

    const targetMonth = new Date(
        uppActivityStatusMonth.getFullYear(),
        uppActivityStatusMonth.getMonth() + offset,
        1
    );
    const targetMonthKey = getUppActivityMonthKey(targetMonth);
    const currentMonthKey = getUppActivityMonthKey(new Date());
    if (
        targetMonth.getFullYear() < 2000 ||
        targetMonthKey > currentMonthKey ||
        (offset < 0 &&
            uppActivityStatusEarliestMonth &&
            targetMonthKey < uppActivityStatusEarliestMonth)
    ) return;

    loadUppActivityStatusDashboardChart(targetMonth);
}

function renderUppActivityStatusChart(chartGrid) {
    const canvas = chartGrid.querySelector("#uppActivityStatusChart");
    const card = canvas?.closest(".bpa-upp-additional-chart-card");
    const legend = card?.querySelector(
        '[data-upp-chart-legend="uppActivityStatusChart"]'
    );
    const message = card?.querySelector(
        '[data-upp-chart-message="uppActivityStatusChart"]'
    );
    if (!canvas || !card || !legend || !message) {
        throw new Error("Komponen carta Status Aktiviti UPP tidak lengkap.");
    }

    const monthLabel = card.querySelector("[data-upp-activity-month-label]");
    if (monthLabel) {
        monthLabel.textContent = new Intl.DateTimeFormat("ms-MY", {
            month: "long",
            year: "numeric"
        }).format(uppActivityStatusMonth);
    }
    const selectedMonthKey = getUppActivityMonthKey(uppActivityStatusMonth);
    const previousMonthButton = card.querySelector(
        '[data-upp-activity-month-offset="-1"]'
    );
    const nextMonthButton = card.querySelector(
        '[data-upp-activity-month-offset="1"]'
    );
    if (previousMonthButton && previousMonthButton.dataset.monthNavigationBound !== "true") {
        previousMonthButton.dataset.monthNavigationBound = "true";
        previousMonthButton.addEventListener("click", () =>
            changeUppActivityStatusMonth(-1)
        );
    }
    if (nextMonthButton && nextMonthButton.dataset.monthNavigationBound !== "true") {
        nextMonthButton.dataset.monthNavigationBound = "true";
        nextMonthButton.addEventListener("click", () =>
            changeUppActivityStatusMonth(1)
        );
    }
    if (previousMonthButton) {
        previousMonthButton.disabled = Boolean(
            uppActivityStatusEarliestMonth &&
            selectedMonthKey <= uppActivityStatusEarliestMonth
        );
    }
    if (nextMonthButton) {
        nextMonthButton.disabled =
            selectedMonthKey >= getUppActivityMonthKey(new Date());
    }

    const loaded = uppActivityStatusRecords !== null;
    const data = loaded
        ? getUppActivityStatusChartData()
        : { labels: [], datasets: [], minimum: 0, maximum: 10 };
    if (
        uppActivityStatusSelectedUser &&
        !data.datasets.some(
            dataset => dataset.label === uppActivityStatusSelectedUser
        )
    ) {
        uppActivityStatusSelectedUser = "";
    }
    const visibleDatasets = uppActivityStatusSelectedUser
        ? data.datasets.filter(
            dataset => dataset.label === uppActivityStatusSelectedUser
        )
        : data.datasets;
    const hasData = visibleDatasets.length > 0;
    const visibleProgressValues = visibleDatasets.flatMap(dataset =>
        dataset.data.filter(Number.isFinite)
    );
    const visibleLowestProgress = visibleProgressValues.length
        ? Math.min(...visibleProgressValues)
        : 0;
    const visibleHighestProgress = visibleProgressValues.length
        ? Math.max(...visibleProgressValues)
        : 0;
    const visibleAxisPadding = Math.max(
        1,
        Math.ceil((visibleHighestProgress - visibleLowestProgress) * 0.05)
    );
    const minimum = uppActivityStatusSelectedUser && visibleProgressValues.length
        ? visibleLowestProgress < 0
            ? visibleLowestProgress - visibleAxisPadding
            : 0
        : data.minimum;
    const maximum = uppActivityStatusSelectedUser && visibleProgressValues.length
        ? Math.max(10, visibleHighestProgress + visibleAxisPadding)
        : data.maximum;

    if (uppActivityStatusLoadError) {
        message.textContent = uppActivityStatusLoadError;
        message.hidden = false;
    } else if (!loaded) {
        message.textContent = "Memuatkan status aktiviti...";
        message.hidden = false;
    } else if (!hasData) {
        message.textContent = "Tiada data untuk dipaparkan.";
        message.hidden = false;
    } else {
        message.hidden = true;
    }
    card.classList.toggle("bpa-upp-chart-no-data", !hasData);

    const activityEntries = data.datasets.map(dataset => {
        const values = dataset.data.filter(Number.isFinite);
        return [dataset.label, values[values.length - 1] || 0];
    });
    const activityDefinition = {
        id: "uppActivityStatusChart",
        mode: "activity",
        view: "activity",
        listLabel: "aktiviti pengguna"
    };
    renderUppAdditionalChartLegend(
        legend,
        activityEntries,
        data.datasets.map(dataset => dataset.borderColor),
        0,
        false,
        activityDefinition
    );

    const existingChart = Chart.getChart(canvas);
    if (!hasData) {
        existingChart?.destroy();
        return;
    }

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { intersect: false, mode: "index", axis: "x" },
        onClick: (event, _elements, chart) => {
            const nearest = chart.getElementsAtEventForMode(
                event,
                "nearest",
                { intersect: false },
                true
            )[0];
            const username = visibleDatasets[nearest?.datasetIndex]?.label;
            if (username) {
                openUppAdditionalChartFilter(activityDefinition, username);
            }
        },
        plugins: {
            legend: { display: false },
            tooltip: {
                mode: "index",
                intersect: false,
                backgroundColor: "rgba(15, 23, 42, .94)",
                titleColor: "#ffffff",
                bodyColor: "#e2e8f0",
                borderColor: "rgba(255,255,255,.16)",
                borderWidth: 1,
                caretSize: 5,
                displayColors: false,
                callbacks: {
                    title: items => {
                        const day = Number(items[0]?.label);
                        if (!Number.isInteger(day)) return "";

                        return new Intl.DateTimeFormat("ms-MY", {
                            day: "numeric",
                            month: "long",
                            year: "numeric"
                        }).format(new Date(
                            uppActivityStatusMonth.getFullYear(),
                            uppActivityStatusMonth.getMonth(),
                            day
                        ));
                    },
                    label: context =>
                        `${context.dataset.label}: ${context.raw} progres terkumpul`
                }
            }
        },
        scales: {
            x: {
                ticks: { maxTicksLimit: 12, font: { size: 10 } },
                title: { display: true, text: "HARI" },
                grid: { color: "rgba(148, 163, 184, .2)" }
            },
            y: {
                beginAtZero: true,
                min: minimum,
                max: maximum,
                title: { display: true, text: "PROGRES TERKUMPUL" },
                grid: { color: "rgba(148, 163, 184, .2)" },
                ticks: { precision: 0 }
            }
        },
        animation: {
            duration: shouldReduceDashboardMotion() ? 0 : 900,
            easing: "easeOutCubic"
        },
        transitions: {
            attach: { animation: { duration: 0 } },
            resize: { animation: { duration: 0 } }
        }
    };

    if (existingChart?.config.type === "line") {
        existingChart.data.labels = data.labels;
        existingChart.data.datasets = visibleDatasets;
        Object.assign(existingChart.options, options);
        existingChart.update();
        return;
    }
    existingChart?.destroy();
    card.classList.add("bpa-ulk-chart-pending");
    const chart = new Chart(canvas, {
        type: "line",
        data: { labels: data.labels, datasets: visibleDatasets },
        options,
        plugins: [
            dashboardChartTooltipPlugin,
            ulkParticipantChartEntranceVisibilityPlugin
        ]
    });
    ulkParticipantChartEntranceAnimations.set(chart, { ...options.animation });
    observeUlkParticipantChartEntrance(chart);
}

function loadUppActivityStatusDashboardChart(requestedMonth = uppActivityStatusMonth) {
    const chartGrid = document.querySelector(
        ".bpa-unit-dashboard-page--participants .bpa-upp-additional-chart-grid"
    );
    if (!chartGrid || !window.Chart) return Promise.resolve(false);

    const targetMonth = new Date(
        requestedMonth.getFullYear(),
        requestedMonth.getMonth(),
        1
    );
    const monthKey = getUppActivityMonthKey(targetMonth);
    if (
        uppActivityStatusRecords !== null &&
        uppActivityStatusLoadedMonth === monthKey
    ) {
        uppActivityStatusMonth = targetMonth;
        uppActivityStatusLoadError = "";
        renderUppActivityStatusChart(chartGrid);
        return Promise.resolve(true);
    }
    if (
        uppActivityStatusChartLoadPromise &&
        uppActivityStatusRequestedMonth === monthKey
    ) return uppActivityStatusChartLoadPromise;

    const requestId = ++uppActivityStatusRequestId;
    uppActivityStatusRequestedMonth = monthKey;
    uppActivityStatusLoadError = "";
    if (uppActivityStatusRecords === null) {
        renderUppActivityStatusChart(chartGrid);
    } else {
        const message = chartGrid.querySelector(
            '[data-upp-chart-message="uppActivityStatusChart"]'
        );
        if (message) message.hidden = true;
    }
    const requestPromise = (async () => {
        try {
            const url = typeof window.appUrl === "function"
                ? window.appUrl(
                    `/api/user/activity/month?month=${encodeURIComponent(monthKey)}`
                )
                : `/api/user/activity/month?month=${encodeURIComponent(monthKey)}`;
            const response = await fetch(url, {
                credentials: "same-origin",
                cache: "no-store"
            });
            if (!response.ok) {
                throw new Error(response.status === 403
                    ? "Tiada kebenaran untuk memaparkan Status Aktiviti."
                    : `Status Aktiviti gagal dimuatkan (HTTP ${response.status}).`);
            }
            const payload = await response.json();
            if (requestId !== uppActivityStatusRequestId) return false;
            if (!payload?.success || !Array.isArray(payload.activities)) {
                throw new Error("Data Status Aktiviti tidak sah.");
            }

            uppActivityStatusMonth = targetMonth;
            uppActivityStatusRecords = payload.activities;
            uppActivityStatusLoadedMonth = monthKey;
            uppActivityStatusEarliestMonth = String(
                payload.earliestActivityMonth || ""
            );
            const activeChartGrid = document.querySelector(
                ".bpa-unit-dashboard-page--participants .bpa-upp-additional-chart-grid"
            );
            if (activeChartGrid) renderUppActivityStatusChart(activeChartGrid);
            return true;
        } catch (error) {
            if (requestId !== uppActivityStatusRequestId) return false;
            uppActivityStatusLoadError =
                error.message || "Status Aktiviti gagal dimuatkan.";
            console.error("UPP activity status chart load error:", error);
            const activeChartGrid = document.querySelector(
                ".bpa-unit-dashboard-page--participants .bpa-upp-additional-chart-grid"
            );
            if (activeChartGrid) renderUppActivityStatusChart(activeChartGrid);
            return false;
        } finally {
            if (requestId === uppActivityStatusRequestId) {
                uppActivityStatusChartLoadPromise = null;
                uppActivityStatusRequestedMonth = "";
            }
        }
    })();

    uppActivityStatusChartLoadPromise = requestPromise;
    return requestPromise;
}

function loadUppUsahawan10kDashboardCharts() {
    const chartGrid = document.querySelector(
        ".bpa-unit-dashboard-page--participants .bpa-upp-additional-chart-grid"
    );
    if (!chartGrid) return Promise.resolve(false);
    if (uppUsahawan10kRecords !== null) {
        renderUppAdditionalDashboardCharts();
        return Promise.resolve(true);
    }
    if (uppUsahawan10kChartLoadPromise) return uppUsahawan10kChartLoadPromise;

    uppUsahawan10kLoadError = "";
    renderUppAdditionalDashboardCharts();
    uppUsahawan10kChartLoadPromise = (async () => {
        try {
            const response = await fetch("/api/usahawan-10k", { cache: "no-store" });
            if (!response.ok) {
                throw new Error(response.status === 403
                    ? "Tiada kebenaran untuk memaparkan carta Usahawan 10K."
                    : `Carta Usahawan 10K gagal dimuatkan (HTTP ${response.status}).`);
            }
            const payload = await response.json();
            if (!Array.isArray(payload?.records)) {
                throw new Error("Data carta Usahawan 10K tidak sah.");
            }
            uppUsahawan10kRecords = payload.records;
            renderUppAdditionalDashboardCharts();
            return true;
        } catch (error) {
            uppUsahawan10kLoadError =
                error.message || "Carta Usahawan 10K gagal dimuatkan.";
            console.error("UPP Usahawan 10K chart load error:", error);
            renderUppAdditionalDashboardCharts();
            return false;
        } finally {
            uppUsahawan10kChartLoadPromise = null;
        }
    })();

    return uppUsahawan10kChartLoadPromise;
}

function updateUppRecipientDashboardCharts(animate = false) {
    if (!recipientRowsLoaded || !isUppStackedChartsEnabled()) return;
    const categorySelect = document.getElementById("uppRecipientChartCategorySelect");
    if (categorySelect) {
        uppRecipientChartCategory = categorySelect.value === "pekerjaan"
            ? "pekerjaan"
            : "status";
    }

    const section = document.getElementById("uppRecipientChartsSection");
    const participantPage = section?.closest('[data-bpa-unit-dashboard-page="peserta"]');
    if (!section || participantPage?.hidden) return;
    const categoryLabel = uppRecipientChartCategory === "pekerjaan"
        ? "Status Pekerjaan"
        : "Status";
    const lowerCategoryLabel = categoryLabel.toLocaleLowerCase();
    [
        ["uppRecipientPieTitle", `Taburan ${categoryLabel} Penerima Bantuan`],
        ["uppRecipientPieDescription", `Peratus dan jumlah penerima bagi setiap ${lowerCategoryLabel}.`],
        ["uppRecipientBarTitle", `Bilangan Penerima Mengikut ${categoryLabel}`],
        ["uppRecipientBarDescription", `Jumlah penerima bantuan dalam setiap kategori ${lowerCategoryLabel}.`]
    ].forEach(([id, text]) => {
        const element = document.getElementById(id);
        if (element) element.textContent = text;
    });

    const filteredRows = selectedPIC
        ? recipientRows.filter(row => String(row[6] ?? "").trim() === selectedPIC)
        : recipientRows;
    const countBadge = document.getElementById("uppRecipientCountBadge");
    if (countBadge) {
        const count = filteredRows.length.toLocaleString();
        const badgeValue = `${count} penerima`;
        if (animate) {
            animateDashboardStatNumber(countBadge, badgeValue, 1900, true, true);
        } else {
            const frame = statNumberAnimationFrames.get(countBadge);
            if (frame !== undefined) {
                window.cancelAnimationFrame(frame);
                statNumberAnimationFrames.delete(countBadge);
            }
            countBadge.textContent = badgeValue;
        }
        countBadge.setAttribute("aria-label", `Jumlah penerima: ${count}`);
    }

    if (section.hidden) return;

    const pieCanvas = document.getElementById("uppRecipientPieChart");
    const barCanvas = document.getElementById("uppRecipientBarChart");
    const pieLegendElement = document.getElementById("uppRecipientPieLegend");
    const barLegendElement = document.getElementById("uppRecipientBarLegend");
    if (
        !pieCanvas?.isConnected ||
        !barCanvas?.isConnected ||
        !pieLegendElement ||
        !barLegendElement ||
        !window.Chart
    ) {
        throw new Error("Komponen carta penerima UPP tidak lengkap.");
    }

    const entries = getUppRecipientCategoryEntries();
    const noDataMessage = document.getElementById("uppRecipientChartsNoData");
    const hasCategoryData = entries.length > 0;
    section.classList.toggle("bpa-upp-recipient-charts-empty", !hasCategoryData);
    if (noDataMessage) {
        noDataMessage.textContent =
            `Tiada data ${lowerCategoryLabel} penerima untuk dipaparkan.`;
        noDataMessage.hidden = hasCategoryData;
    }
    const labels = entries.map(([label]) => label);
    const values = entries.map(([, count]) => count);
    const colors = chartColors(labels, "recipients");
    const total = values.reduce((sum, value) => sum + value, 0);
    const pieTotal = document.getElementById("uppRecipientPieTotal");
    const pieTotalValue = total.toLocaleString();
    if (pieTotal) {
        if (animate && pieTotal.textContent.trim() !== pieTotalValue) {
            animateDashboardStatNumber(pieTotal, pieTotalValue, 1900);
        } else {
            pieTotal.textContent = pieTotalValue;
        }
    }

    const pieChartClick = (event, elements) => {
        const category = entries[elements[0]?.index]?.[0];
        if (category) openUppRecipientChartFilter(category);
    };
    const pieChartTooltip = context => {
        const percentage = total ? (context.parsed / total * 100).toFixed(1) : "0.0";
        return `Peratusan: ${percentage}% (${context.parsed.toLocaleString()})`;
    };
    uppRecipientPieChart = getUppRecipientChart(pieCanvas, uppRecipientPieChart);
    if (uppRecipientPieChart) {
        uppRecipientPieChart.options.onClick = pieChartClick;
        uppRecipientPieChart.options.animation = {
            ...uppRecipientPieChart.options.animation,
            duration: shouldReduceDashboardMotion() ? 0 : 1100,
            animateRotate: true,
            animateScale: false,
            easing: "easeOutQuart"
        };
        uppRecipientPieChart.options.plugins.tooltip.callbacks.label = pieChartTooltip;
        uppRecipientPieChart.data.labels = labels;
        uppRecipientPieChart.data.datasets[0].data = values;
        uppRecipientPieChart.data.datasets[0].backgroundColor = colors;
        uppRecipientPieChart.update();
    } else {
        uppRecipientPieChart = new Chart(pieCanvas, {
            type: "doughnut",
            data: {
                labels,
                datasets: [{
                    data: values,
                    backgroundColor: colors,
                    borderWidth: 3,
                    clip: false,
                    hoverOffset: 12
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                layout: { padding: 14 },
                cutout: "64%",
                onClick: pieChartClick,
                plugins: {
                    legend: { display: false },
                    tooltip: { callbacks: { label: pieChartTooltip } }
                },
                animation: {
                    duration: shouldReduceDashboardMotion() ? 0 : 1100,
                    animateRotate: true,
                    animateScale: false,
                    easing: "easeOutQuart"
                },
                transitions: {
                    attach: { animation: { duration: 0 } },
                    resize: { animation: { duration: 0 } }
                }
            }
        });
    }

    const barChartClick = (event, elements) => {
        const category = entries[elements[0]?.index]?.[0];
        if (category) openUppRecipientChartFilter(category);
    };
    uppRecipientBarChart = getUppRecipientChart(barCanvas, uppRecipientBarChart);
    if (uppRecipientBarChart) {
        uppRecipientBarChart.options.onClick = barChartClick;
        uppRecipientBarChart.options.animation = {
            ...uppRecipientBarChart.options.animation,
            duration: shouldReduceDashboardMotion() ? 0 : 1300,
            easing: "easeOutCubic"
        };
        uppRecipientBarChart.data.labels = labels;
        uppRecipientBarChart.data.datasets[0].data = values;
        uppRecipientBarChart.data.datasets[0].backgroundColor = colors;
        uppRecipientBarChart.update();
    } else {
        uppRecipientBarChart = new Chart(barCanvas, {
            type: "bar",
            data: {
                labels,
                datasets: [{
                    label: "Kuantiti",
                    data: values,
                    backgroundColor: colors,
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                onClick: barChartClick,
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        callbacks: {
                            label: context => `Bilangan: ${context.parsed.y.toLocaleString()}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { display: !shouldHideBarXAxisLabels(labels, barCanvas) }
                    },
                    y: { beginAtZero: true, ticks: { precision: 0 } }
                },
                animation: {
                    duration: shouldReduceDashboardMotion() ? 0 : 1300,
                    easing: "easeOutCubic"
                },
                transitions: {
                    attach: { animation: { duration: 0 } },
                    resize: { animation: { duration: 0 } }
                },
                animations: {
                    y: {
                        from: context => context.chart.scales.y.getPixelForValue(0)
                    }
                }
            }
        });
    }

    renderCategoryLegend(pieLegendElement, entries, true, undefined, "recipients");
    renderCategoryLegend(barLegendElement, entries, false, undefined, "recipients");
    renderUppRecipientDashboardLegend(entries);
    renderUppAdditionalDashboardCharts();
}

function loadUppRecipientDashboardCharts() {
    const section = document.getElementById("uppRecipientChartsSection");
    const participantPage = section?.closest('[data-bpa-unit-dashboard-page="peserta"]');
    if (!section || !participantPage || participantPage.hidden) {
        return Promise.resolve(false);
    }
    loadUppUsahawan10kDashboardCharts();
    loadUppActivityStatusDashboardChart();

    const loading = document.getElementById("uppRecipientChartsLoading");
    const chartSection = document.getElementById("uppRecipientChartsSection");
    const legendSection = document.getElementById("uppRecipientLegendSection");
    const errorMessage = document.getElementById("uppRecipientChartsError");
    const renderCharts = () => {
        loading.hidden = true;
        errorMessage.hidden = true;
        chartSection.classList.remove("bpa-upp-recipient-charts-pending");
        chartSection.hidden = false;
        legendSection.hidden = false;
        populatePICFilter();
        updateUppRecipientDashboardCharts(true);
    };

    if (recipientRowsLoaded) {
        renderCharts();
        return Promise.resolve(true);
    }
    if (uppRecipientChartLoadPromise) return uppRecipientChartLoadPromise;

    chartSection.classList.add("bpa-upp-recipient-charts-pending");
    chartSection.hidden = false;
    loading.hidden = false;
    errorMessage.hidden = true;
    uppRecipientChartLoadPromise = (async () => {
        try {
            const response = await fetch("/api/penerima-bantuan", { cache: "no-store" });
            if (!response.ok) {
                throw new Error("Gagal memuatkan data penerima UPP.");
            }
            const payload = await response.json();
            if (!Array.isArray(payload?.recipients)) {
                throw new Error("Data penerima UPP tidak sah.");
            }

            recipientRows = payload.recipients.map(recipient => [
                recipient.nama || "",
                recipient.kadPengenalan || "",
                recipient.telefon || "",
                recipient.email || "",
                recipient.status || "",
                recipient.catatan || "",
                recipient.pic || "",
                recipient.statusPekerjaan || ""
            ]);
            recipientRowsLoaded = true;
            renderCharts();
            return true;
        } catch (error) {
            loading.hidden = true;
            errorMessage.textContent = error.message || "Carta penerima UPP gagal dimuatkan.";
            errorMessage.hidden = false;
            console.error("UPP recipient chart load error:", error);
            return false;
        } finally {
            uppRecipientChartLoadPromise = null;
        }
    })();

    return uppRecipientChartLoadPromise;
}

window.loadUppRecipientDashboardCharts = loadUppRecipientDashboardCharts;
window.updateUppRecipientDashboardCharts = updateUppRecipientDashboardCharts;

function animateDashboardLegendContent(force = false) {
    if (!dashboardLegendList || dashboardLegendList.closest("[hidden]")) return;
    if (dashboardLegendEntryPending && !force) return;
    if (force) dashboardLegendEntryPending = false;

    animateDashboardLegendItems(dashboardLegendList);
}

function animateDashboardLegendItems(list) {
    if (!list || list.closest("[hidden]")) return;

    const items = [...list.children];
    if (items.some(item => item.classList.contains("dashboard-legend-content-enter"))) {
        return;
    }

    items.forEach((item, index) => {
        item.classList.remove("dashboard-legend-content-enter");
        item.style.setProperty(
            "--dashboard-legend-enter-delay",
            `${Math.min(index, 8) * 35}ms`
        );
        void item.offsetWidth;
        item.classList.add("dashboard-legend-content-enter");
        item.addEventListener("animationend", () => {
            item.classList.remove("dashboard-legend-content-enter");
            item.style.removeProperty("--dashboard-legend-enter-delay");
        }, { once: true });
    });
}

window.animateDashboardLegendContent = animateDashboardLegendContent;

function destroyCharts() {
    pieChartExitVersion += 1;
    pieChartExitInProgress = false;

    [lineChart, barChart, pieChart, uppRecipientPieChart, uppRecipientBarChart].forEach(chart => {
        if (chart) {
            chart.destroy();
        }
    });

    lineChart = null;
    barChart = null;
    barChartViewKey = null;
    pieChart = null;
    uppRecipientPieChart = null;
    uppRecipientBarChart = null;

    lineLegend.innerHTML =
        "";

    barLegend.innerHTML =
        "";

    pieLegend.innerHTML =
        "";
    if (dashboardLegendList) {
        dashboardLegendList.innerHTML = "";
    }
    document.getElementById("uppRecipientPieLegend")?.replaceChildren();
    document.getElementById("uppRecipientBarLegend")?.replaceChildren();
    document.getElementById("uppRecipientDashboardLegendList")?.replaceChildren();

    updatePieTotal(0);
}

function updateCharts(animateEntrance = false, animateDataInPlace = false) {
    updateBarChart(animateEntrance, animateDataInPlace);
    updatePieChart(animateEntrance, animateDataInPlace);
    syncUnitParticipantEmptyState();
}

function syncUnitParticipantEmptyState() {
    const section = document.querySelector(".bpa-unit-participant-charts");
    const barCanvas = section?.querySelector("#barChart");
    const wrapper = barCanvas?.closest(".chart-wrapper");
    if (!section || !barCanvas || !wrapper || !dashboardRowsLoaded) return;

    let noData = wrapper.querySelector("#barChartNoData");
    if (!noData) {
        noData = document.createElement("div");
        noData.id = "barChartNoData";
        noData.className = "bpa-unit-participant-no-data";
        noData.setAttribute("role", "status");
        noData.textContent = "Tiada penyertaan program";
        wrapper.append(noData);
    }

    const hasParticipantData = getParticipantUnitFilteredRows().length > 0;
    wrapper.style.display = "";
    barCanvas.hidden = !hasParticipantData;
    noData.hidden = hasParticipantData;

    const legendSection = section.querySelector(
        "#dashboardLegendSection, #uppDashboardLegendSection"
    );
    if (legendSection) legendSection.hidden = !hasParticipantData;
}

function updateChartsForParticipantYearChange() {
    barChart?.resize();
    pieChart?.resize();
    updateCharts(false, true);
}

function animatePieChartOut(chart) {
    if (pieChartExitInProgress) {
        return;
    }

    const isUnitDashboardChart = Boolean(
        chart.canvas.closest(".bpa-unit-participant-charts")
    );
    if (shouldReduceDashboardMotion(isUnitDashboardChart)) {
        chart.destroy();
        if (pieChart === chart) {
            pieChart = null;
        }
        updatePieChart(true);
        return;
    }

    pieChartExitInProgress = true;
    const transitionVersion = ++pieChartExitVersion;
    const canvas = chart.canvas;
    chart.options.animation = {
        ...chart.options.animation,
        duration: 1100,
        animateRotate: true,
        animateScale: false,
        onComplete: () => {
            if (transitionVersion !== pieChartExitVersion) {
                return;
            }

            if (Chart.getChart(canvas) === chart) {
                chart.destroy();
            }
            if (pieChart === chart) {
                pieChart = null;
            }
            pieChartExitInProgress = false;

            if (canvas.isConnected) {
                updatePieChart(true);
            }
        }
    };
    chart.data.datasets[0].data = chart.data.labels.map(() => 0);
    chart.update();
}

function updateBarChart(animateEntrance = false, animateDataInPlace = false) {
    barLegend.innerHTML =
        "";

    const section =
        document.getElementById(
            "barChartSection"
        );

    if (!section) {
        return;
    }

    const canvas = document.getElementById("barChart");
    if (!canvas) {
        return;
    }

    const registeredChart = Chart.getChart(canvas);
    if (barChart !== registeredChart) {
        barChart = registeredChart || null;
    }

    const wrapper =
        section.querySelector(
            ".chart-wrapper"
        );

    const legend =
        section.querySelector(
            ".chart-legend"
        );
    const isUnitDashboardChart = Boolean(
        canvas.closest(".bpa-unit-participant-charts")
    );
    const chartCategory = dashboardMode === "participants" ? "program" : "status";
    const barTitle = document.getElementById("barChartTitle");
    const barDescription = document.getElementById("barChartDescription");
    const backButton = document.getElementById("programChartBackButton");
    updateUnitBarChartCountBadge(barTitle);
    const isProgramDrilldown = dashboardMode === "participants" && Boolean(participantProgramDrilldown);
    const shouldShowBackButton = isProgramDrilldown;
    const shouldAnimateBackButton = Boolean(backButton && backButton.hidden && shouldShowBackButton);
    if (dashboardMode === "participants") {
        updateDashboardChartHeader(
            barTitle,
            isProgramDrilldown
                ? participantProgramDrilldown.label
                : "Bilangan Peserta Mengikut Program",
            barDescription,
            isProgramDrilldown
                ? selectedParticipantUnit === "ULK"
                    ? "Pecahan peserta mengikut Siri/Batch bagi program dipilih."
                    : "Pilih program mengikut tahun untuk melihat peserta."
                : selectedParticipantUnit === "ULK"
                    ? "Program dengan nama yang sama digabungkan. Pilih program untuk melihat pecahan mengikut Siri/Batch."
                    : "Program dengan nama yang sama digabungkan. Pilih program untuk melihat pecahan mengikut tahun."
        );
        if (backButton) backButton.hidden = !shouldShowBackButton;
    } else if (backButton) {
        backButton.hidden = true;
        if (chartViewToggle) chartViewToggle.hidden = false;
    }
    if (shouldAnimateBackButton) {
        backButton.classList.remove("bpa-upp-back-button-enter");
        void backButton.offsetWidth;
        backButton.classList.add("bpa-upp-back-button-enter");
        backButton.addEventListener("animationend", event => {
            if (event.target === backButton && event.animationName === "bpa-upp-back-button-enter") {
                backButton.classList.remove("bpa-upp-back-button-enter");
            }
        }, { once: true });
    }
    const barIndex = getHeaders().findIndex(
        header => String(header).trim().toLowerCase() === chartCategory
    );
    const clearUnitChartInPlace = () => {
        if (!isUnitDashboardChart || !animateDataInPlace || !barChart) return false;

        finishDashboardBarChartEntrance(canvas);
        barChart.options.animation = {
            ...barChart.options.animation,
            duration: shouldReduceDashboardMotion(isUnitDashboardChart) ? 0 : 1300,
            easing: "easeOutCubic"
        };
        barChart.data.labels = [];
        barChart.data.datasets[0].data = [];
        barChart.data.datasets[0].backgroundColor = [];
        barChart.update();
        barChartViewKey = null;
        wrapper.style.display = "";
        legend.style.display = "none";
        return true;
    };

    if (!currentRows.length || barIndex < 0) {
        if (clearUnitChartInPlace()) return;
        if (barChart) {
            finishDashboardBarChartEntrance(barChart.canvas);
            barChart.destroy();
            barChart = null;
        }

        wrapper.style.display =
            "none";

        legend.style.display =
            "none";
        barChartViewKey = null;

        return;
    }

    wrapper.style.display =
        "";

    legend.style.display =
        "";

    const columnIndex =
        Number(barIndex);

    const entries = dashboardMode === "participants"
        ? getParticipantProgramChartEntries(columnIndex)
        : getCategoryCounts(columnIndex);

    if (!entries.length) {
        if (clearUnitChartInPlace()) return;
        if (barChart) {
            finishDashboardBarChartEntrance(barChart.canvas);
            barChart.destroy();
            barChart = null;
        }
        barChartViewKey = null;
        return;
    }

    const labels = entries.map(([label]) => label);
    const values = entries.map(([, count]) => count);
    const viewKey = `${dashboardMode}:${selectedPIC}:${selectedParticipantUnit}:${selectedParticipantYear}:${participantProgramDrilldown?.key || ""}`;
    const hasSameData = barChart &&
        barChartViewKey === viewKey &&
        barChart.data.labels.length === labels.length &&
        labels.every((label, index) => barChart.data.labels[index] === label) &&
        barChart.data.datasets[0]?.data.length === values.length &&
        values.every((value, index) => barChart.data.datasets[0].data[index] === value);

    if (hasSameData && !animateEntrance && !animateDataInPlace) {
        barChart.resize();
        barChart.options.scales.x.ticks.display =
            !shouldHideBarXAxisLabels(labels, canvas);
        barChart.update("none");
        renderCategoryLegend(
            barLegend,
            entries,
            false
        );
        barChartViewKey = viewKey;
        return;
    }

    if (barChart && animateDataInPlace) {
        finishDashboardBarChartEntrance(canvas);
        barChart.setActiveElements([]);
        const shouldAnimate = !shouldReduceDashboardMotion(isUnitDashboardChart);
        barChart.options.animation = {
            ...barChart.options.animation,
            duration: shouldAnimate ? 1300 : 0,
            easing: "easeOutCubic"
        };
        barChart.options.onClick = (event, elements) => {
            handleChartEntrySelection(
                entries[elements[0]?.index],
                columnIndex
            );
        };
        barChart.options.scales.x.ticks.display =
            !shouldHideBarXAxisLabels(labels, canvas);
        barChart.data.labels = labels;
        barChart.data.datasets[0].data = values;
        barChart.data.datasets[0].backgroundColor = chartColors(labels);
        if (hasSameData && shouldAnimate) barChart.reset();
        barChart.update();
        barChartViewKey = viewKey;
        renderCategoryLegend(barLegend, entries, false);
        return;
    }

    if (barChart) {
        finishDashboardBarChartEntrance(barChart.canvas);
        barChart.destroy();
        barChart = null;
    }

    const shouldAnimate = !shouldReduceDashboardMotion(isUnitDashboardChart);
    if (shouldAnimate) {
        canvas.classList.add("dashboard-chart-animating");
        barChartEntranceTimeout = window.setTimeout(
            () => finishDashboardBarChartEntrance(canvas),
            1400
        );
    } else {
        finishDashboardBarChartEntrance(canvas);
    }
    barChart = new Chart(
        canvas,
        {
            type: "bar",
            data: {
                labels,
                datasets: [{
                    label: "Kuantiti",
                    data: shouldAnimate ? values.map(() => 0) : values,
                    backgroundColor: chartColors(labels),
                    borderWidth: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                onClick: (event, elements) => {
                    handleChartEntrySelection(
                        entries[elements[0]?.index],
                        columnIndex
                    );
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: "rgba(0,0,0,0)",
                        titleColor: "rgba(255,255,255,0)",
                        bodyColor: "rgba(255,255,255,0)",
                        borderColor: "rgba(0,0,0,0)",
                        borderWidth: 0,
                        caretSize: 0,
                        callbacks: {
                            label: context =>
                                `Bilangan: ${context.parsed.y.toLocaleString()}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            display: !shouldHideBarXAxisLabels(labels, canvas)
                        }
                    },
                    y: { beginAtZero: true, ticks: { precision: 0 } }
                },
                animation: {
                    duration: shouldAnimate ? 1300 : 0,
                    easing: "easeOutCubic"
                },
                transitions: {
                    attach: { animation: { duration: 0 } },
                    resize: { animation: { duration: 0 } }
                },
                animations: {
                    y: {
                        from: context => context.chart.scales.y.getPixelForValue(0)
                    }
                }
            },
            plugins: [barHoverLiftPlugin, dashboardChartTooltipPlugin]
        }
    );

    if (shouldAnimate) {
        barChart.data.datasets[0].data = values;
        barChart.update();
    }

    barChartViewKey = viewKey;
    renderCategoryLegend(
        barLegend,
        entries,
        false
    );
}

function updateDashboardChartHeader(title, titleText, description, descriptionText) {
    let changed = false;
    [
        [title, titleText],
        [description, descriptionText]
    ].forEach(([element, text]) => {
        if (!element || element.textContent === text) return;
        element.textContent = text;
        changed = true;
    });

    if (!changed) return;
    if (shouldSkipDashboardChartHeaderTransition()) return;

    [title, description].filter(Boolean).forEach(element => {
        element.classList.remove("bpa-upp-chart-header-text-enter");
        void element.offsetWidth;
        element.classList.add("bpa-upp-chart-header-text-enter");
        element.addEventListener("animationend", event => {
            if (
                event.target === element
                && event.animationName === "bpa-upp-chart-header-text-enter"
            ) {
                element.classList.remove("bpa-upp-chart-header-text-enter");
            }
        }, { once: true });
    });
}

function shouldSkipDashboardChartHeaderTransition() {
    return document.querySelector(".bpa-shell-page.dashboard-page")
        ?.dataset.suppressChartHeaderTransition === "true";
}

function updateUnitBarChartCountBadge(title, forceAnimation = false) {
    if (!title) return;
    const isUppDashboard = Boolean(document.querySelector(".bpa-upp-dashboard-title"));
    const isUnitParticipantChart = Boolean(title.closest(".bpa-unit-participant-charts"));
    if (!isUppDashboard && !isUnitParticipantChart) return;

    const header = title.closest(".bpa-unit-participant-charts")
        ?.querySelector(".bpa-upp-participant-chart-tools")
        || title.closest("#chartsSection")
            ?.querySelector(".bpa-upp-participant-chart-tools")
        || title.closest(".card-header-custom");
    if (!header) return;

    const participantBadge = header.querySelector(
        ".bpa-unit-chart-count-badge:not(#uppRecipientCountBadge)"
    );
    let badge = participantBadge;
    if (!badge) {
        badge = document.createElement("span");
        badge.className = "bpa-unit-chart-count-badge";
        const backButton = header.querySelector("#programChartBackButton");
        if (header.classList.contains("bpa-upp-participant-chart-tools")) {
            header.append(badge);
        } else {
            header.insertBefore(badge, backButton);
        }
    }

    const isParticipants = dashboardMode === "participants";
    const count = document.getElementById(
        isParticipants ? "totalParticipants" : "totalRecipients"
    );
    let value = count?.getAttribute("aria-label") || count?.textContent.trim() || "";
    if (isParticipants && (isUnitParticipantChart || isUppDashboard)) {
        if (participantProgramDrilldown) {
            const programColumnIndex = getHeaders().findIndex(
                header => String(header).trim().toLowerCase() === "program"
            );
            const selectedProgram = programColumnIndex < 0
                ? null
                : getParticipantProgramChartEntries(programColumnIndex, true)
                    .find(entry => entry[2] === participantProgramDrilldown.key);
            value = (selectedProgram?.[1] || 0).toLocaleString();
        } else {
            const selectedYear = selectedParticipantYear;
            value = getParticipantUnitFilteredRows()
                .filter(row => !selectedYear || participantMatchesYearFilter(row))
                .length
                .toLocaleString();
        }
    }

    badge.hidden = !value || value === "—";
    if (badge.hidden) return;

    const label = isParticipants ? "peserta" : "penerima";
    const badgeValue = `${value} ${label}`;
    if (isParticipants && value === "0") {
        const frame = statNumberAnimationFrames.get(badge);
        if (frame !== undefined) {
            window.cancelAnimationFrame(frame);
            statNumberAnimationFrames.delete(badge);
        }
        badge.dataset.jumbleTarget = badgeValue;
        badge.textContent = badgeValue;
        badge.setAttribute("aria-label", `Jumlah ${label}: ${value}`);
        return;
    }

    if (isParticipants) {
        if (forceAnimation || badge.dataset.jumbleTarget !== badgeValue) {
            badge.dataset.jumbleTarget = badgeValue;
            if (forceAnimation || badge.textContent.trim() !== badgeValue) {
                if (window.bpaDashboardUnitEntryNumberTransition) {
                    const frame = statNumberAnimationFrames.get(badge);
                    if (frame !== undefined) {
                        window.cancelAnimationFrame(frame);
                        statNumberAnimationFrames.delete(badge);
                    }
                    badge.textContent = badgeValue;
                } else {
                    animateDashboardStatNumber(
                        badge,
                        badgeValue,
                        1900,
                        isUnitParticipantChart,
                        true
                    );
                }
            }
        }
    } else {
        const frame = statNumberAnimationFrames.get(badge);
        if (frame !== undefined) {
            window.cancelAnimationFrame(frame);
            statNumberAnimationFrames.delete(badge);
        }
        delete badge.dataset.jumbleTarget;
        badge.textContent = badgeValue;
        badge.removeAttribute("aria-label");
    }
    badge.setAttribute(
        "aria-label",
        `Jumlah ${label}: ${value}`
    );
}

function animateDashboardChartHeaders() {
    if (
        shouldReduceDashboardMotion() ||
        shouldSkipDashboardChartHeaderTransition()
    ) {
        return;
    }

    [
        "pieChartTitle",
        "pieChartDescription",
        "barChartTitle",
        "barChartDescription"
    ].forEach(id => {
        const element = document.getElementById(id);
        if (!element) return;

        element.classList.remove("bpa-upp-chart-header-text-enter");
        void element.offsetWidth;
        element.classList.add("bpa-upp-chart-header-text-enter");
        element.addEventListener("animationend", event => {
            if (
                event.target === element &&
                event.animationName === "bpa-upp-chart-header-text-enter"
            ) {
                element.classList.remove("bpa-upp-chart-header-text-enter");
            }
        }, { once: true });
    });
}

function updatePieChart(animateEntrance = false, animateDataInPlace = false) {
    pieLegend.innerHTML =
        "";

    const section =
        document.getElementById(
            "pieChartSection"
        );

    if (!section) {
        return;
    }

    const canvas = document.getElementById("pieChart");
    if (!canvas) {
        return;
    }

    const registeredChart = Chart.getChart(canvas);
    if (pieChart !== registeredChart) {
        if (pieChartExitInProgress) {
            pieChartExitVersion += 1;
            pieChartExitInProgress = false;
        }
        pieChart = registeredChart || null;
    }
    if (pieChartExitInProgress) {
        if (!animateDataInPlace) return;
        pieChartExitVersion += 1;
        pieChartExitInProgress = false;
    }

    const wrapper =
        section.querySelector(
            ".pie-wrapper"
        );

    const legend =
        section.querySelector(
            ".chart-legend"
        );
    const isUnitDashboardChart = Boolean(
        canvas.closest(".bpa-unit-participant-charts")
    );

    const chartCategory = dashboardMode === "participants" ? "program" : "status";
    const pieTitle = document.getElementById("pieChartTitle");
    const pieDescription = document.getElementById("pieChartDescription");
    updateDashboardChartHeader(
        pieTitle,
        dashboardMode === "participants" && participantProgramDrilldown
            ? participantProgramDrilldown.label
            : dashboardMode === "participants"
                ? "Taburan Program Peserta"
                : "Taburan Status Penerima Bantuan",
        pieDescription,
        dashboardMode === "participants" && participantProgramDrilldown
            ? selectedParticipantUnit === "ULK"
                ? "Pecahan peserta mengikut Siri/Batch bagi program dipilih."
                : "Pecahan penyertaan mengikut tahun bagi program dipilih."
            : dashboardMode === "participants"
                ? selectedParticipantUnit === "ULK"
                    ? "Peratus dan jumlah peserta bagi setiap program. Pilih program untuk melihat pecahan mengikut Siri/Batch."
                    : "Peratus dan jumlah peserta bagi setiap program."
                : "Peratus dan jumlah penerima bagi setiap status."
    );
    const pieIndex = getHeaders().findIndex(
        header => String(header).trim().toLowerCase() === chartCategory
    );

    if (!currentRows.length || pieIndex < 0) {
        if (!isUnitDashboardChart) {
            updatePieTotal(0);
            if (pieChart) {
                animatePieChartOut(pieChart);
                return;
            }

            wrapper.style.display =
                "none";

            legend.style.display =
                "none";

            return;
        }
    }

    wrapper.style.display =
        "";

    legend.style.display =
        "";

    const columnIndex =
        Number(pieIndex);

    const entries = !currentRows.length || pieIndex < 0
        ? []
        : dashboardMode === "participants"
            ? getParticipantProgramChartEntries(columnIndex)
            : getCategoryCounts(columnIndex);

    if (!entries.length) {
        if (isUnitDashboardChart) {
            updatePieTotal(0, false);
            wrapper.style.display = "";
            legend.style.display = "none";
            legend.replaceChildren();
            if (pieChart) {
                const shouldAnimate = !shouldReduceDashboardMotion(isUnitDashboardChart);
                pieChart.options.animation = {
                    ...pieChart.options.animation,
                    duration: shouldAnimate ? 1300 : 0,
                    animateRotate: true,
                    animateScale: false,
                    easing: "easeOutCubic"
                };
                delete pieChart.options.animation.onComplete;
                pieChart.data.datasets[0].data = pieChart.data.labels.map(() => 0);
                pieChart.update();
                return;
            }
        } else if (pieChart) {
            updatePieTotal(0);
            animatePieChartOut(pieChart);
            return;
        } else {
            updatePieTotal(0);
            wrapper.style.display = "none";
            legend.style.display = "none";
            return;
        }
    }

    const total =
        entries.reduce(
            (sum, [, count]) =>
                sum + count,
            0
        );
    updatePieTotal(total);
    renderCategoryLegend(
        pieLegend,
        entries,
        true,
        entry => handleChartEntrySelection(entry, columnIndex)
    );

    const labels = entries.map(([label]) => label);
    const values = entries.map(([, count]) => count);
    const hadPieData = Boolean(
        pieChart?.data.datasets[0]?.data.some(value => Number(value) > 0)
    );
    const hasSameData = pieChart &&
        pieChart.data.labels.length === labels.length &&
        labels.every((label, index) => pieChart.data.labels[index] === label) &&
        pieChart.data.datasets[0]?.data.length === values.length &&
        values.every((value, index) => pieChart.data.datasets[0].data[index] === value);

    if (hasSameData && !animateEntrance && !animateDataInPlace) {
        pieChart.resize();
        pieChart.update("none");
        return;
    }

    if (pieChart && animateDataInPlace) {
        const shouldAnimate = !shouldReduceDashboardMotion(isUnitDashboardChart);
        pieChart.options.animation = {
            ...pieChart.options.animation,
            duration: shouldAnimate ? 1300 : 0,
            animateRotate: true,
            animateScale: false,
            easing: "easeOutCubic"
        };
        pieChart.options.onClick = (event, elements) => {
            handleChartEntrySelection(
                entries[elements[0]?.index],
                columnIndex
            );
        };
        pieChart.options.plugins.tooltip.callbacks.label = context => {
            const percentage = total
                ? (context.parsed / total * 100).toFixed(1)
                : "0.0";
            return `Peratusan: ${percentage}% (${context.parsed.toLocaleString()})`;
        };
        pieChart.data.labels = labels;
        pieChart.data.datasets[0].data = values;
        pieChart.data.datasets[0].backgroundColor = chartColors(labels);
        if (
            shouldAnimate &&
            (hasSameData || (isUnitDashboardChart && !hadPieData))
        ) {
            pieChart.reset();
        }
        pieChart.update();
        return;
    }

    if (pieChart) {
        animatePieChartOut(pieChart);
        return;
    }

    const shouldAnimate = !shouldReduceDashboardMotion(isUnitDashboardChart);
    pieChart = new Chart(
        canvas,
        {
            type: "doughnut",
            data: {
                labels,
                datasets: [{
                    data: values,
                    backgroundColor: chartColors(labels),
                    borderWidth: 3,
                    clip: false,
                    hoverOffset: 12
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                layout: {
                    padding: 14
                },
                cutout: "64%",
                animation: {
                    duration: shouldAnimate ? (isUnitDashboardChart ? 1100 : 1300) : 0,
                    animateRotate: true,
                    animateScale: false,
                    easing: isUnitDashboardChart ? "easeOutQuart" : "easeOutCubic"
                },
                transitions: {
                    ...(isUnitDashboardChart
                        ? { attach: { animation: { duration: 0 } } }
                        : {}),
                    resize: { animation: { duration: 0 } }
                },
                onClick: (event, elements) => {
                    handleChartEntrySelection(
                        entries[elements[0]?.index],
                        columnIndex
                    );
                },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: "rgba(0,0,0,0)",
                        titleColor: "rgba(255,255,255,0)",
                        bodyColor: "rgba(255,255,255,0)",
                        borderColor: "rgba(0,0,0,0)",
                        borderWidth: 0,
                        caretSize: 0,
                        callbacks: {
                            label: context => {
                                const percentage = total
                                    ? (context.parsed / total * 100).toFixed(1)
                                    : "0.0";
                                return `Peratusan: ${percentage}% (${context.parsed.toLocaleString()})`;
                            }
                        }
                    }
                }
            },
            plugins: [dashboardChartTooltipPlugin]
        }
    );

    if (shouldAnimate) {
        pieChart.reset();
        pieChart.update();
    }
}

function populateChartColumnSelectors() {
    const headers =
        getHeaders();

    [
        barColumnSelect,
        pieColumnSelect
    ].forEach(
        select => {
            if (!select) {
                return;
            }

            const previousValue =
                select.value;

            select.innerHTML =
                "";

            const placeholder =
                document.createElement(
                    "option"
                );

            placeholder.value =
                "";

            placeholder.textContent =
                "Pilih lajur";

            select.appendChild(
                placeholder
            );

            headers.forEach(
                (
                    header,
                    index
                ) => {
                    const option =
                        document.createElement(
                            "option"
                        );

                    option.value =
                        index;

                    option.textContent =
                        header ||
                        `Column ${index + 1}`;

                    select.appendChild(
                        option
                    );
                }
            );

            if (
                previousValue !==
                    "" &&
                headers[
                    Number(
                        previousValue
                    )
                ] !== undefined
            ) {
                select.value =
                    previousValue;

                return;
            }

            const statusIndex =
                headers.findIndex(
                    header =>
                        String(
                            header
                        )
                            .trim()
                            .toLowerCase() ===
                        "status"
                );

            if (
                statusIndex !== -1
            ) {
                select.value =
                    statusIndex;
            }
        }
    );
}

function renderAnalysis() {
    analysisSummary.innerHTML =
        "";

    analysisColumns.innerHTML =
        "";

    const headers =
        getHeaders();

    const rows =
        getPICFilteredRows();

    const rowCount =
        rows.length;

    const columnCount =
        headers.length;

    if (
        !currentDataset ||
        !columnCount
    ) {
        analysisDescription.textContent =
            "Pilih set data untuk melihat analisis kualiti data";

        return;
    }

    let filledCells = 0;

    const rowKeys =
        new Set();

    let duplicateRows = 0;

    rows.forEach(
        row => {
            const key =
                JSON.stringify(
                    row
                );

            if (
                rowKeys.has(
                    key
                )
            ) {
                duplicateRows++;
            } else {
                rowKeys.add(
                    key
                );
            }
        }
    );

    const columnAnalysis =
        headers.map(
            (
                header,
                index
            ) => {
                const values =
                    rows.map(
                        row =>
                            String(
                                row[
                                    index
                                ] ??
                                ""
                            ).trim()
                    );

                const filled =
                    values.filter(
                        Boolean
                    );

                filledCells +=
                    filled.length;

                const numericValues =
                    filled
                        .map(
                            value =>
                                Number(
                                    value.replace(
                                        /,/g,
                                        ""
                                    )
                                )
                        )
                        .filter(
                            value =>
                                Number.isFinite(
                                    value
                                )
                        );

                const isNumeric =
                    filled.length >
                        0 &&
                    numericValues.length ===
                        filled.length;

                return {
                    header,
                    filled:
                        filled.length,
                    empty:
                        rowCount -
                        filled.length,
                    distinct:
                        new Set(
                            filled
                        ).size,
                    isNumeric,
                    numericValues
                };
            }
        );

    const totalCells =
        rowCount *
        columnCount;

    const completeness =
        totalCells
            ? (
                filledCells /
                totalCells *
                100
            )
            : 0;

    analysisDescription.textContent =
        `${
            currentDataset.name ||
            "Set data terpilih"
        } · ${
            rowCount.toLocaleString()
        } baris dianalisis` +
        (
            selectedPIC
                ? ` · PIC: ${selectedPIC}`
                : ""
        );

    const metrics = [
        [
            "Lajur",
            columnCount
        ],

        [
            "Kelengkapan",
            `${completeness.toFixed(
                1
            )}%`
        ],

        [
            "Sel diisi",
            filledCells
        ],

        [
            "Baris pendua",
            duplicateRows
        ]
    ];

    metrics.forEach(
        ([label, value]) => {
            const card =
                document.createElement(
                    "div"
                );

            card.className =
                "analysis-metric";

            const labelElement =
                document.createElement(
                    "div"
                );

            labelElement.className =
                "analysis-metric-label";

            labelElement.textContent =
                label;

            const valueElement =
                document.createElement(
                    "div"
                );

            valueElement.className =
                "analysis-metric-value";

            valueElement.textContent =
                typeof value ===
                "number"
                    ? value.toLocaleString()
                    : value;

            card.append(
                labelElement,
                valueElement
            );

            analysisSummary.appendChild(
                card
            );
        }
    );

    columnAnalysis.forEach(
        item => {
            const row =
                document.createElement(
                    "tr"
                );

            let type;

            if (
                item.isNumeric &&
                item.numericValues.length
            ) {
                type =
                    `Numeric: ${Math.min(
                        ...item.numericValues
                    ).toLocaleString()} – ${Math.max(
                        ...item.numericValues
                    ).toLocaleString()}`;
            } else {
                type =
                    "Teks / campuran";
            }

            [
                item.header,
                item.filled.toLocaleString(),
                item.empty.toLocaleString(),
                item.distinct.toLocaleString(),
                type
            ].forEach(
                value => {
                    const cell =
                        document.createElement(
                            "td"
                        );

                    cell.textContent =
                        value;

                    row.appendChild(
                        cell
                    );
                }
            );

            analysisColumns.appendChild(
                row
            );
        }
    );
}

if (tableSearch) {
    tableSearch.addEventListener(
        "input",
        applyFilters
    );
}

if (pageSizeSelect) {
    pageSizeSelect.addEventListener(
        "change",
        () => {
            pageSize =
                Number(
                    pageSizeSelect.value
                );

            currentPage = 1;

            renderTable();
        }
    );
}

if (picSelect) {
    picSelect.addEventListener(
        "change",
        () => {
            selectedPIC =
                picSelect.value;

            applyFilters();
        }
    );
}

const isBpaDashboardShell = /\/bpa\/dashboard\/?$/.test(window.location.pathname);
window.appInitialPageReady = isBpaDashboardShell
    ? Promise.resolve()
    : initializeDashboard(true);
})();
(() => {
    const baseColumns = [
        ["nama", "NAMA"],
        ["kadPengenalan", "KAD PENGENALAN"],
        ["telefon", "TELEFON"],
        ["ketegori", "KATEGORI"],
        ["asnaf", "ASNAF"],
        ["jenisBantuan", "JENIS BANTUAN"],
        ["status", "STATUS"],
        ["catatan", "CATATAN"],
        ["incomeBefore", "PENDAPATAN AWAL/SEBELUM"],
        ["incomeAfter", "PENDAPATAN SEMASA/SELEPAS"],
        ["jumlahProgram", "BILANGAN PROGRAM"],
        ["programs", "PROGRAM"],
        ["unit", "UNIT"],
        ["sourceFile", "SUMBER FAIL"]
    ];
    const ulkColumns = [
        ["ulkTahunKelulusanJkb", "TAHUN KELULUSAN JKB"],
        ["ulkAgensiLatihan", "AGENSI LATIHAN"],
        ["ulkProgram", "PROGRAM"],
        ["ulkTarikhMula", "TARIKH MULA"],
        ["ulkTempohPengajianBulan", "TEMPOH PENGAJIAN (BULAN)"],
        ["ulkTarikhTamat", "TARIKH TAMAT"],
        ["ulkTarikhSuratTawaranKerja", "TARIKH SURAT TAWARAN KERJA"],
        ["ulkNamaSyarikat", "NAMA SYARIKAT"],
        ["ulkJawatan", "JAWATAN"],
        ["ulkGajiDitawarkan", "GAJI DITAWARKAN"],
        ["ulkStatusTerkini", "STATUS TERKINI (IKUT TUNTUTAN BAYARAN)"],
        ["ulkBatch", "BATCH"],
        ["ulkPandanganUndangUndang", "PANDANGAN UNDANG-UNDANG"],
        ["ulkTahunKemasukan", "TAHUN KEMASUKAN"],
        ["ulkTahap", "TAHAP"],
        ["ulkTahunTamat", "TAHUN TAMAT"],
        ["ulkStatusTamat", "STATUS TAMAT BELAJAR (IKUT TARIKH)"],
        ["ulkAlamat", "ALAMAT"],
        ["ulkLokasiWilayah", "LOKASI WILAYAH"],
        ["ulkPemantauanAkuJanji", "SST & AKU JANJI"],
        ["ulkKetuaKeluargaPenerimaBsh", "KETUA KELUARGA PENERIMA BSH"],
        ["ulkEmel", "EMEL"],
        ["ulkNoTelPenjaga", "NO. TEL PENJAGA"],
        ["ulkPemantauanJawatan", "PEMANTAUAN (TEMPAT BEKERJA)"],
        ["ulkJawatanTerkiniTempatBekerja", "JAWATAN TERKINI"],
        ["ulkPendapatanTerkiniGajiTerkini", "PEMANTAUAN (GAJI TERKINI)"],
        ["ulkSstBelajarIkutBulanTahun", "PEMANTAUAN (BULAN/TAHUN KERJA)"],
        ["ulkStatusBayarIkutTuntutanBayaran", "STATUS BAYAR ZAKAT"]
    ];
    const upaColumns = [
        ["upaSsm", "SSM"]
    ];
    const ulkModalFields = [
        { key: "ulkTahunKelulusanJkb", label: "Tahun Kelulusan JKB", span: 1 },
        { key: "ulkAgensiLatihan", label: "Agensi Latihan", span: 2 },
        { key: "ulkBatch", label: "Batch", span: 1 },
        { key: "ulkTarikhMula", label: "Tarikh Mula", span: 1, type: "date" },
        { key: "ulkTarikhTamat", label: "Tarikh Tamat", span: 1, type: "date" },
        { key: "ulkTempohPengajianBulan", label: "Tempoh Pengajian (Bulan)", span: 1 },
        { key: "ulkTarikhSuratTawaranKerja", label: "Tarikh Surat Tawaran Kerja", span: 1, type: "date", newRow: true },
        { key: "ulkNamaSyarikat", label: "Nama Syarikat", span: 3 },
        { key: "ulkJawatan", label: "Jawatan", span: 2 },
        { key: "ulkGajiDitawarkan", label: "Gaji Ditawarkan", span: 1 },
        { key: "ulkStatusTerkini", label: "Status Terkini (Ikut Tuntutan Bayaran)", span: 1, type: "select" },
        { key: "ulkPandanganUndangUndang", label: "Pandangan Undang-Undang", span: 4, type: "textarea" },
        { key: "ulkTahunKemasukan", label: "Tahun Kemasukan", span: 1 },
        { key: "ulkTahap", label: "Tahap", span: 1 },
        { key: "ulkTahunTamat", label: "Tahun Tamat", span: 1 },
        { key: "ulkStatusTamat", label: "Status Tamat Belajar (Ikut Tarikh)", span: 1 },
        { key: "ulkAlamat", label: "Alamat", span: 4, type: "textarea" },
        { key: "ulkLokasiWilayah", label: "Lokasi Wilayah", span: 1 },
        { key: "ulkPemantauanAkuJanji", label: "SST & Aku Janji", span: 1, type: "checkbox", newRow: true },
        { key: "ulkKetuaKeluargaPenerimaBsh", label: "Ketua Keluarga Penerima BSH", span: 1, newRow: true },
        { key: "ulkEmel", label: "Emel", span: 1 },
        { key: "ulkNoTelPenjaga", label: "No. Tel Penjaga", span: 1 },
        { key: "ulkJawatanTerkiniTempatBekerja", label: "Jawatan Terkini", span: 1 },
        { section: "Pemantauan" },
        { key: "ulkPemantauanJawatan", label: "Tempat Kerja", span: 2 },
        { key: "ulkPendapatanTerkiniGajiTerkini", label: "Gaji Terkini", span: 2 },
        { key: "ulkSstBelajarIkutBulanTahun", label: "Bulan/Tahun Kerja", span: 2 }
    ];
    const suggestionColumns = new Set([
        "ketegori",
        "asnaf",
        "status",
        "ulkStatusTerkini",
        "ulkTahap",
        "ulkStatusTamat"
    ]);
    const participantUnitLabels = {
        UPP: ["UNIT PENTADBIRAN DAN PEMANTAUAN", "UNIT PENTADBIRAN DAN PERMANTAUAN"],
        UPU: ["UNIT PEMBANGUNAN USAHAWAN", "USAHAWAN"],
        ULK: ["UNIT LATIHAN DAN KERJAYA", "LATIHAN KERJAYA"],
        UAK: ["UNIT AKADEMIK DAN KEROHANIAN", "AGAMA ISLAM"],
        UPA: ["UNIT PENGURUSAN AGRO", "AGROTANI"]
    };
    let columns = [...baseColumns];
    const defaultVisibleColumns = () => columns.map(([key]) =>
        !["incomeBefore", "incomeAfter", "unit", "sourceFile"].includes(key)
    );
    const pageSize = 25;
    const $ = id => document.getElementById(id);
    let rows = [];
    let filteredRows = [];
    let participantLoadSequence = 0;
    let datasetOptionsPromise = null;
    let selectedParticipantUnit = "BPA";
    let participantUnitSelectedByUser = false;
    const participantUnitCodes = ["BPA", "UPP", "UAK", "UPU", "UPA", "ULK"];
    const availableParticipantUnits = () => {
        const permissions = window.appCurrentUser?.permissions || {};
        const hasUnitPermissions = participantUnitCodes.some(unit =>
            Object.prototype.hasOwnProperty.call(permissions, `bpaParticipants${unit}`)
        );
        if (!hasUnitPermissions) {
            return permissions.participants?.access === true ? participantUnitCodes : [];
        }
        return participantUnitCodes.filter(unit =>
            permissions[`bpaParticipants${unit}`]?.access === true
        );
    };
    const preferredParticipantUnit = () => {
        const available = availableParticipantUnits();
        const assignedUnit = String(window.appCurrentUser?.unit ?? "").toUpperCase();
        return available.includes(assignedUnit) ? assignedUnit : available[0] || "BPA";
    };
    const searchableTextByRow = new WeakMap();
    const rowIndexByRow = new WeakMap();
    let visibleColumns = defaultVisibleColumns();
    let columnWidths = [45, ...columns.map(() => 160), 84];
    let currentPage = 1;
    let sortColumn = -1;
    let sortDirection = "asc";
    let filters = {};
    let selectedCell = null;
    let selectionAnchor = null;
    let selectionRange = null;
    let mouseSelecting = false;
    let editingCell = null;
    let pendingChanges = new Map(), pendingDeleteRow = null;
    let savingChanges = false;
    let saveBadgeTimer = null;
    let undoStack = [];
    let redoStack = [];
    let documentEventsBound = false;
    let suggestionState = null;
    let participantProgramSuggestionState = null;
    let participantProgramSuggestionsSequence = 0;
    let programsModalRow = null;
    let programsModalCanEdit = false;
    let programsModalOriginals = new Map();
    let programsRenamePromptPromise = null;
    let programsModalClosePromise = null;
    let isUlkUser = false;
    let canViewUlkDetails = false;
    let isUpaUser = false;
    let canViewUpaDetails = false;
    let canEditUpaDetails = false;
    let filterMenuBuilt = false;

    const rowKey = row => {
        const sourceKeys = (row.sourceRecords || [])
            .map(record => record.recordId ?? `${record.datasetId}:${record.rowIndex}`)
            .filter(Boolean);
        return sourceKeys.length
            ? `source:${sourceKeys.join(",")}`
            : `identity:${row.kadPengenalan}`;
    };
    const cellValue = (row, key) => {
        if (key === "programs") return (row.programs || []).join(", ");
        if (selectedParticipantUnit !== "BPA" && key === "unit") {
            return participantGroupsForUnit(row, selectedParticipantUnit)
                .map(group => String(group.unit ?? "").trim())
                .filter(Boolean)
                .join(", ");
        }
        if (selectedParticipantUnit !== "BPA" && key === "jumlahProgram") {
            return normalizeProgramList(
                participantGroupsForUnit(row, selectedParticipantUnit)
                    .flatMap(group => group.programs || [])
            ).length;
        }
        return row[key] ?? "";
    };
    const isCheckedValue = value =>
        ["TRUE", "1", "YES", "YA"].includes(String(value ?? "").trim().toUpperCase());
    const editable = key => [
        "nama", "kadPengenalan", "ketegori", "asnaf", "jenisBantuan",
        "telefon", "incomeBefore",
        "incomeAfter", "status", "catatan", "programs"
    ].includes(key) || (
        isUlkUser &&
        key !== "ulkProgram" &&
        ulkColumns.some(([field]) => field === key)
    ) || (
        canEditUpaDetails &&
        selectedParticipantUnit === "UPA" &&
        upaColumns.some(([field]) => field === key)
    );
    const escapeHtml = value => String(value ?? "")
        .replace(/&/g, "&amp;").replace(/</g, "&lt;")
        .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    function showSaveConfirmation() {
        const topbar = document.querySelector(".topbar");
        if (!topbar) return;
        let badge = document.querySelector(".save-success-badge");
        if (!badge) {
            badge = document.createElement("div");
            badge.className = "save-success-badge";
            badge.setAttribute("role", "status");
            badge.setAttribute("aria-live", "polite");
            badge.textContent = "Disimpan";
            document.body.appendChild(badge);
        }
        badge.style.top = `${topbar.getBoundingClientRect().bottom}px`;
        clearTimeout(saveBadgeTimer);
        badge.classList.remove("is-visible");
        requestAnimationFrame(() => badge.classList.add("is-visible"));
        saveBadgeTimer = setTimeout(() => badge.classList.remove("is-visible"), 1800);
    }

    function waitForCurrentUser() {
        if (window.appCurrentUser) return Promise.resolve();
        return new Promise(resolve => {
            const handlePermissionsUpdated = () => {
                if (!window.appCurrentUser) return;
                document.removeEventListener(
                    "app:permissions-updated",
                    handlePermissionsUpdated
                );
                resolve();
            };
            document.addEventListener(
                "app:permissions-updated",
                handlePermissionsUpdated
            );
        });
    }

    async function initialize() {
        const body = $("participantTableBody");
        if (!body || body.dataset.ready === "true") return;
        body.dataset.ready = "true";
        await waitForCurrentUser();
        participantUnitSelectedByUser = false;
        ["participantAddForm", "participantListProgramsDialog", "participantFilterDialog"].forEach(id => {
            const overlay = $(id);
            if (overlay && overlay.parentElement !== document.body) {
                document.body.appendChild(overlay);
            }
        });
        ["participantAddForm", "participantListProgramsDialog"].forEach(id => {
            $(id)?.addEventListener("close", closeParticipantProgramSuggestions);
        });
        renderParticipantUlkFields($("participantAddUlkFields"), {}, true, null, true);
        renderParticipantUpaFields($("participantAddUpaFields"), {}, true, null);
        rows = [];
        filteredRows = [];
        columns = [...baseColumns];
        const userUnit = String(window.appCurrentUser?.unit ?? "").toUpperCase();
        const participantUnits = availableParticipantUnits();
        $("participantUnitSelector").querySelectorAll("[data-participant-unit]").forEach(card => {
            card.hidden = !participantUnits.includes(card.dataset.participantUnit);
        });
        isUlkUser = userUnit === "ULK";
        canViewUlkDetails = isUlkUser;
        isUpaUser = userUnit === "UPA";
        canViewUpaDetails = isUpaUser;
        canEditUpaDetails = isUpaUser;
        selectedParticipantUnit = preferredParticipantUnit();
        const params = new URLSearchParams(window.location.search);
        const requestedUnit = String(params.get("unit") ?? "").trim().toUpperCase();
        const requestedUnitButton = requestedUnit
            ? $("participantUnitSelector")
                .querySelector(`[data-participant-unit="${requestedUnit}"]`)
            : null;
        if (requestedUnitButton && !requestedUnitButton.hidden) {
            selectedParticipantUnit = requestedUnit;
            participantUnitSelectedByUser = true;
        }
        updateParticipantUnitSelection();
        visibleColumns = defaultVisibleColumns();
        columnWidths = [45, ...columns.map(() => 160), 84];
        currentPage = 1;
        sortColumn = -1;
        sortDirection = "asc";
        filters = {};
        const filterableColumns = new Set(
            [...baseColumns, ...ulkColumns, ...upaColumns].map(([key]) => key)
        );
        params.forEach((value, key) => {
            if (!value) return;
            if (key === "program") {
                filters.programs = value;
            } else if (key !== "unit" && filterableColumns.has(key)) {
                filters[key] = value;
            }
        });
        selectedCell = null;
        selectionAnchor = null;
        selectionRange = null;
        mouseSelecting = false;
        editingCell = null;
        pendingChanges.clear();
        pendingDeleteRow = null;
        undoStack = [];
        redoStack = [];
        window.hasUnsavedTableChanges = () =>
            pendingChanges.size > 0 ||
            hasPendingProgramsDraft() ||
            Boolean(programsRenamePromptPromise) ||
            Boolean(editingCell && editingCell.cell.querySelector(".inline-edit-input")?.value !== editingCell.oldValue);
        window.isSavingTableChanges = () => savingChanges;
        window.resetTableState = () => {
            pendingChanges.clear();
            selectedCell = null;
            selectionAnchor = null;
            selectionRange = null;
        };
        const cellFromEvent = event => {
            const cell = event.target instanceof Element
                ? event.target.closest("td.excel-cell")
                : null;
            return cell && body.contains(cell) ? cell : null;
        };
        body.addEventListener("mousedown", event => {
            const cell = cellFromEvent(event);
            if (cell) beginCellSelection(event, cell);
        });
        body.addEventListener("mouseover", event => {
            const cell = cellFromEvent(event);
            if (!cell || !mouseSelecting) return;
            if (event.relatedTarget instanceof Node && cell.contains(event.relatedTarget)) return;
            selectRange(Number(cell.dataset.rowIndex), Number(cell.dataset.columnIndex));
        });
        body.addEventListener("dblclick", event => {
            if (event.target instanceof Element
                && event.target.closest("[data-participant-checkbox]")) return;
            const cell = cellFromEvent(event);
            if (!cell) return;
            const columnIndex = Number(cell.dataset.columnIndex);
            const row = rows[Number(cell.dataset.rowIndex)];
            const key = columns[columnIndex]?.[0];
            if (row && key) startEditing(cell, row, key);
        });
        body.addEventListener("keydown", event => {
            if (event.target instanceof Element
                && event.target.closest("[data-participant-checkbox]")) return;
            const cell = cellFromEvent(event);
            if (!cell) return;
            const columnIndex = Number(cell.dataset.columnIndex);
            const row = rows[Number(cell.dataset.rowIndex)];
            const key = columns[columnIndex]?.[0];
            if (row && key) handleCellKey(event, cell, row, key, columnIndex);
        });
        body.addEventListener("change", async event => {
            const checkbox = event.target instanceof HTMLInputElement
                ? event.target.closest("[data-participant-checkbox]")
                : null;
            if (!checkbox) return;
            const cell = checkbox.closest("td[data-row-index]");
            const row = rows[Number(cell?.dataset.rowIndex)];
            const key = checkbox.dataset.participantCheckbox;
            if (!row || !key) return;
            const oldValue = String(cellValue(row, key) ?? "");
            const newValue = checkbox.checked ? "TRUE" : "FALSE";
            try {
                await persistChange(row, key, newValue, oldValue);
                pushHistory({
                    type: "changes",
                    changes: [{ row, key, oldValue, newValue }]
                });
                render();
            } catch (error) {
                showError(error);
                render();
            }
        });
        body.addEventListener("click", event => {
            const button = event.target instanceof Element
                ? event.target.closest(".participant-row-actions button")
                : null;
            if (!button || !body.contains(button)) return;
            const rowIndex = Number(button.closest(".row-action-cell")?.dataset.rowIndex);
            const row = rows[rowIndex];
            if (!row) return;
            event.stopPropagation();
            if (button.classList.contains("budget-row-action")) {
                openParticipantDetailsModal(row);
            } else if (button.classList.contains("row-delete-button")) {
                openDeleteConfirmation(row);
            }
        });
        $("participantSearch").addEventListener("input", applyFilters);
        $("participantAddButton").addEventListener("click", openAddForm);
        $("participantSaveButton").addEventListener("click", saveChanges);
        $("participantExportButton").addEventListener("click", exportToExcel);
        $("participantCancelDelete").addEventListener("click", closeDeleteConfirmation);
        $("participantConfirmDelete").addEventListener("click", confirmDelete);
        $("participantDeleteOverlay").addEventListener("click", closeDeleteConfirmation);
        $("participantCloseAdd").addEventListener("click", closeAddForm);
        $("participantAddDataset").addEventListener("change", syncAddUlkSection);
        $("addParticipantAddProgram").addEventListener("click", () => {
            appendParticipantProgramInput("", "", $("participantAddPrograms"))?.focus();
        });
        $("participantAddPrograms").addEventListener("click", event => {
            const removeButton = event.target.closest("[data-remove-program]");
            if (removeButton) removeButton.closest("li")?.remove();
        });
        $("participantAddForm").addEventListener("click", event => {
            const dialog = $("participantAddForm");
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right
                || event.clientY < bounds.top || event.clientY > bounds.bottom) closeAddForm();
        });
        $("participantAddForm").addEventListener("cancel", event => {
            event.preventDefault();
            closeAddForm();
        });
        $("participantConfirmAdd").addEventListener("click", addRecord);
        $("participantUnitSelector").addEventListener("click", event => {
            const button = event.target instanceof Element
                ? event.target.closest("[data-participant-unit]")
                : null;
            if (!button) return;
            const unitChanged = selectedParticipantUnit !== button.dataset.participantUnit;
            selectedParticipantUnit = button.dataset.participantUnit;
            participantUnitSelectedByUser = true;
            if (unitChanged) {
                delete filters.unit;
                delete filters.programs;
                filterMenuBuilt = false;
                refreshParticipantProgramSuggestions($("participantAddPrograms"));
            }
            syncAddUlkSection();
            updateParticipantUnitSelection();
            if (updateParticipantTableColumns()) {
                buildColumnMenu();
                filterMenuBuilt = false;
            }
            currentPage = 1;
            if (unitChanged) {
                $("participantLoading").textContent = "Memuatkan peserta...";
                $("participantLoading").style.display = "";
                $("participantLoading").classList.remove("recipient-participant-data-error");
                $("participantEmpty").style.display = "none";
                $("participantTableWrapper").style.display = "none";
                $("participantNoResults").style.display = "none";
                load();
            } else {
                applyFilters();
            }
        });
        $("participantColumnButton").addEventListener("click", event => toggleMenu(event, "participantColumnMenu", "participantFilterMenu"));
        $("participantFilterButton").addEventListener("click", openFilterDialog);
        $("participantCloseFilters").addEventListener("click", closeFilterDialog);
        $("participantDoneFilters").addEventListener("click", closeFilterDialog);
        $("participantClearFilters").addEventListener("click", clearFilters);
        $("participantFilterDialog").addEventListener("cancel", event => {
            event.preventDefault();
            closeFilterDialog();
        });
        $("participantFilterDialog").addEventListener("keydown", event => {
            if (event.key !== "Escape") return;
            event.preventDefault();
            const dialog = $("participantFilterDialog");
            if (dialog.querySelector(".custom-select.show")) cleanupDialogSelects(dialog);
            else closeFilterDialog();
        });
        $("participantFilterDialog").addEventListener("click", event => {
            const dialog = $("participantFilterDialog");
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right
                || event.clientY < bounds.top || event.clientY > bounds.bottom) closeFilterDialog();
        });
        $("participantSelectAllColumns").addEventListener("click", toggleAllColumns);
        ["First", "Previous", "Next", "Last"].forEach(name =>
            $(`participant${name}Page`).addEventListener("click", () => changePage(name))
        );
        $("closeParticipantListPrograms")?.addEventListener("click", () => {
            closeProgramsModal().catch(showError);
        });
        $("participantListProgramsDialog")?.addEventListener("cancel", event => {
            event.preventDefault();
            closeProgramsModal().catch(showError);
        });
        $("participantListProgramsDialog")?.addEventListener("click", event => {
            const dialog = $("participantListProgramsDialog");
            if (event.target !== dialog) return;
            const bounds = dialog.getBoundingClientRect();
            if (event.clientX < bounds.left || event.clientX > bounds.right
                || event.clientY < bounds.top || event.clientY > bounds.bottom) {
                closeProgramsModal().catch(showError);
            }
        });
        $("addParticipantListProgram")?.addEventListener("click", () => {
            appendParticipantProgramInput()?.focus();
        });
        $("participantListPrograms")?.addEventListener("change", event => {
            const input = event.target.closest("input[data-program-entry]");
            if (input) handleParticipantProgramNameChange(input).catch(showError);
        });
        $("participantListPrograms")?.addEventListener("click", event => {
            const removeButton = event.target.closest("[data-remove-program]");
            if (!removeButton) return;
            removeButton.closest("li")?.remove();
            stageParticipantProgramsDraft();
            applyFilters();
        });
        if (!documentEventsBound) {
            document.addEventListener("click", closeMenus);
            document.addEventListener("click", clearCellSelectionOnOutsideClick);
            document.addEventListener("keydown", handleKeyboard);
            document.addEventListener("copy", copyClipboard);
            document.addEventListener("cut", cutClipboard);
            document.addEventListener("paste", pasteClipboard);
            documentEventsBound = true;
        }
        return load();
    }

    document.addEventListener("DOMContentLoaded", () => {
        window.registerAppPageLoadTask(initialize());
    });
    document.addEventListener("app:page-loaded", () => {
        const pathname = typeof window.appPathname === "function"
            ? window.appPathname(window.location.pathname)
            : window.location.pathname;
        if (pathname === "/peserta-program") return;
        closeAddForm();
        closeProgramsModal().catch(showError);
        closeFilterDialog();
        ["participantAddForm", "participantListProgramsDialog", "participantFilterDialog"].forEach(id => {
            const overlay = $(id);
            if (overlay?.parentElement === document.body) overlay.remove();
        });
    });
    document.addEventListener("app:page-loaded", () => {
        window.registerAppPageLoadTask(initialize());
    });

    async function load() {
        const requestSequence = ++participantLoadSequence;
        const requestedUnit = selectedParticipantUnit;
        filterMenuBuilt = false;
        $("participantLoading").classList.remove("recipient-participant-data-error");
        loadDatasetOptionsOnce();
        try {
            const params = new URLSearchParams();
            if (requestedUnit !== "BPA") params.set("unit", requestedUnit);
            const query = params.toString();
            const response = await fetch(
                `/api/peserta-program${query ? `?${query}` : ""}`
            );
            if (!response.ok) throw new Error("Gagal memuatkan peserta.");
            const result = await response.json();
            if (requestSequence !== participantLoadSequence) return;

            isUlkUser = result.isUlkUser === true;
            canViewUlkDetails = result.includeUlkFields === true;
            isUpaUser = result.isUpaUser === true;
            canViewUpaDetails = result.includeUpaFields === true;
            canEditUpaDetails = result.canEditUpaFields === true;
            if (!participantUnitSelectedByUser) {
                const defaultUnit = preferredParticipantUnit();
                if (selectedParticipantUnit !== defaultUnit) {
                    selectedParticipantUnit = defaultUnit;
                    updateParticipantUnitSelection();
                    return load();
                }
                updateParticipantUnitSelection();
            }
            updateParticipantTableColumns();
            syncAddUlkSection();
            visibleColumns = defaultVisibleColumns();
            columnWidths = [45, ...columns.map(() => 160), 84];
            rows = result.participants || [];
            rows.forEach((row, index) => rowIndexByRow.set(row, index));
            refreshParticipantStatusOptions();
            refreshParticipantProgramSuggestions($("participantAddPrograms"));
            buildColumnMenu();
            applyFilters();
        } catch (error) {
            if (requestSequence !== participantLoadSequence) return;
            console.error(error);
            const loading = $("participantLoading");
            loading.textContent = "Gagal memuatkan peserta.";
            loading.classList.add("recipient-participant-data-error");
        }
    }

    function loadDatasetOptionsOnce() {
        if (datasetOptionsPromise) return;
        datasetOptionsPromise = loadDatasetOptions().catch(error => {
            datasetOptionsPromise = null;
            console.error(error);
            const loading = $("participantLoading");
            if (loading) {
                loading.textContent = "Gagal mendapatkan fail sumber.";
                loading.classList.add("recipient-participant-data-error");
            }
        });
    }

    async function loadDatasetOptions() {
        const response = await fetch("/api/datasets");
        if (!response.ok) throw new Error("Gagal mendapatkan fail sumber.");
        const datasets = await response.json();
        const select = $("participantAddDataset");
        select.innerHTML = "";
        datasets.filter(dataset => dataset.filename &&
            String(dataset.dataset_type ?? dataset.datasetType ?? "").toLowerCase() === "peserta" &&
        ((!isUlkUser && !isUpaUser)
            || (isUlkUser && String(dataset.unit_incharge ?? dataset.unitInCharge ?? "").toUpperCase() === "ULK")
            || (isUpaUser && String(dataset.unit_incharge ?? dataset.unitInCharge ?? "").toUpperCase() === "UPA")))
            .forEach(dataset => {
                const option = document.createElement("option");
                option.value = dataset.id;
                option.textContent = dataset.name || dataset.filename;
                option.dataset.unit = String(dataset.unit_incharge ?? dataset.unitInCharge ?? "").toUpperCase();
                select.appendChild(option);
            });
        syncAddUlkSection();
    }

    function syncAddUlkSection() {
        const section = $("participantAddUlkSection");
        const upaSection = $("participantAddUpaSection");
        const statusInput = $("participantAddStatus");
        const statusLabel = $("participantAddForm")?.querySelector('label[for="participantAddStatus"]');
        const showUlkFields = isUlkUser && selectedParticipantUnit === "ULK";
        if (section) section.hidden = !showUlkFields;
        if (statusInput) {
            if (showUlkFields) {
                statusInput.dataset.participantUlkField = "ulkStatusBayarIkutTuntutanBayaran";
            } else {
                delete statusInput.dataset.participantUlkField;
            }
        }
        if (statusLabel) statusLabel.textContent = showUlkFields ? "Status Bayar Zakat" : "Status";
        if (!showUlkFields) {
            $("participantAddUlkFields")?.querySelectorAll("[data-participant-ulk-field]")
                .forEach(input => { input.value = ""; });
        }
        const showUpaFields = canEditUpaDetails && selectedParticipantUnit === "UPA";
        if (upaSection) upaSection.hidden = !showUpaFields;
        if (showUpaFields) {
            renderParticipantUpaFields(
                $("participantAddUpaFields"),
                {},
                canEditUpaDetails,
                null
            );
        }
        if (!showUpaFields) {
            $("participantAddUpaFields")?.querySelectorAll("[data-participant-upa-field]")
                .forEach(input => { input.value = ""; });
        }
    }

    function participantDateInputValue(value) {
        const text = String(value ?? "").trim();
        if (!text || text === "-") return "";
        const isoDate = text.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|[ T])/);
        if (isoDate) {
            const [, year, month, day] = isoDate;
            return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
        }

        const parts = text.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{2,4})$/);
        if (!parts) return "";
        let first = Number(parts[1]);
        let second = Number(parts[2]);
        const year = parts[3].length === 2 ? `20${parts[3]}` : parts[3];
        const month = first > 12 ? second : second > 12 ? first : second;
        const day = first > 12 ? first : second > 12 ? second : first;
        const date = new Date(Number(year), month - 1, day);
        if (
            month < 1 || month > 12 || day < 1 || day > 31 ||
            date.getFullYear() !== Number(year) ||
            date.getMonth() !== month - 1 ||
            date.getDate() !== day
        ) return "";
        return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    }

    function populateParticipantSelect(select, key, currentValue = "") {
        const values = new Set(
            rows.map(row => String(row[key] ?? "").trim()).filter(Boolean)
        );
        if (key === "ulkStatusTerkini") values.add("BEKERJA");
        if (currentValue) values.add(currentValue);
        select.replaceChildren(new Option("Pilih status", ""));
        [...values]
            .sort((left, right) => left.localeCompare(right, undefined, { sensitivity: "base" }))
            .forEach(value => select.add(new Option(value, value)));
        select.value = currentValue;
    }

    function refreshParticipantStatusOptions() {
        const select = $("participantAddUlkFields")
            ?.querySelector('[data-participant-ulk-field="ulkStatusTerkini"]');
        if (!select) return;
        populateParticipantSelect(select, "ulkStatusTerkini", select.value);
        select.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function renderParticipantUlkFields(container, row, canEdit, onInput, useModalLayout = false) {
        if (!container) return;
        const fields = useModalLayout
            ? ulkModalFields
            : ulkColumns
                .filter(([key]) => key !== "ulkProgram")
                .map(([key, label]) => ({ key, label, span: 2 }));
        const statusDependentFields = new Set([
            "ulkTarikhSuratTawaranKerja",
            "ulkNamaSyarikat",
            "ulkJawatan",
            "ulkGajiDitawarkan"
        ]);
        const setWorkingStatusWhenDetailsAreComplete = () => {
            const statusSelect = container.querySelector(
                '[data-participant-ulk-field="ulkStatusTerkini"]'
            );
            const statusValue = String(statusSelect?.value ?? "").trim();
            if (!statusSelect || (statusValue && statusValue.toUpperCase() !== "PILIH STATUS")) return;
            const hasAllEmploymentDetails = [...statusDependentFields].every(key => {
                const value = container.querySelector(`[data-participant-ulk-field="${key}"]`)?.value;
                return String(value ?? "").trim() !== "";
            });
            if (!hasAllEmploymentDetails) return;
            const workingOption = [...statusSelect.options].find(option =>
                option.value.trim().toUpperCase() === "BEKERJA"
            );
            if (!workingOption) return;
            statusSelect.value = workingOption.value;
            statusSelect.dispatchEvent(new Event("change", { bubbles: true }));
        };
        const renderedFields = fields.map(fieldConfig => {
            if (fieldConfig.section) {
                const section = document.createElement("h4");
                section.className = "participant-detail-subsection-title";
                section.textContent = fieldConfig.section;
                return section;
            }
            const { key, label, span, type = "text" } = fieldConfig;
            const field = document.createElement("div");
            field.className = `participant-detail-field participant-detail-field--span-${span}`;
            if (fieldConfig.newRow) field.classList.add("participant-detail-field--new-row");
            if (type === "checkbox") {
                field.classList.add("participant-detail-field--checkbox");
                if (useModalLayout) field.classList.add("participant-detail-field--checkbox-inline");
            }
            const name = document.createElement("label");
            if (type === "checkbox" && useModalLayout && !canEdit) {
                const checked = isCheckedValue(row[key]);
                const value = document.createElement("span");
                value.className = `participant-detail-checkbox-value${checked ? " is-checked" : ""}`;
                value.setAttribute("role", "img");
                value.setAttribute("aria-label", checked ? "Ya" : "Tidak");
                name.textContent = label;
                if (checked) {
                    const icon = document.createElement("i");
                    icon.className = "bi bi-check-lg";
                    icon.setAttribute("aria-hidden", "true");
                    value.appendChild(icon);
                } else {
                    value.textContent = "—";
                }
                field.append(name, value);
                return field;
            }
            const input = document.createElement(
                type === "textarea" ? "textarea" : type === "select" ? "select" : "input"
            );
            if (type === "checkbox") input.type = "checkbox";
            input.className = type === "checkbox"
                ? "participant-detail-checkbox-input"
                : "form-control participant-detail-input";
            input.dataset.participantUlkField = key;
            if (type === "checkbox") {
                input.checked = isCheckedValue(row[key]);
                input.disabled = !canEdit;
            } else if (type === "select") {
                populateParticipantSelect(input, key, String(row[key] ?? "").trim());
                input.disabled = !canEdit;
            } else {
                if (type === "date") input.type = "date";
                input.value = type === "date"
                    ? participantDateInputValue(row[key])
                    : String(row[key] ?? "");
                input.readOnly = !canEdit;
                if (type === "textarea") input.rows = 3;
            }
            input.setAttribute("aria-label", label);
            name.textContent = label;
            field.append(name, input);
            const autoUpdatesStatus = useModalLayout && canEdit &&
                (statusDependentFields.has(key) || key === "ulkStatusTerkini");
            if (onInput || autoUpdatesStatus) {
                const eventName = type === "checkbox" || type === "select" || type === "date"
                    ? "change"
                    : "input";
                input.addEventListener(eventName, () => {
                    onInput?.(key, type === "checkbox" ? (input.checked ? "TRUE" : "FALSE") : input.value);
                    if (autoUpdatesStatus) setWorkingStatusWhenDetailsAreComplete();
                });
            }
            return field;
        });
        container.replaceChildren(...renderedFields);
        if (useModalLayout && canEdit) setWorkingStatusWhenDetailsAreComplete();
    }

    function participantUlkFormValues(container) {
        const values = {};
        container?.querySelectorAll("[data-participant-ulk-field]").forEach(input => {
            values[input.dataset.participantUlkField] = input.type === "checkbox"
                ? (input.checked ? "TRUE" : "FALSE")
                : input.value.trim();
        });
        return values;
    }

    function renderParticipantUpaFields(container, row, canEdit, onInput, inputId = "participantAddUpaSsm", span = 1) {
        if (!container) return;
        const field = document.createElement("div");
        field.className = `participant-detail-field participant-detail-field--span-${span}`;
        field.classList.add(
            "participant-detail-field--checkbox",
            "participant-detail-field--checkbox-inline"
        );
        if (inputId === "participantAddUpaSsm") {
            field.classList.add("participant-detail-field--new-row");
        }
        const name = document.createElement("label");
        name.htmlFor = inputId;
        name.textContent = "SSM";
        const input = document.createElement("input");
        input.id = inputId;
        input.type = "checkbox";
        input.className = "participant-detail-checkbox-input";
        input.dataset.participantUpaField = "upaSsm";
        input.checked = isCheckedValue(row.upaSsm);
        input.disabled = !canEdit;
        input.setAttribute("aria-label", "SSM");
        input.addEventListener("change", () => {
            onInput?.("upaSsm", input.checked ? "TRUE" : "FALSE");
        });
        field.append(name, input);
        container.replaceChildren(field);
    }

    function toggleMenu(event, menuId, otherId) {
        event.stopPropagation();
        $(otherId).classList.remove("show");
        $(menuId).classList.toggle("show");
    }

    function closeMenus(event) {
        ["participantColumnMenu"].forEach(id => {
            const menu = $(id);
            if (menu && !menu.contains(event.target)) menu.classList.remove("show");
        });
    }

    function openFilterDialog() {
        const dialog = $("participantFilterDialog");
        if (!dialog || dialog.open) return;
        if (!filterMenuBuilt) {
            buildFilterMenu();
            filterMenuBuilt = true;
        }
        dialog.showModal();
        $("participantCloseFilters")?.focus();
    }

    function closeFilterDialog() {
        const dialog = $("participantFilterDialog");
        if (!dialog?.open) return;
        cleanupDialogSelects(dialog);
        if (typeof window.closeBpaCreateDialog === "function") window.closeBpaCreateDialog(dialog);
        else dialog.close();
    }

    function cleanupDialogSelects(dialog) {
        dialog.querySelectorAll(".custom-select.show").forEach(wrapper => {
            if (typeof window.closeCustomSelect === "function") window.closeCustomSelect(wrapper);
        });
        dialog.querySelectorAll(".custom-select-menu-dialog-portal").forEach(menu => menu.remove());
        dialog.classList.remove("bpa-create-dialog--select-open");
    }

    function clearFilters() {
        filters = {};
        currentPage = 1;
        buildFilterMenu();
        filterMenuBuilt = true;
        applyFilters();
    }

    function buildColumnMenu() {
        const checklist = $("participantColumnChecklist");
        checklist.innerHTML = "";
        columns.forEach(([key, label], index) => {
            if (key === "programs") return;
            const item = document.createElement("label");
            item.className = "column-checkbox";
            item.innerHTML = `<input type="checkbox" ${visibleColumns[index] ? "checked" : ""}><span>${label}</span>`;
            item.querySelector("input").addEventListener("change", event => {
                visibleColumns[index] = event.target.checked;
                render();
            });
            checklist.appendChild(item);
        });
    }

    function toggleAllColumns() {
        const showAll = visibleColumns.every(Boolean);
        visibleColumns = columns.map(() => !showAll);
        buildColumnMenu();
        render();
    }

    function buildFilterMenu() {
        const menu = $("participantFilterMenu");
        cleanupDialogSelects(menu.closest("dialog"));
        menu.replaceChildren();
        const filterRows = selectedParticipantUnit === "BPA"
            ? rows
            : rows.filter(row => participantMatchesUnit(row, selectedParticipantUnit));
        columns.forEach(([key, label]) => {
            if (key === "unit" && selectedParticipantUnit !== "BPA") return;
            const values = new Map();
            let hasEmpty = false;
            filterRows.forEach(row => {
                const valuesForRow = participantFilterValues(row, key);
                if (!valuesForRow.some(value => String(value ?? "").trim())) hasEmpty = true;
                valuesForRow.forEach(value => {
                    const text = String(value ?? "").trim();
                    if (text) values.set(text, (values.get(text) || 0) + 1);
                });
            });
            const options = [...values].filter(([, count]) => count > 1).map(([value]) => value).sort();
            if (!hasEmpty && !options.length) return;
            const field = document.createElement("div");
            field.className = "filter-field";
            field.innerHTML = `<label>${label}</label><select>
                <option value="">Semua</option>
                ${hasEmpty ? '<option value="__EMPTY__">Kosong</option>' : ""}
                ${options.map(value => `<option value="${escapeHtml(value)}">${escapeHtml(value)}</option>`).join("")}
            </select>`;
            field.querySelector("select").value = filters[key] || "";
            field.querySelector("select").addEventListener("change", event => {
                filters[key] = event.target.value;
                applyFilters();
            });
            menu.appendChild(field);
        });
        if (!menu.children.length) {
            const empty = document.createElement("p");
            empty.className = "filter-dialog__empty";
            empty.textContent = "Tiada penapis tersedia untuk rekod ini.";
            menu.appendChild(empty);
        }
    }

    function applyFilters() {
        const query = ($("participantSearch").value || "").trim().toLowerCase();
        filteredRows = rows.filter(row => {
            if (!participantMatchesUnit(row, selectedParticipantUnit)) return false;
            if (query && !participantSearchText(row).includes(query)) return false;
            return Object.entries(filters).every(([key, value]) => {
                if (!value) return true;
                const valuesForRow = participantFilterValues(row, key);
                return value === "__EMPTY__"
                    ? !valuesForRow.some(item => String(item ?? "").trim())
                    : valuesForRow.some(item => String(item ?? "").trim() === value);
            });
        });
        if (sortColumn >= 0) {
            const key = columns[sortColumn][0];
            filteredRows.sort((a, b) => {
                const result = String(cellValue(a, key)).localeCompare(String(cellValue(b, key)), undefined, {
                    numeric: true, sensitivity: "base"
                });
                return sortDirection === "asc" ? result : -result;
            });
        }
        currentPage = Math.min(currentPage, Math.max(1, Math.ceil(filteredRows.length / pageSize)));
        render();
    }

    function updateParticipantUnitSelection() {
        $("participantUnitSelector").querySelectorAll("[data-participant-unit]").forEach(card => {
            card.setAttribute(
                "aria-pressed",
                String(card.dataset.participantUnit === selectedParticipantUnit)
            );
        });
        if (typeof window.applyAppPermissions === "function") {
            window.applyAppPermissions();
        }
    }

    function updateParticipantTableColumns() {
        let additionalColumns = [];
        if (canViewUlkDetails && selectedParticipantUnit === "ULK") {
            additionalColumns = ulkColumns;
        } else if (canViewUpaDetails && selectedParticipantUnit === "UPA") {
            additionalColumns = upaColumns;
        }
        const nextColumns = [...baseColumns];
        if (selectedParticipantUnit === "UPA" && additionalColumns.length) {
            const catatanIndex = nextColumns.findIndex(([key]) => key === "catatan");
            nextColumns.splice(catatanIndex >= 0 ? catatanIndex : nextColumns.length, 0, ...additionalColumns);
        } else {
            nextColumns.push(...additionalColumns);
        }
        if (nextColumns.length === columns.length
            && nextColumns.every(([key], index) => key === columns[index][0])) {
            return false;
        }

        const visibilityByKey = new Map(
            columns.map(([key], index) => [key, visibleColumns[index]])
        );
        const widthsByKey = new Map(
            columns.map(([key], index) => [key, columnWidths[index + 1]])
        );
        const sortKey = sortColumn >= 0 ? columns[sortColumn]?.[0] : null;
        columns = nextColumns;
        const defaults = defaultVisibleColumns();
        visibleColumns = columns.map(([key], index) =>
            visibilityByKey.get(key) ?? defaults[index]
        );
        columnWidths = [
            columnWidths[0] || 45,
            ...columns.map(([key]) => widthsByKey.get(key) || 160),
            columnWidths[columnWidths.length - 1] || 84
        ];
        sortColumn = sortKey ? columns.findIndex(([key]) => key === sortKey) : -1;
        if (sortColumn === -1) sortDirection = "asc";
        selectedCell = null;
        selectionAnchor = null;
        selectionRange = null;
        Object.keys(filters).forEach(key => {
            if (!columns.some(([columnKey]) => columnKey === key)) delete filters[key];
        });
        return true;
    }

    function participantGroupsForUnit(row, unit) {
        const groups = Array.isArray(row.programGroups) && row.programGroups.length
            ? row.programGroups
            : String(row.unit ?? "")
                .split(",")
                .map(value => value.trim())
                .filter(Boolean)
                .map(value => ({ unit: value, programs: row.programs || [] }));
        if (unit === "BPA") return groups;
        return groups.filter(group => participantUnitValueMatches(group.unit, unit));
    }

    function participantUnitValueMatches(value, unit) {
        const normalized = String(value ?? "").trim().toUpperCase();
        return normalized === unit
            || (participantUnitLabels[unit] || []).some(label => normalized === label);
    }

    function participantMatchesUnit(row, unit) {
        return unit === "BPA" || participantGroupsForUnit(row, unit).length > 0;
    }

    function participantFilterValues(row, key) {
        if (selectedParticipantUnit === "BPA") {
            return key === "programs" ? row.programs || [] : [row[key]];
        }
        const groups = participantGroupsForUnit(row, selectedParticipantUnit);
        if (key === "programs") {
            return groups.flatMap(group => group.programs || []);
        }
        if (key === "unit") {
            return groups.map(group => group.unit);
        }
        return [row[key]];
    }

    function participantSearchText(row) {
        let searchable = searchableTextByRow.get(row);
        if (searchable === undefined) {
            searchable = Object.values(row).flat().join(" ").toLowerCase();
            searchableTextByRow.set(row, searchable);
        }
        return searchable;
    }

    function refreshParticipantSearchText(row) {
        if (searchableTextByRow.has(row)) {
            searchableTextByRow.set(row, Object.values(row).flat().join(" ").toLowerCase());
        }
    }

    function render() {
        const table = $("participantTableBody").closest("table");
        document.querySelector(".participant-page")?.classList.remove("data-content-pending");
        $("participantLoading").style.display = "none";
        $("participantEmpty").style.display = rows.length ? "none" : "block";
        $("participantNoResults").style.display = rows.length && !filteredRows.length ? "block" : "none";
        $("participantTableWrapper").style.display = filteredRows.length ? "block" : "none";
        const unitLabel = selectedParticipantUnit === "BPA" ? "Semua unit" : selectedParticipantUnit;
        $("participantRecordCount").textContent =
            `${filteredRows.length.toLocaleString()} rekod · ${unitLabel}`;
        const head = table.tHead;
        head.innerHTML = "";
        const headerRow = head.insertRow();
        appendHeader(headerRow, "", -1);
        columns.forEach(([key, label], index) => {
            if (key === "programs") return;
            if (visibleColumns[index]) appendHeader(headerRow, label, index);
        });
        const actionHeader = document.createElement("th");
        actionHeader.className = "row-action-column";
        actionHeader.setAttribute("aria-label", "Tindakan");
        applyWidth(actionHeader, columns.length + 1);
        headerRow.appendChild(actionHeader);
        const body = $("participantTableBody");
        const renderedRows = document.createDocumentFragment();
        const start = (currentPage - 1) * pageSize;
        filteredRows.slice(start, start + pageSize).forEach((row, offset) => {
            const actualIndex = rowIndexByRow.get(row) ?? -1;
            const tr = document.createElement("tr");
            const numberCell = document.createElement("td");
            numberCell.className = "row-select-cell";
            numberCell.innerHTML = `<span class="row-number">${start + offset + 1}</span>`;
            tr.appendChild(numberCell);
            columns.forEach(([key], columnIndex) => {
                if (key === "programs") return;
                if (!visibleColumns[columnIndex]) return;
                const td = document.createElement("td");
                td.className = "excel-cell";
                if (key === "ulkPemantauanAkuJanji") {
                    const checkbox = document.createElement("input");
                    checkbox.type = "checkbox";
                    checkbox.className = "participant-inline-checkbox";
                    checkbox.checked = isCheckedValue(cellValue(row, key));
                    checkbox.disabled = !editable(key);
                    checkbox.dataset.participantCheckbox = key;
                    checkbox.setAttribute("aria-label", "SST & Aku Janji");
                    td.classList.add("participant-checkbox-cell");
                    td.appendChild(checkbox);
            } else if (key === "upaSsm") {
                    const checkbox = document.createElement("input");
                    checkbox.type = "checkbox";
                    checkbox.className = "participant-inline-checkbox";
                    checkbox.checked = isCheckedValue(cellValue(row, key));
                    checkbox.disabled = !editable(key);
                    checkbox.dataset.participantCheckbox = key;
                    checkbox.setAttribute("aria-label", "SSM");
                    td.classList.add("participant-checkbox-cell");
                    td.appendChild(checkbox);
                } else if (key === "jumlahProgram") {
                    td.textContent = `${cellValue(row, key)} Program`;
                } else {
                    td.textContent = cellValue(row, key);
                }
                td.title = td.textContent;
                td.tabIndex = 0;
                td.dataset.rowIndex = String(actualIndex);
                td.dataset.columnIndex = String(columnIndex);
                applyWidth(td, columnIndex + 1);
                tr.appendChild(td);
            });
            const actionCell = document.createElement("td");
            actionCell.className = "row-action-cell";
            actionCell.dataset.rowIndex = String(actualIndex);
            applyWidth(actionCell, columns.length + 1);
            const actionButtons = document.createElement("div");
            actionButtons.className = "participant-row-actions";
            const programsButton = document.createElement("button");
            const canEditParticipant = typeof window.canEditAppPage === "function" &&
                window.canEditAppPage("participants");
            const participantActionLabel = canEditParticipant
                ? "Edit Maklumat Peserta"
                : "Lihat maklumat peserta";
            programsButton.type = "button";
            programsButton.className = "budget-row-action";
            programsButton.setAttribute(
                "aria-label",
                `${participantActionLabel} ${row.nama || row.kadPengenalan || ""}`.trim()
            );
            programsButton.title = participantActionLabel;
            programsButton.innerHTML = `<i class="bi ${canEditParticipant ? "bi-pencil" : "bi-three-dots"}" aria-hidden="true"></i>`;
            actionButtons.appendChild(programsButton);
            if (canEditParticipant) {
                const deleteButton = document.createElement("button");
                deleteButton.type = "button";
                deleteButton.className = "row-delete-button";
                deleteButton.setAttribute(
                    "aria-label",
                    `Padam rekod ${row.nama || row.kadPengenalan}`
                );
                deleteButton.title = "Padam rekod";
                deleteButton.innerHTML = '<i class="bi bi-trash3" aria-hidden="true"></i>';
                actionButtons.appendChild(deleteButton);
            }
            actionCell.appendChild(actionButtons);
            tr.appendChild(actionCell);
            renderedRows.appendChild(tr);
        });
        body.replaceChildren(renderedRows);
        applyWidth(numberCellForHeader(headerRow), 0);
        updatePagination();
        updateSelection();
        const save = $("participantSaveButton");
        if (save) {
            const hasChanges = pendingChanges.size > 0;
            save.disabled = !hasChanges;
            save.title = hasChanges ? "Simpan perubahan" : "Disimpan";
            save.setAttribute("aria-label", save.title);
            if (!save.querySelector(".bi-floppy")) {
                save.innerHTML = '<i class="bi bi-floppy"></i>';
            }
            save.classList.remove("is-saving");
            save.classList.toggle("has-changes", hasChanges);
            save.classList.toggle("saved", !hasChanges);
        }
    }

    function numberCellForHeader(header) {
        return header.cells[0];
    }

    function openParticipantDetailsModal(row) {
        const dialog = $("participantListProgramsDialog");
        const title = $("participantListProgramsTitle");
        const subtitle = $("participantListProgramsSubtitle");
        const sourceHint = $("participantListProgramsSource");
        const detailFields = $("participantListParticipantDetails");
        const list = $("participantListPrograms");
        if (!dialog || !title || !subtitle || !sourceHint || !detailFields || !list) return;
        cleanupDialogSelects(dialog);

        const programs = normalizeProgramList(row.programs);
        const programGroups = Array.isArray(row.programGroups) && row.programGroups.length
            ? row.programGroups
            : [{ unit: row.unit || "Unit tidak dinyatakan", programs }];
        const canEdit = typeof window.canEditAppPage === "function" &&
            window.canEditAppPage("participants");
        const sourceFiles = Array.isArray(row.sourceFiles)
            ? row.sourceFiles
            : row.sourceFile ? [row.sourceFile] : [];
        programsModalRow = row;
        programsModalCanEdit = canEdit;
        programsModalOriginals = new Map();
        title.textContent = canEdit ? "Edit Maklumat Peserta" : "Maklumat Peserta";
        subtitle.textContent = participantDetailsSubtitle(row, programs.length);
        sourceHint.textContent = sourceFiles.length
            ? canEdit
                ? `Perubahan maklumat peserta dan program akan dikemas kini selepas menekan Simpan. Fail sumber: ${sourceFiles.join(", ")}`
                : `Fail sumber peserta ini: ${sourceFiles.join(", ")}`
            : "Fail sumber tidak diketahui.";
        const details = [
            ["nama", "Nama", 3],
            ["kadPengenalan", "Kad Pengenalan", 1],
            ["telefon", "Telefon", 1],
            ["ketegori", "Kategori", 1],
            ...(canViewUlkDetails && selectedParticipantUnit === "ULK"
                ? [["ulkStatusBayarIkutTuntutanBayaran", "Status Bayar Zakat", 1]]
                : [["status", "Status", 1]]),
            ["asnaf", "Asnaf", 1],
            ["jenisBantuan", "Jenis Bantuan", 2],
            ["incomeBefore", "Pendapatan Awal/Sebelum", 1],
            ["incomeAfter", "Pendapatan Semasa/Selepas", 1],
            ["catatan", "Catatan", 4, "textarea"]
        ];
        detailFields.replaceChildren(...details.map(([key, label, columnSpan, type]) => {
            const field = document.createElement("div");
            field.className = `participant-detail-field participant-detail-field--span-${columnSpan}`;
            const name = document.createElement("label");
            const input = document.createElement(type === "textarea" ? "textarea" : "input");
            const inputId = `participant-detail-${key}`;
            name.htmlFor = inputId;
            name.textContent = label;
            input.id = inputId;
            input.className = "form-control participant-detail-input";
            input.dataset.participantDetailField = key;
            input.dataset.originalValue = String(row[key] ?? "");
            input.value = String(row[key] ?? "");
            input.setAttribute("aria-label", label);
            input.readOnly = !canEdit;
            if (type === "textarea") input.rows = 3;
            input.addEventListener("input", () => {
                persistChange(programsModalRow, key, input.value, input.dataset.originalValue);
                applyFilters();
            });
            field.append(name, input);
            return field;
        }));
        const ulkSection = $("participantListUlkSection");
        if (ulkSection) ulkSection.hidden =
            !canViewUlkDetails || selectedParticipantUnit !== "ULK";
        renderParticipantUlkFields(
            $("participantListUlkFields"),
            row,
            isUlkUser && canEdit,
            (key, value) => {
                const oldValue = ["ulkTarikhMula", "ulkTarikhTamat", "ulkTarikhSuratTawaranKerja"].includes(key)
                    ? participantDateInputValue(row[key])
                    : String(row[key] ?? "");
                persistChange(programsModalRow, key, value, oldValue);
                applyFilters();
            },
            true
        );
        const upaSection = $("participantListUpaSection");
        if (upaSection) upaSection.hidden =
            !canViewUpaDetails || selectedParticipantUnit !== "UPA";
        renderParticipantUpaFields(
            $("participantListUpaFields"),
            row,
            canEditUpaDetails && canEdit,
            (key, value) => persistChange(programsModalRow, key, value, isCheckedValue(row[key]) ? "TRUE" : "FALSE"),
            "participantListUpaSsm",
            4
        );
        list.replaceChildren();
        list.classList.toggle("is-editing", canEdit);
        $("addParticipantListProgram").hidden = !canEdit;
        $("participantListProgramsSaveHint").hidden = !canEdit;
        const populatedProgramGroups = programGroups
            .map(group => ({
                unit: String(group.unit ?? "").trim() || "Unit tidak dinyatakan",
                programs: normalizeProgramList(group.programs)
            }))
            .filter(group => group.programs.length);
        if (populatedProgramGroups.length) {
            populatedProgramGroups.forEach(group => {
                const heading = document.createElement("li");
                heading.className = "participant-program-unit-heading";
                heading.textContent = group.unit;
                list.appendChild(heading);
                group.programs.forEach(program => {
                    if (canEdit) {
                        appendParticipantProgramInput(program, program);
                    } else {
                        const item = document.createElement("li");
                        item.textContent = program;
                        list.appendChild(item);
                    }
                });
            });
        } else if (!canEdit) {
            const item = document.createElement("li");
            item.textContent = "Tiada program disenaraikan.";
            item.className = "participant-programs-empty";
            list.appendChild(item);
        }

        dialog.classList.remove("is-closing");
        if (!dialog.open) dialog.showModal();
        $("closeParticipantListPrograms")?.focus();
    }

    function participantDetailsSubtitle(row, programCount) {
        const identity = String(row.kadPengenalan ?? "").trim();
        return [
            row.nama || "Peserta",
            identity,
            `${programCount} program`
        ].filter(Boolean).join(" · ");
    }

    function normalizeProgramList(value) {
        const values = Array.isArray(value)
            ? value
            : String(value ?? "").split(",");
        const normalized = [];
        values.forEach(item => {
            const name = String(item ?? "").trim();
            const comparableName = normalizeProgramName(name).toLowerCase();
            if (
                name &&
                !normalized.some(existing =>
                    normalizeProgramName(existing).toLowerCase() === comparableName
                )
            ) {
                normalized.push(name);
            }
        });
        return normalized;
    }

    function normalizeProgramName(value) {
        return String(value ?? "").replace(/[ \t]*[\r\n]+[ \t]*/g, " ").trim();
    }

    function sameProgramLists(first, second) {
        const normalizedFirst = normalizeProgramList(first);
        const normalizedSecond = normalizeProgramList(second);
        return normalizedFirst.length === normalizedSecond.length &&
            normalizedFirst.every((name, index) =>
                normalizeProgramName(name) === normalizeProgramName(normalizedSecond[index])
            );
    }

    function participantProgramsForUnit(unit = selectedParticipantUnit) {
        const unitCode = String(unit ?? "BPA").trim().toUpperCase() || "BPA";
        const programs = rows.flatMap(row =>
            participantGroupsForUnit(row, unitCode).flatMap(group => group.programs || [])
        );
        return normalizeProgramList(programs).sort((left, right) =>
            left.localeCompare(right, undefined, { sensitivity: "base" })
        );
    }

    function positionParticipantProgramSuggestions(state) {
        const bounds = state.input.getBoundingClientRect();
        const dialog = state.dialog;
        if (!dialog) {
            const below = Math.max(0, window.innerHeight - bounds.bottom - 8);
            const above = Math.max(0, bounds.top - 8);
            const dropUp = below < 260 && above > below;
            state.popup.style.left = `${Math.max(0, Math.min(bounds.left, window.innerWidth - bounds.width))}px`;
            state.popup.style.width = `${bounds.width}px`;
            state.popup.style.right = "auto";
            state.popup.style.top = dropUp ? "auto" : `${bounds.bottom + 7}px`;
            state.popup.style.bottom = dropUp ? `${window.innerHeight - bounds.top + 7}px` : "auto";
            state.popup.style.maxHeight = `${Math.max(60, Math.min(260, dropUp ? above : below))}px`;
            return;
        }

        const dialogBounds = dialog.getBoundingClientRect();
        const viewportBottom = Math.min(window.innerHeight, dialogBounds.bottom);
        const viewportTop = Math.max(0, dialogBounds.top);
        const below = Math.max(0, viewportBottom - bounds.bottom - 8);
        const above = Math.max(0, bounds.top - viewportTop - 8);
        const dropUp = below < 260 && above > below;
        state.popup.style.left = `${bounds.left - dialogBounds.left - dialog.clientLeft}px`;
        state.popup.style.width = `${bounds.width}px`;
        state.popup.style.right = "auto";
        state.popup.style.top = dropUp
            ? "auto"
            : `${bounds.bottom + 7 - dialogBounds.top - dialog.clientTop}px`;
        state.popup.style.bottom = dropUp
            ? `${dialog.clientHeight - (bounds.top - dialogBounds.top - dialog.clientTop) + 7}px`
            : "auto";
        state.popup.style.maxHeight = `${Math.max(60, Math.min(260, dropUp ? above : below))}px`;
    }

    function closeParticipantProgramSuggestions() {
        const state = participantProgramSuggestionState;
        if (!state) return;
        document.removeEventListener("pointerdown", state.closeOnPointerDown, true);
        window.removeEventListener("resize", state.reposition);
        window.removeEventListener("scroll", state.reposition, true);
        state.dialog?.removeEventListener("scroll", state.reposition, true);
        state.input.setAttribute("aria-expanded", "false");
        state.input.removeAttribute("aria-controls");
        state.popup.remove();
        participantProgramSuggestionState = null;
    }

    function renderParticipantProgramSuggestions(state) {
        const query = state.input.value.trim().toLocaleLowerCase();
        state.options = participantProgramsForUnit(state.unit).filter(program =>
            !query || program.toLocaleLowerCase().includes(query)
        );
        state.activeIndex = state.options.findIndex(program =>
            program.toLocaleLowerCase() === query
        );
        state.popup.replaceChildren();
        state.options.forEach((program, index) => {
            const option = document.createElement("button");
            option.type = "button";
            option.className = "custom-select-option";
            option.setAttribute("role", "option");
            option.setAttribute("aria-selected", String(index === state.activeIndex));
            if (index === state.activeIndex) option.classList.add("active");
            option.textContent = program;
            option.addEventListener("pointerdown", event => event.preventDefault());
            option.addEventListener("click", () => {
                state.input.value = program;
                state.input.dispatchEvent(new Event("change", { bubbles: true }));
                closeParticipantProgramSuggestions();
            });
            state.popup.appendChild(option);
        });
        state.popup.style.display = state.options.length ? "block" : "none";
        state.input.setAttribute("aria-expanded", String(state.options.length > 0));
        positionParticipantProgramSuggestions(state);
    }

    function openParticipantProgramSuggestions(input) {
        if (participantProgramSuggestionState?.input === input) {
            renderParticipantProgramSuggestions(participantProgramSuggestionState);
            return;
        }
        closeParticipantProgramSuggestions();

        const dialog = input.closest("dialog");
        const popup = document.createElement("div");
        popup.className = dialog
            ? "custom-select-menu custom-select-menu-portal custom-select-menu-dialog-portal"
            : "custom-select-menu custom-select-menu-portal";
        popup.id = `participantProgramSuggestions${++participantProgramSuggestionsSequence}`;
        popup.setAttribute("role", "listbox");
        (dialog || document.body).appendChild(popup);
        input.setAttribute("aria-controls", popup.id);
        input.setAttribute("aria-expanded", "false");
        input.setAttribute("aria-autocomplete", "list");
        input.setAttribute("aria-haspopup", "listbox");

        const state = {
            input,
            dialog,
            popup,
            unit: input.dataset.programSuggestionUnit,
            options: [],
            activeIndex: -1,
            reposition: null,
            closeOnPointerDown: null
        };
        state.reposition = () => positionParticipantProgramSuggestions(state);
        state.closeOnPointerDown = event => {
            if (event.target instanceof Node &&
                (input.contains(event.target) || popup.contains(event.target))) return;
            closeParticipantProgramSuggestions();
        };
        participantProgramSuggestionState = state;
        document.addEventListener("pointerdown", state.closeOnPointerDown, true);
        window.addEventListener("resize", state.reposition);
        window.addEventListener("scroll", state.reposition, true);
        dialog?.addEventListener("scroll", state.reposition, true);
        renderParticipantProgramSuggestions(state);
    }

    function refreshParticipantProgramSuggestions(list, unit = selectedParticipantUnit) {
        list?.querySelectorAll("input[data-program-entry]").forEach(input => {
            input.dataset.programSuggestionUnit = unit;
            if (participantProgramSuggestionState?.input === input) {
                participantProgramSuggestionState.unit = unit;
                renderParticipantProgramSuggestions(participantProgramSuggestionState);
            }
        });
    }

    function bindParticipantProgramSuggestions(input) {
        input.addEventListener("focus", () => openParticipantProgramSuggestions(input));
        input.addEventListener("input", () => openParticipantProgramSuggestions(input));
        input.addEventListener("blur", () => {
            window.setTimeout(() => {
                if (participantProgramSuggestionState?.input === input &&
                    !participantProgramSuggestionState.popup.contains(document.activeElement)) {
                    closeParticipantProgramSuggestions();
                }
            }, 0);
        });
        input.addEventListener("keydown", event => {
            const state = participantProgramSuggestionState;
            if (state?.input !== input) return;
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                closeParticipantProgramSuggestions();
                return;
            }
            if (["ArrowDown", "ArrowUp"].includes(event.key) && state.options.length) {
                event.preventDefault();
                const direction = event.key === "ArrowDown" ? 1 : -1;
                state.activeIndex = state.activeIndex < 0
                    ? (direction > 0 ? 0 : state.options.length - 1)
                    : (state.activeIndex + direction + state.options.length) % state.options.length;
                state.popup.querySelectorAll(".custom-select-option")
                    .forEach((option, index) => {
                        const active = index === state.activeIndex;
                        option.classList.toggle("active", active);
                        option.setAttribute("aria-selected", String(active));
                        if (active) option.scrollIntoView({ block: "nearest" });
                    });
                return;
            }
            if (event.key === "Enter" && state.activeIndex >= 0) {
                event.preventDefault();
                const value = state.options[state.activeIndex];
                input.value = value;
                input.dispatchEvent(new Event("change", { bubbles: true }));
                closeParticipantProgramSuggestions();
            }
        });
    }

    function appendParticipantProgramInput(
        value = "",
        originalValue = value,
        list = $("participantListPrograms"),
        unit = selectedParticipantUnit
    ) {
        if (!list) return;
        list.querySelector(".participant-programs-empty")?.remove();

        const item = document.createElement("li");
        const input = document.createElement("input");
        const displayedValue = normalizeProgramName(value);
        const originalProgram = String(originalValue ?? "").trim();
        input.type = "text";
        input.className = "form-control participant-program-input";
        input.dataset.programEntry = "true";
        input.dataset.programSuggestionUnit = unit;
        input.dataset.originalProgram = originalProgram;
        input.dataset.sharedProgramName = normalizeProgramName(originalProgram);
        input.dataset.lastProgramValue = displayedValue;
        input.value = displayedValue;
        input.autocomplete = "off";
        input.setAttribute("aria-label", "Nama program");
        bindParticipantProgramSuggestions(input);

        const removeButton = document.createElement("button");
        removeButton.type = "button";
        removeButton.className = "participant-program-remove";
        removeButton.dataset.removeProgram = "true";
        removeButton.setAttribute("aria-label", "Buang program");
        removeButton.innerHTML = '<i class="bi bi-trash3" aria-hidden="true"></i>';

        item.append(input, removeButton);
        list.appendChild(item);
        return input;
    }

    function getParticipantProgramsDraft() {
        return [...$("participantListPrograms").querySelectorAll(
            "input[data-program-entry]"
        )]
            .map(input => {
                const value = input.value.trim();
                const original = String(input.dataset.originalProgram ?? "").trim();
                return value === normalizeProgramName(original) ? original : value;
            })
            .filter(Boolean);
    }

    function getNewParticipantPrograms() {
        return normalizeProgramList([...$("participantAddPrograms").querySelectorAll(
            "input[data-program-entry]"
        )].map(input => input.value));
    }

    function recordProgramsModalOriginal(row) {
        if (!programsModalOriginals.has(row)) {
            programsModalOriginals.set(row, normalizeProgramList(row.programs));
        }
    }

    function stageParticipantPrograms(row, value) {
        const programs = normalizeProgramList(value);
        const key = `${rowKey(row)}:programs`;
        const existing = pendingChanges.get(key);
        const oldValue = existing?.oldValue ?? normalizeProgramList(row.programs);
        if (sameProgramLists(programs, oldValue)) {
            if (existing) {
                row.programs = normalizeProgramList(oldValue);
                row.jumlahProgram = row.programs.length;
            }
            pendingChanges.delete(key);
            return;
        }

        row.programs = programs;
        row.jumlahProgram = programs.length;
        pendingChanges.set(key, {
            row,
            key: "programs",
            oldValue: normalizeProgramList(oldValue),
            newValue: programs
        });
    }

    function stageParticipantProgramsDraft() {
        if (!programsModalCanEdit || !programsModalRow) return;
        recordProgramsModalOriginal(programsModalRow);
        const programs = getParticipantProgramsDraft();
        stageParticipantPrograms(programsModalRow, programs);
        $("participantListProgramsSubtitle").textContent =
            participantDetailsSubtitle(programsModalRow, programs.length);
    }

    function hasPendingProgramsDraft() {
        const dialog = $("participantListProgramsDialog");
        if (!programsModalCanEdit || !dialog?.open || !programsModalRow) return false;
        const draft = getParticipantProgramsDraft();
        const inputsChanged = [...$("participantListPrograms").querySelectorAll(
            "input[data-program-entry]"
        )].some(input =>
            input.value.trim() !== normalizeProgramName(input.dataset.lastProgramValue)
        );
        return inputsChanged || !sameProgramLists(draft, programsModalRow.programs);
    }

    function replaceParticipantProgramName(programs, oldName, newName) {
        const normalizedOldName = normalizeProgramName(oldName).toLowerCase();
        const replaced = normalizeProgramList(programs).map(program =>
            normalizeProgramName(program).toLowerCase() === normalizedOldName
                ? newName.trim()
                : program
        );
        return normalizeProgramList(replaced);
    }

    async function handleParticipantProgramNameChange(input) {
        const newName = normalizeProgramName(input.value);
        const previousName = normalizeProgramName(input.dataset.lastProgramValue);
        const sharedName = normalizeProgramName(input.dataset.sharedProgramName);
        input.dataset.lastProgramValue = newName;
        stageParticipantProgramsDraft();
        applyFilters();

        if (!sharedName || !newName || newName === previousName || sharedName === newName) {
            return;
        }

        const matchingRows = rows.filter(row =>
            row !== programsModalRow &&
            normalizeProgramList(row.programs).some(program =>
                normalizeProgramName(program).toLowerCase() === sharedName.toLowerCase()
            )
        );
        if (!matchingRows.length) return;

        const pending = (async () => {
            const countLabel = matchingRows.length === 1
                ? "1 peserta lain"
                : `${matchingRows.length} peserta lain`;
            const accepted = await window.confirmBpaAction({
                titleText: "Tukar nama program untuk semua peserta?",
                messageText: `Nama program "${sharedName}" digunakan oleh ${countLabel}. Adakah anda mahu menggunakan nama baharu untuk semua peserta tersebut?`,
                confirmText: "Semua peserta",
                cancelText: "Peserta ini sahaja"
            });
            if (!accepted) return;

            matchingRows.forEach(row => {
                recordProgramsModalOriginal(row);
                stageParticipantPrograms(
                    row,
                    replaceParticipantProgramName(row.programs, sharedName, newName)
                );
            });
            input.dataset.originalProgram = newName;
            input.dataset.sharedProgramName = newName;
            applyFilters();
        })();
        const tracked = pending.catch(showError);
        programsRenamePromptPromise = tracked;
        tracked.then(() => {
            if (programsRenamePromptPromise === tracked) {
                programsRenamePromptPromise = null;
            }
        });
    }

    async function handlePendingProgramInputChanges() {
        if (!programsModalCanEdit) return;
        const inputs = $("participantListPrograms").querySelectorAll(
            "input[data-program-entry]"
        );
        for (const input of inputs) {
            if (
                input.value.trim() !== normalizeProgramName(input.dataset.lastProgramValue)
            ) {
                await handleParticipantProgramNameChange(input);
                await programsRenamePromptPromise;
            }
        }
        await programsRenamePromptPromise;
        stageParticipantProgramsDraft();
        applyFilters();
    }

    function recordProgramsModalHistory() {
        const changes = [...programsModalOriginals.entries()]
            .filter(([row, oldValue]) => !sameProgramLists(oldValue, row.programs))
            .map(([row, oldValue]) => ({
                row,
                key: "programs",
                oldValue: normalizeProgramList(oldValue),
                newValue: normalizeProgramList(row.programs)
            }));
        programsModalOriginals.clear();
        if (changes.length) pushHistory({ type: "changes", changes });
    }

    async function closeProgramsModal() {
        const dialog = $("participantListProgramsDialog");
        if (programsModalClosePromise) return programsModalClosePromise;
        if (!dialog?.open || dialog.classList.contains("is-closing")) return;

        programsModalClosePromise = (async () => {
            closeParticipantProgramSuggestions();
            cleanupDialogSelects(dialog);
            if (programsModalCanEdit && (hasPendingProgramsDraft() || programsRenamePromptPromise)) {
                await handlePendingProgramInputChanges();
            }
            recordProgramsModalHistory();
            dialog.classList.add("is-closing");
            await new Promise(resolve => {
                let finished = false;
                const finish = () => {
                    if (finished) return;
                    finished = true;
                    clearTimeout(timeout);
                    dialog.removeEventListener("animationend", onAnimationEnd);
                    if (dialog.open) dialog.close();
                    dialog.classList.remove("is-closing");
                    resolve();
                };
                const onAnimationEnd = event => {
                    if (event.target === dialog && event.animationName === "bpa-create-dialog-exit") {
                        finish();
                    }
                };
                const timeout = window.setTimeout(finish, 250);
                dialog.addEventListener("animationend", onAnimationEnd);
            });
            programsModalRow = null;
            programsModalCanEdit = false;
        })();

        try {
            await programsModalClosePromise;
        } finally {
            programsModalClosePromise = null;
        }
    }

    function appendHeader(row, label, columnIndex) {
        const th = document.createElement("th");
        if (columnIndex >= 0) th.dataset.columnIndex = String(columnIndex);
        const content = document.createElement("span");
        content.className = "header-content";
        const labelNode = document.createElement("span");
        labelNode.className = "header-label";
        labelNode.textContent = label;
        content.appendChild(labelNode);
        if (columnIndex >= 0) {
            const icon = document.createElement("span");
            icon.className = "sort-icon";
            icon.textContent = sortColumn === columnIndex ? (sortDirection === "asc" ? "▲" : "▼") : "";
            content.appendChild(icon);
            th.addEventListener("click", event => {
                if (event.target.classList.contains("column-resize-handle")) return;
                sortDirection = sortColumn === columnIndex && sortDirection === "asc" ? "desc" : "asc";
                sortColumn = columnIndex;
                selectedCell = null;
                selectionAnchor = null;
                selectionRange = null;
                applyFilters();
            });
        }
        th.appendChild(content);
        if (columnIndex >= 0) {
            const handle = document.createElement("span");
            handle.className = "column-resize-handle";
            handle.addEventListener("mousedown", event => beginResize(event, columnIndex + 1));
            th.appendChild(handle);
        }
        applyWidth(th, columnIndex + 1);
        row.appendChild(th);
    }

    function applyWidth(element, index) {
        if (index === 0) {
            element.style.width = "45px";
            element.style.minWidth = "45px";
            element.style.maxWidth = "45px";
            return;
        }
        if (index > 0) {
            const width = `${columnWidths[index] || 160}px`;
            element.style.width = width;
            element.style.minWidth = width;
            element.style.maxWidth = "none";
            return;
        }
    }

    function beginResize(event, index) {
        event.preventDefault();
        event.stopPropagation();
        const startX = event.clientX;
        const initialWidth = columnWidths[index];
        const move = moveEvent => {
            const width = Math.max(80, Math.min(600, initialWidth + moveEvent.clientX - startX));
            const widthIndexes = index === 4 || index === 5 ? [4, 5] : [index];
            const body = $("participantTableBody");
            const table = body.closest("table");
            widthIndexes.forEach(widthIndex => {
                columnWidths[widthIndex] = width;
                body.querySelectorAll(`[data-column-index="${widthIndex - 1}"]`)
                    .forEach(cell => applyWidth(cell, widthIndex));
                const header = table.tHead.querySelector(`[data-column-index="${widthIndex - 1}"]`);
                if (header) applyWidth(header, widthIndex);
            });
        };
        const stop = () => {
            document.body.classList.remove("resizing-column");
            document.removeEventListener("mousemove", move);
            document.removeEventListener("mouseup", stop);
        };
        document.body.classList.add("resizing-column");
        document.addEventListener("mousemove", move);
        document.addEventListener("mouseup", stop);
    }

    function beginCellSelection(event, cell) {
        if (event.button !== 0) return;
        const position = {
            rowIndex: Number(cell.dataset.rowIndex),
            columnIndex: Number(cell.dataset.columnIndex),
            displayRow: [...document.querySelectorAll("#participantTableBody tr")].indexOf(cell.parentElement)
        };
        mouseSelecting = true;
        if (event.shiftKey && selectionAnchor) {
            selectionRange = { ...selectionAnchor, endRow: position.rowIndex, endColumn: position.columnIndex, endDisplayRow: position.displayRow };
        } else {
            selectionAnchor = position;
            selectionRange = { ...position, endRow: position.rowIndex, endColumn: position.columnIndex, endDisplayRow: position.displayRow };
        }
        selectedCell = position;
        updateSelection();
    }

    document.addEventListener("mouseup", () => { mouseSelecting = false; });

    function selectRange(rowIndex, columnIndex) {
        if (!selectionAnchor) return;
        selectedCell = { rowIndex, columnIndex };
        selectionRange = {
            ...selectionAnchor,
            endRow: rowIndex,
            endColumn: columnIndex,
            endDisplayRow: displayedRowPosition(rowIndex)
        };
        updateSelection();
    }

    function displayedRowPosition(rowIndex) {
        const cell = document.querySelector(`#participantTableBody td[data-row-index="${rowIndex}"]`);
        const table = cell?.closest("table");
        return cell
            ? cell.parentElement.rowIndex - (table?.tHead?.rows.length || 0)
            : -1;
    }

    function updateSelection() {
        const body = $("participantTableBody");
        body.querySelectorAll(".selected-cell, .active-cell")
            .forEach(cell => cell.classList.remove("selected-cell", "active-cell"));
        if (!selectionRange) return;
        const minRow = Math.min(selectionRange.displayRow, selectionRange.endDisplayRow);
        const maxRow = Math.max(selectionRange.displayRow, selectionRange.endDisplayRow);
        const minColumn = Math.min(selectionRange.columnIndex, selectionRange.endColumn);
        const maxColumn = Math.max(selectionRange.columnIndex, selectionRange.endColumn);
        const table = body.closest("table");
        const headerRowCount = table?.tHead?.rows.length || 0;
        const activeRowPosition = selectedCell
            ? displayedRowPosition(selectedCell.rowIndex)
            : -1;
        body.querySelectorAll(".excel-cell").forEach(cell => {
            const row = cell.parentElement.rowIndex - headerRowCount;
            const column = Number(cell.dataset.columnIndex);
            if (row >= minRow && row <= maxRow && column >= minColumn && column <= maxColumn) {
                cell.classList.add("selected-cell");
            }
            if (selectedCell && row === activeRowPosition && column === selectedCell.columnIndex) {
                cell.classList.add("active-cell");
            }
        });
        updateSelectionInfo();
    }

    function clearCellSelectionOnOutsideClick(event) {
        const body = $("participantTableBody");
        const target = event.target;
        if (!body || !(target instanceof Element) || body.closest("table")?.contains(target)) return;
        selectedCell = null;
        selectionAnchor = null;
        selectionRange = null;
        updateSelection();
        updateSelectionInfo();
    }

    function updateSelectionInfo() {
        const selected = [...document.querySelectorAll("#participantTableBody .selected-cell")];
        const rowCount = new Set(selected.map(cell => cell.dataset.rowIndex)).size;
        const columnCount = new Set(selected.map(cell => cell.dataset.columnIndex)).size;
        const info = $("participantSelectionInfo");
        if (info) info.textContent = `${rowCount} baris, ${columnCount} lajur, ${selected.length} sel dipilih`;
    }

    function handleCellKey(event, cell, row, key, columnIndex) {
        if (event.key === "F2") {
            event.preventDefault();
            event.stopPropagation();
            if (editable(key)) startEditing(cell, row, key);
            return;
        }
        if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)) {
            event.preventDefault();
            event.stopPropagation();
            moveCell(cell, event.key);
            return;
        }
        if (event.key === "Tab") {
            event.preventDefault();
            event.stopPropagation();
            moveCell(cell, "ArrowRight", event.shiftKey);
            return;
        }
        if (event.key === "Enter") {
            event.preventDefault();
            event.stopPropagation();
            moveCell(cell, event.shiftKey ? "ArrowUp" : "ArrowDown");
            return;
        }
        if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && editable(key)) {
            event.preventDefault();
            event.stopPropagation();
            startEditing(cell, row, key, event.key);
        }
    }

    function moveCell(cell, direction, reverse = false) {
        const rowIndex = Number(cell.dataset.rowIndex);
        const columnIndex = Number(cell.dataset.columnIndex);
        const visible = columns.map((_, index) => index).filter(index => visibleColumns[index]);
        const displayedIndex = displayedRowPosition(rowIndex);
        if (displayedIndex < 0) return;
        const globalIndex = (currentPage - 1) * pageSize + displayedIndex;
        let columnPosition = visible.indexOf(columnIndex);
        let targetRow = globalIndex;
        if (direction === "ArrowUp" || direction === "ArrowDown") {
            targetRow += direction === "ArrowUp" ? -1 : 1;
        } else {
            columnPosition += reverse ? -1 : 1;
            if (columnPosition < 0) {
                targetRow--;
                columnPosition = visible.length - 1;
            } else if (columnPosition >= visible.length) {
                targetRow++;
                columnPosition = 0;
            }
        }
        if (targetRow < 0 || targetRow >= filteredRows.length) return;
        const nextPage = Math.floor(targetRow / pageSize) + 1;
        if (nextPage !== currentPage) currentPage = nextPage;
        const pageRow = targetRow % pageSize;
        render();
        const target = document.querySelectorAll("#participantTableBody tr")[pageRow]
            ?.querySelector(`.excel-cell[data-column-index="${visible[columnPosition]}"]`);
        if (target) {
            const position = {
                rowIndex: Number(target.dataset.rowIndex),
                columnIndex: Number(target.dataset.columnIndex),
                displayRow: pageRow
            };
            selectedCell = position;
            selectionAnchor = position;
            selectionRange = { ...position, endRow: position.rowIndex, endColumn: position.columnIndex, endDisplayRow: pageRow };
            target.focus();
            updateSelection();
        }
    }

    function openFieldSuggestions(cell, row, input, key) {
        const popup = document.createElement("div");
        popup.className = "recipient-cell-suggestions";
        popup.setAttribute("role", "listbox");
        const cellStyle = window.getComputedStyle(cell);
        popup.style.fontFamily = cellStyle.fontFamily;
        popup.style.fontSize = cellStyle.fontSize;
        popup.style.fontWeight = cellStyle.fontWeight;
        popup.style.lineHeight = cellStyle.lineHeight;
        popup.style.letterSpacing = cellStyle.letterSpacing;
        document.body.appendChild(popup);

        const tableWrapper = $("participantTableWrapper");
        const hideOnScroll = () => {
            popup.style.display = "none";
        };
        tableWrapper?.addEventListener("scroll", hideOnScroll, { passive: true });
        suggestionState = { cell, row, input, popup, key, options: [], activeIndex: -1, tableWrapper, hideOnScroll };
        input.addEventListener("input", updateFieldSuggestions);
        updateFieldSuggestions();
    }

    function updateFieldSuggestions() {
        const state = suggestionState;
        if (!state) return;
        const currentValue = state.input.value.trim();
        const query = currentValue.toLocaleLowerCase();
        const values = new Set(
            rows.map(item => {
                const value = state.key === "ketegori"
                    ? item.kategori ?? item.ketegori
                    : item[state.key];
                return String(value ?? "").trim();
            }).filter(Boolean)
        );
        if (currentValue) values.add(currentValue);
        state.options = [
            ...(query ? [] : [""]),
            ...[...values]
                .filter(value => value.toLocaleLowerCase().includes(query))
                .sort((left, right) => left.localeCompare(right, undefined, { sensitivity: "base" }))
        ];
        state.activeIndex = state.options.findIndex(value =>
            value.toLocaleLowerCase() === currentValue.toLocaleLowerCase()
        );
        state.popup.replaceChildren();
        state.options.forEach((value, index) => {
            const option = document.createElement("button");
            option.type = "button";
            option.className = "recipient-cell-suggestion";
            option.setAttribute("role", "option");
            option.setAttribute("aria-selected", String(index === state.activeIndex));
            if (index === state.activeIndex) option.classList.add("active");
            option.textContent = value;
            option.addEventListener("mousedown", event => event.preventDefault());
            option.addEventListener("click", () => {
                state.input.value = value;
                finishEditing(true);
            });
            state.popup.appendChild(option);
        });
        const rect = state.cell.getBoundingClientRect();
        state.popup.style.display = state.options.length ? "block" : "none";
        state.popup.style.left = `${Math.max(0, Math.min(rect.left, window.innerWidth - rect.width))}px`;
        state.popup.style.top = `${rect.bottom}px`;
        state.popup.style.width = `${rect.width}px`;
    }

    function closeFieldSuggestions() {
        if (!suggestionState) return;
        const { input, popup, tableWrapper, hideOnScroll } = suggestionState;
        input.removeEventListener("input", updateFieldSuggestions);
        tableWrapper?.removeEventListener("scroll", hideOnScroll);
        popup.remove();
        suggestionState = null;
    }

    function startEditing(cell, row, key, initialCharacter = null) {
        if (editingCell || !editable(key)) return;
        editingCell = { cell, row, key, oldValue: cellValue(row, key) };
        const save = $("participantSaveButton");
        if (save) {
            save.disabled = false;
            save.title = "Simpan perubahan";
            save.setAttribute("aria-label", save.title);
            save.classList.add("has-changes");
            save.classList.remove("saved");
        }
        cell.classList.remove("active-cell", "selected-cell");
        cell.classList.add("editing-cell");
        const input = document.createElement("input");
        input.type = "text";
        input.className = "inline-edit-input";
        input.value = initialCharacter ?? editingCell.oldValue;
        cell.textContent = "";
        cell.appendChild(input);
        const hasSuggestions = suggestionColumns.has(key);
        if (hasSuggestions) openFieldSuggestions(cell, row, input, key);
        input.focus();
        if (initialCharacter === null) input.select();
        const handleEditKey = event => {
            if (hasSuggestions && suggestionState?.input === input) {
                const state = suggestionState;
                if (["ArrowDown", "ArrowUp"].includes(event.key) && state.options.length) {
                    event.preventDefault();
                    event.stopPropagation();
                    const direction = event.key === "ArrowDown" ? 1 : -1;
                    state.activeIndex = state.activeIndex < 0
                        ? (direction > 0 ? 0 : state.options.length - 1)
                        : (state.activeIndex + direction + state.options.length) % state.options.length;
                    state.popup.querySelectorAll(".recipient-cell-suggestion").forEach((option, index) => {
                        const active = index === state.activeIndex;
                        option.classList.toggle("active", active);
                        option.setAttribute("aria-selected", String(active));
                        if (active) option.scrollIntoView({ block: "nearest" });
                    });
                    return;
                }
                if (event.key === "Enter" && state.activeIndex >= 0) {
                    event.preventDefault();
                    event.stopPropagation();
                    input.value = state.options[state.activeIndex];
                    finishEditing(true);
                    return;
                }
            }
            if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                finishEditing(false);
            } else if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                event.stopPropagation();
                finishEditing(true).then(() => moveCell(cell, "ArrowDown"));
            } else if (event.key === "Enter" && event.shiftKey) {
                event.preventDefault();
                event.stopPropagation();
                finishEditing(true).then(() => moveCell(cell, "ArrowUp"));
            } else if (event.key === "Tab") {
                event.preventDefault();
                event.stopPropagation();
                finishEditing(true).then(() => moveCell(cell, "ArrowRight", event.shiftKey));
            } else if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
                event.preventDefault();
                event.stopPropagation();
                const start = input.selectionStart ?? input.value.length;
                const end = input.selectionEnd ?? start;
                input.setRangeText(event.key, start, end, "end");
            }
        };
        input.onkeydown = handleEditKey;
        input.onblur = () => finishEditing(true);
    }

    async function finishEditing(save) {
        if (!editingCell) return;
        const state = editingCell;
        closeFieldSuggestions();
        editingCell = null;
        state.cell.classList.remove("editing-cell");
        const input = state.cell.querySelector(".inline-edit-input");
        const newValue = save ? (input?.value || "").trim() : state.oldValue;
        state.cell.textContent = newValue;
        if (!save || newValue === state.oldValue) {
            render();
            return;
        }

        try {
            const pendingKey = `${rowKey(state.row)}:${state.key}`;
            const existing = pendingChanges.get(pendingKey);
            state.row[state.key] = newValue;
            if (newValue === (existing?.oldValue ?? state.oldValue)) pendingChanges.delete(pendingKey);
            else pendingChanges.set(pendingKey, { row: state.row, key: state.key, oldValue: existing?.oldValue ?? state.oldValue, newValue });
            pushHistory({ type: "changes", changes: [{ row: state.row, key: state.key, oldValue: state.oldValue, newValue }] });
            render();
        } catch (error) {
            showError(error);
            render();
        }
    }

    async function exportToExcel() {
        try {
            if (editingCell) await finishEditing(true);
            applyFilters();

            const exportColumns = columns.filter((_, index) => visibleColumns[index]);
            const worksheetData = [
                exportColumns.map(([, label]) => label),
                ...filteredRows.map(row =>
                    exportColumns.map(([key]) => cellValue(row, key))
                )
            ];
            await window.ExcelExportUtils.downloadWorkbook(
                worksheetData,
                `peserta-program-${new Date().toISOString().slice(0, 10)}.xlsx`,
                "Peserta Program",
                "participants"
            );
        } catch (error) {
            showError(error);
        }
    }

    function selectedCells() {
        if (!selectionRange) return [];
        const minRow = Math.min(selectionRange.displayRow, selectionRange.endDisplayRow);
        const maxRow = Math.max(selectionRange.displayRow, selectionRange.endDisplayRow);
        const minColumn = Math.min(selectionRange.columnIndex, selectionRange.endColumn);
        const maxColumn = Math.max(selectionRange.columnIndex, selectionRange.endColumn);
        const result = [];
        for (let position = minRow; position <= maxRow; position++) {
            const rowCell = document.querySelectorAll("#participantTableBody tr")[position]
                ?.querySelector("td[data-row-index]");
            const rowIndex = rowCell ? Number(rowCell.dataset.rowIndex) : -1;
            for (let columnIndex = minColumn; columnIndex <= maxColumn; columnIndex++) {
                const key = columns[columnIndex]?.[0];
                const row = rows[rowIndex];
                if (row && key && editable(key)) result.push({ row, key, oldValue: cellValue(row, key) });
            }
        }
        return result;
    }

    function handleKeyboard(event) {
        const programsDialog = $("participantListProgramsDialog");
        if (event.key === "Escape" && programsDialog?.open) {
            event.preventDefault();
            closeProgramsModal().catch(showError);
            return;
        }
        if (programsDialog?.open) return;
        if (!$("participantTableBody")) return;
        const modifier = event.ctrlKey || event.metaKey;
        if (modifier && event.key.toLowerCase() === "s") {
            event.preventDefault();
            if (editingCell) {
                finishEditing(true).then(saveChanges);
            } else {
                saveChanges();
            }
            return;
        }
        if (event.key === "Escape" && $("participantAddForm")?.open) {
            event.preventDefault();
            closeAddForm();
            return;
        }
        if (event.key === "Escape" && $("participantDeleteConfirmation")?.classList.contains("show")) {
            event.preventDefault();
            closeDeleteConfirmation();
            return;
        }
        const target = event.target;
        const typing = target.matches?.("input, textarea, select, button, [contenteditable='true']");
        if (modifier && event.key.toLowerCase() === "z" && !typing) {
            event.preventDefault();
            undo();
        } else if (modifier && (event.key.toLowerCase() === "y" || (event.shiftKey && event.key.toLowerCase() === "z")) && !typing) {
            event.preventDefault();
            redo();
        } else if (event.key === "Delete" && !typing) {
            event.preventDefault();
            clearSelection();
        }
    }

    async function copySelection() {
        const cells = selectedCells();
        if (!cells.length) return;
        const end = selectionRange;
        const minRow = Math.min(end.rowIndex, end.endRow);
        const maxRow = Math.max(end.rowIndex, end.endRow);
        const minColumn = Math.min(end.columnIndex, end.endColumn);
        const maxColumn = Math.max(end.columnIndex, end.endColumn);
        const text = [];
        for (let rowIndex = minRow; rowIndex <= maxRow; rowIndex++) {
            const row = rows[rowIndex];
            const line = [];
            for (let columnIndex = minColumn; columnIndex <= maxColumn; columnIndex++) {
                const key = columns[columnIndex]?.[0];
                line.push(row && key ? cellValue(row, key) : "");
            }

            text.push(line.join("\t"));
        }
        const output = text.join("\r\n");
        try {
            await navigator.clipboard.writeText(output);
        } catch {
            const textarea = document.createElement("textarea");
            textarea.value = output;
            textarea.style.position = "fixed";
            textarea.style.left = "-9999px";
            document.body.appendChild(textarea);
            textarea.select();
            document.execCommand("copy");
            textarea.remove();
        }
    }

    function copyClipboard(event) {
        if (!$("participantTableBody")) return;
        if (event.target.matches?.("input, textarea, select, [contenteditable='true']")) return;
        const range = selectedCells();
        if (!range.length) return;
        const rowsInRange = new Map();
        range.forEach(cell => {
            if (!rowsInRange.has(cell.row)) rowsInRange.set(cell.row, []);
            rowsInRange.get(cell.row).push(cell);
        });
        const output = [...rowsInRange.values()]
            .map(row => row.sort((a, b) => columns.findIndex(column => column[0] === a.key) - columns.findIndex(column => column[0] === b.key))
                .map(cell => cellValue(cell.row, cell.key)).join("\t"))
            .join("\r\n");
        event.clipboardData.setData("text/plain", output);
        event.preventDefault();
    }

    function cutClipboard(event) {
        if (!$("participantTableBody")) return;
        copyClipboard(event);
        if (event.defaultPrevented) clearSelection();
    }

    function pasteClipboard(event) {
        if (!$("participantTableBody")) return;
        if (event.target.matches?.("input, textarea, select, [contenteditable='true']")) return;
        const text = event.clipboardData?.getData("text/plain");
        if (!text || !selectionAnchor) return;
        event.preventDefault();
        pasteText(text);
    }

    async function pasteText(text) {
        const matrix = text.replace(/\r/g, "").split("\n").filter(line => line.length).map(line => line.split("\t"));
        if (!matrix.length || !selectionAnchor) return;
        const changes = [];
        matrix.forEach((line, rowOffset) => line.forEach((value, columnOffset) => {
            const row = rows[selectionAnchor.rowIndex + rowOffset];
            const key = columns[selectionAnchor.columnIndex + columnOffset]?.[0];
            if (!row || !editable(key)) return;
            const oldValue = cellValue(row, key);
            if (oldValue !== value) changes.push({ row, key, oldValue, newValue: value });
        }));
        if (!changes.length) return;
        try {
            for (const change of changes) await persistChange(change.row, change.key, change.newValue, change.oldValue);
            pushHistory({ type: "changes", changes });
            render();
        } catch (error) {
            showError(error);
        }
    }

    async function clearSelection() {
        const changes = selectedCells().filter(change => change.oldValue !== "");
        if (!changes.length) return;
        try {
            for (const change of changes) await persistChange(change.row, change.key, "", change.oldValue);
            pushHistory({ type: "changes", changes: changes.map(change => ({ ...change, newValue: "" })) });
            render();
            if (selectedCell) {
                const current = document.querySelector(
                    `#participantTableBody .excel-cell[data-row-index="${selectedCell.rowIndex}"][data-column-index="${selectedCell.columnIndex}"]`
                );
                current?.focus();
            }
        } catch (error) {
            showError(error);
        }
    }

    async function persistChange(row, key, value, oldValue = cellValue(row, key)) {
        if (key === "programs") {
            const programs = normalizeProgramList(value);
            const pendingKey = `${rowKey(row)}:${key}`;
            const existing = pendingChanges.get(pendingKey);
            const originalPrograms = existing?.oldValue ?? normalizeProgramList(oldValue);
            row.programs = programs;
            row.jumlahProgram = programs.length;
            refreshParticipantSearchText(row);
            if (sameProgramLists(programs, originalPrograms)) {
                pendingChanges.delete(pendingKey);
            } else {
                pendingChanges.set(pendingKey, {
                    row,
                    key,
                    oldValue: normalizeProgramList(originalPrograms),
                    newValue: programs
                });
            }
            return;
        }

        row[key] = value;
        refreshParticipantSearchText(row);
        const pendingKey = `${rowKey(row)}:${key}`;
        const existing = pendingChanges.get(pendingKey);
        if (value === oldValue || (existing && existing.oldValue === value)) pendingChanges.delete(pendingKey);
        else pendingChanges.set(pendingKey, { row, key, oldValue: existing?.oldValue ?? oldValue, newValue: value });
    }

    async function sendChange(row, key, value) {
        const changes = {
            [key]: key === "programs"
                ? normalizeProgramList(value).join(", ")
                : value
        };
        const response = await fetch("/api/peserta-program/records", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ record: { kadPengenalan: row.kadPengenalan, sourceRecords: row.sourceRecords || [] }, changes })
        });
        const result = await response.json().catch(() => ({}));
        if (!response.ok || !result.success) throw new Error(result.error || "Operasi gagal.");
    }

    async function saveChanges() {
        if ($("participantListProgramsDialog")?.open) {
            try {
                await closeProgramsModal();
            } catch (error) {
                showError(error);
                return;
            }
        }
        if (editingCell) await finishEditing(true);
        const save = $("participantSaveButton");
        const savedChangeCount = pendingChanges.size;
        if (!savedChangeCount) return;
        savingChanges = true;
        if (save) {
            save.disabled = true;
            save.title = "Menyimpan...";
            save.setAttribute("aria-label", save.title);
            save.classList.add("is-saving");
            save.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>';
        }
        try {
            for (const { row, key, newValue } of pendingChanges.values()) await sendChange(row, key, newValue);
            pendingChanges.clear();
            render();
            showSaveConfirmation();
        } catch (error) {
            render();
            showError(error);
        } finally {
            savingChanges = false;
            render();
        }
    }

    function pushHistory(action) {
        undoStack.push(action);
        redoStack = [];
    }

    async function replay(action, useNewValue) {
        const changes = action.changes.map(change => ({ ...change, value: useNewValue ? change.newValue : change.oldValue }));
        for (const change of changes) await persistChange(change.row, change.key, change.value);
        applyFilters();
    }

    async function undo() {
        const action = undoStack.pop();
        if (!action) return;
        try { await replay(action, false); redoStack.push(action); } catch (error) { undoStack.push(action); showError(error); }
    }

    async function redo() {
        const action = redoStack.pop();
        if (!action) return;
        try { await replay(action, true); undoStack.push(action); } catch (error) { redoStack.push(action); showError(error); }
    }

    function openAddForm() {
        const form = $("participantAddForm");
        if (!form || form.open) return;
        form.showModal();
        $("participantAddNama")?.focus();
    }

    function closeAddForm() {
        const form = $("participantAddForm");
        if (form?.open) {
            closeParticipantProgramSuggestions();
            cleanupDialogSelects(form);
            window.closeBpaCreateDialog(form);
        }
    }

    async function addRecord() {
        const datasetId = $("participantAddDataset").value;
        const changes = {
            nama: $("participantAddNama").value.trim(),
            kadPengenalan: $("participantAddKP").value.trim(),
            ketegori: $("participantAddCategory").value.trim(),
            asnaf: $("participantAddAsnaf").value.trim(),
            jenisBantuan: $("participantAddJenisBantuan").value.trim(),
            telefon: $("participantAddTelefon").value.trim(),
            incomeBefore: $("participantAddIncomeBefore").value.trim(),
            incomeAfter: $("participantAddIncomeAfter").value.trim(),
            status: $("participantAddStatus").value.trim(),
            catatan: $("participantAddCatatan").value.trim(),
            programs: getNewParticipantPrograms().join(", ")
        };
        if (!$("participantAddUlkSection").hidden) {
            Object.assign(changes, participantUlkFormValues($("participantAddForm")));
        }
        if (!$("participantAddUpaSection").hidden) {
            changes.upaSsm = $("participantAddUpaSsm").checked ? "TRUE" : "FALSE";
        }
        try {
            const response = await fetch("/api/peserta-program/records", {
                method: "POST", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ datasetId, changes })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.error || "Gagal menambah rekod.");
            closeAddForm();
            await load();
        } catch (error) {
            showError(error);
        }
    }

    function openDeleteConfirmation(row) {
        pendingDeleteRow = row;
        $("participantDeleteMessage").textContent =
            `Adakah anda pasti mahu memadam rekod "${row.nama || row.kadPengenalan}"? Tindakan ini tidak boleh dibuat asal.`;
        $("participantDeleteOverlay").classList.add("show");
        $("participantDeleteOverlay").setAttribute("aria-hidden", "false");
        $("participantDeleteConfirmation").classList.add("show");
        $("participantDeleteConfirmation").setAttribute("aria-hidden", "false");
    }

    function closeDeleteConfirmation() {
        $("participantDeleteOverlay").classList.remove("show");
        $("participantDeleteOverlay").setAttribute("aria-hidden", "true");
        $("participantDeleteConfirmation").classList.remove("show");
        $("participantDeleteConfirmation").setAttribute("aria-hidden", "true");
        pendingDeleteRow = null;
    }

    function confirmDelete() {
        if (!pendingDeleteRow) return;
        deleteParticipantRow(pendingDeleteRow);
    }

    async function deleteParticipantRow(row) {
        const button = $("participantConfirmDelete");
        button.disabled = true;
        try {
            const response = await fetch("/api/peserta-program/records", {
                method: "DELETE", headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ record: { kadPengenalan: row.kadPengenalan, sourceRecords: row.sourceRecords || [] } })
            });
            const result = await response.json().catch(() => ({}));
            if (!response.ok || !result.success) throw new Error(result.error || "Gagal memadam rekod.");
            closeDeleteConfirmation();
            await load();
        } catch (error) {
            showError(error);
        } finally {
            button.disabled = false;
        }
    }

    function changePage(action) {
        const total = Math.max(1, Math.ceil(filteredRows.length / pageSize));
        if (action === "First") currentPage = 1;
        if (action === "Previous") currentPage = Math.max(1, currentPage - 1);
        if (action === "Next") currentPage = Math.min(total, currentPage + 1);
        if (action === "Last") currentPage = total;
        render();
    }

    function updatePagination() {
        const total = Math.max(1, Math.ceil(filteredRows.length / pageSize));
        const first = filteredRows.length ? (currentPage - 1) * pageSize + 1 : 0;
        const last = Math.min(currentPage * pageSize, filteredRows.length);
        $("participantPaginationInfo").textContent = `${first}-${last} daripada ${filteredRows.length} baris`;
        $("participantFirstPage").disabled = currentPage === 1;
        $("participantPreviousPage").disabled = currentPage === 1;
        $("participantNextPage").disabled = currentPage === total;
        $("participantLastPage").disabled = currentPage === total;
        const numbers = $("participantPageNumbers");
        numbers.innerHTML = "";
    }

    function showError(error) {
        console.error(error);
        window.alert(error.message || "Operasi gagal.");
    }
})();

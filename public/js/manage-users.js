function initializeUserManagement() {
    const form = document.getElementById("managedUserForm");
    if (!form || form.dataset.initialized === "true") return;
    form.dataset.initialized = "true";

    const usernameInput = document.getElementById("managedUsername");
    const formAvatar = document.getElementById("managedUserFormAvatar");
    const usernameHelp = usernameInput.parentElement.querySelector(".username-help");
    const displayNameInput = document.getElementById("managedDisplayName");
    const emailInput = document.getElementById("managedEmail");
    const unitInput = document.getElementById("managedUnit");
    const accessLevelInput = document.getElementById("managedAccessLevel");
    const passwordInput = document.getElementById("managedPassword");
    const passwordHint = document.getElementById("managedPasswordHint");
    const generatePasswordButton = document.getElementById("generateManagedPasswordButton");
    const saveButton = document.getElementById("saveManagedUserButton");
    const accessButton = document.getElementById("configureManagedAccessButton");
    const statusButton = document.getElementById("managedUserStatusButton");
    const deleteButton = document.getElementById("managedUserDeleteButton");
    const deleteModal = document.getElementById("managedUserDeleteModal");
    const deleteConfirmationInput = document.getElementById("managedUserDeleteConfirmation");
    const deleteConfirmationMessage = document.getElementById("managedUserDeleteMessage");
    const deleteError = document.getElementById("managedUserDeleteError");
    const confirmDeleteButton = document.getElementById("confirmManagedUserDelete");
    const message = document.getElementById("managedUserMessage");
    const usersBody = document.getElementById("managedUsersBody");
    const searchInput = document.getElementById("managedUserSearch");
    const accessFilterOptions = document.querySelectorAll('input[name="managedUserAccessFilter"]');
    const filterButton = document.getElementById("managedUserFilterButton");
    const filterMenu = document.getElementById("managedUserFilterMenu");
    const userActivityBody = document.getElementById("managedUserActivityBody");
    const userActivitySearch = document.getElementById("managedUserActivitySearch");
    const userActivityPaginationInfo = document.getElementById("managedUserActivityPaginationInfo");
    const manageUsersPage = form.closest(".manage-users-page");
    const manageUsersLayout = form.closest(".manage-users-layout");
    const manageUsersCard = form.closest(".manage-users-card");
    const accessModal = document.getElementById("managedUserAccessModal");
    const accessList = document.getElementById("managedUserAccessList");
    const bapimPageDefinitions = [
        { key: "recipients", label: "Penerima Bantuan", editable: true, action: "Boleh sunting rekod" },
        { key: "participants", label: "Senarai Peserta Program", editable: true, action: "Boleh sunting rekod" },
        { key: "usahawan10k", label: "Usahawan 10K", editable: true, action: "Boleh sunting rekod" },
        { key: "upload", label: "Muat Naik Set Data", editable: true, action: "Boleh muat naik dan urus set data" },
        { key: "dataset", label: "Paparan Set Data", editable: true, action: "Boleh sunting set data" },
        { key: "activity", label: "Aktiviti Pengguna", editable: false },
        { key: "account", label: "Profil Pengguna", editable: true, action: "Boleh kemas kini profil" },
        { key: "manageUsers", label: "Pengurusan Pengguna", editable: false }
    ];
    const bpaUnits = [
        { code: "UPP", label: "Unit Pentadbiran dan Pemantauan" },
        { code: "UAK", label: "Unit Akademik dan Kerohanian" },
        { code: "UPU", label: "Unit Pembangunan Usahawan" },
        { code: "UPA", label: "Unit Pengurusan Agro" },
        { code: "ULK", label: "Unit Latihan dan Kerjaya" }
    ];
    const bpaStandalonePageDefinitions = [
        { key: "bpaBudget", label: "Senarai Bajet", editable: true, action: "Boleh urus bajet" },
        { key: "bpaSku", label: "Senarai SKU", editable: true, action: "Boleh urus SKU" },
        { key: "bpaAgensi", label: "Senarai Agensi", editable: true, action: "Boleh urus Agensi" }
    ];
    const bpaAccessSections = [
        {
            key: "bpaDashboard",
            label: "Dashboard",
            children: [
                { key: "bpaDashboardBPA", label: "BPA Dashboard" },
                ...bpaUnits.map(unit => ({ key: `bpaDashboard${unit.code}`, label: `${unit.code} Dashboard` }))
            ]
        },
        {
            key: "bpaPrograms",
            label: "Senarai Program",
            children: [
                { key: "bpaProgramsBPA", label: "BPA Program" },
                ...bpaUnits.map(unit => ({
                    key: `bpaPrograms${unit.code}`,
                    label: `${unit.code} Program`,
                    editable: true,
                    action: "Boleh sunting program"
                }))
            ]
        },
        {
            key: "bpaParticipants",
            label: "Peserta Program",
            children: [
                { key: "bpaParticipantsBPA", label: "BPA Peserta Program", editable: true, action: "Boleh sunting rekod peserta" },
                ...bpaUnits.map(unit => ({
                    key: `bpaParticipants${unit.code}`,
                    label: `${unit.code} Peserta Program`,
                    editable: true,
                    action: "Boleh sunting rekod peserta"
                }))
            ]
        }
    ];
    const bpaPageDefinitions = [
        ...bpaStandalonePageDefinitions,
        ...bpaAccessSections.flatMap(section => section.children)
    ];
    const pageDefinitions = [...bapimPageDefinitions, ...bpaPageDefinitions];
    const navigationGroups = [
        {
            label: "Navigasi Utama",
            pages: [
                { label: "Dashboard", children: bpaAccessSections[0].children },
                { label: "Bajet", children: [bpaStandalonePageDefinitions[0]] },
                { label: "SKU", children: [bpaStandalonePageDefinitions[1]] },
                { label: "Agensi", children: [bpaStandalonePageDefinitions[2]] },
                { label: "Program", children: bpaAccessSections[1].children },
                {
                    label: "Penerima Bantuan & Usahawan 10K",
                    children: bapimPageDefinitions.filter(page =>
                        ["recipients", "usahawan10k"].includes(page.key)
                    )
                },
                {
                    label: "Peserta Program",
                    children: bpaAccessSections[2].children
                },
                {
                    label: "Set Data",
                    children: bapimPageDefinitions.filter(page =>
                        ["upload", "dataset"].includes(page.key)
                    )
                }
            ]
        },
        {
            label: "Menu Pengguna",
            pages: [
                {
                    label: "Profil Pengguna",
                    children: bapimPageDefinitions.filter(page => page.key === "account")
                },
                {
                    label: "Aktiviti Pengguna",
                    children: bapimPageDefinitions.filter(page => page.key === "activity")
                },
                {
                    label: "Pengurusan Pengguna",
                    children: bapimPageDefinitions.filter(page => page.key === "manageUsers")
                },
            ]
        }
    ];
    let users = [];
    let editingUser = null;
    let generatedPassword = null;
    let accessTarget = null;
    let deleteTarget = null;
    let lastSelectedUnitCode = String(unitInput.value || "").toUpperCase();
    let modalAccessLevel = Number(accessLevelInput.value);
    let draftPermissions = defaultNewUserPermissions(Number(accessLevelInput.value));
    let originalModalPermissions = null;
    let isSyncingDerivedAccessLevel = false;
    let userActivities = [];
    let userActivityPage = 1;
    const userActivityRowsPerPage = 10;

    function syncManagedUsersListHeight() {
        if (!manageUsersLayout || !manageUsersCard) return;
        if (window.matchMedia("(max-width: 900px)").matches) {
            manageUsersLayout.style.removeProperty("--managed-users-list-height");
            return;
        }
        manageUsersLayout.style.setProperty(
            "--managed-users-list-height",
            `${manageUsersCard.getBoundingClientRect().height}px`
        );
    }

    syncManagedUsersListHeight();
    new ResizeObserver(syncManagedUsersListHeight).observe(manageUsersCard);

    usernameInput.addEventListener("input", () => {
        const caret = usernameInput.selectionStart;
        const value = usernameInput.value.toLowerCase();
        const username = value.replace(/[^a-z0-9._]/g, "");
        if (username !== usernameInput.value) {
            const cleanCaret = value.slice(0, caret ?? value.length).replace(/[^a-z0-9._]/g, "").length;
            usernameInput.value = username;
            usernameInput.setSelectionRange(cleanCaret, cleanCaret);
        }
    });
    usernameInput.addEventListener("input", () => {
        usernameHelp.hidden = false;
    }, { once: true });
    usernameInput.addEventListener("input", () => updateFormAvatar(usernameInput.value));
    usernameInput.addEventListener("invalid", () => {
        usernameHelp.hidden = false;
    });

    function currentManagerLevel() {
        return Number(window.appCurrentUser?.accessLevel ?? 2);
    }

    function updateFormAvatar(username) {
        const color = window.getInverseTextAverageColor(username || "");
        formAvatar.style.backgroundColor = window.getUserColorBackground(color);
        formAvatar.style.color = window.getUserColorText(color);
    }

    function updateCurrentUserHeader(user) {
        window.appCurrentUser = {
            ...window.appCurrentUser,
            username: user.username,
            displayName: user.displayName,
            unit: String(user.unit ?? window.appCurrentUser?.unit ?? "").toUpperCase(),
            accessLevel: Number(user.accessLevel),
            permissions: user.permissions
        };
        const headerDisplayName = document.getElementById("userDisplayName");
        const headerUsername = document.getElementById("userName");
        const headerIcon = document.getElementById("userIcon");
        if (headerDisplayName) headerDisplayName.textContent = user.displayName.toLocaleUpperCase();
        if (headerUsername) headerUsername.textContent = user.username;
        if (headerIcon) {
            const color = window.getInverseTextAverageColor(user.username);
            headerIcon.style.backgroundColor = window.getUserColorBackground(color);
            headerIcon.style.color = window.getUserColorText(color);
        }
        if (typeof window.applyAppPermissions === "function") window.applyAppPermissions();
    }

    function defaultPermissions(level, unit = unitInput.value) {
        const editable = level <= 2;
        const permissions = Object.fromEntries(pageDefinitions.map(page => [
            page.key,
            {
                access: ["bpaBudget", "bpaSku", "bpaAgensi"].includes(page.key)
                    ? level <= 1
                    : page.key === "manageUsers" ? level <= 1 : true,
                edit: page.editable ? editable : page.key === "manageUsers" && level <= 1
            }
        ]));
        const unitCode = String(unit || "").toUpperCase();
        bpaAccessSections.forEach(section => {
            section.children.forEach(child => {
                if (child.key === "bpaDashboardUPP") {
                    permissions[child.key].access = true;
                } else if (!child.key.endsWith("BPA")) {
                    permissions[child.key].access = level <= 1 || unitCode === child.key.slice(section.key.length);
                } else {
                    permissions[child.key].access = level <= 1;
                }
                permissions[child.key].edit = Boolean(
                    child.editable
                    && (editable || (
                        unitCode !== ""
                        && ["bpaPrograms", "bpaParticipants"].some(sectionKey =>
                            section.key === sectionKey && child.key === `${sectionKey}${unitCode}`
                        )
                    ))
                );
            });
            permissions[section.key] = {
                access: section.children.some(child => permissions[child.key].access),
                edit: false
            };
        });
        permissions.bpa = {
            access: bpaPageDefinitions.some(page => permissions[page.key]?.access),
            edit: false
        };
        permissions.account.edit = true;
        return permissions;
    }

    function defaultNewUserPermissions(level, unit = unitInput.value) {
        const permissions = defaultPermissions(level, unit);
        if (level === 2) {
            ["recipients", "participants", "usahawan10k", "upload", "dataset"].forEach(key => {
                permissions[key] = { access: false, edit: false };
            });
            bpaAccessSections[0].children.forEach(page => {
                permissions[page.key] = { access: false, edit: false };
            });
            bpaAccessSections[2].children.forEach(page => {
                permissions[page.key] = { access: false, edit: false };
            });
            permissions.bpaDashboard = { access: false, edit: false };
            permissions.bpaParticipants = { access: false, edit: false };
            permissions.bpa = {
                access: bpaPageDefinitions.some(page => permissions[page.key]?.access),
                edit: false
            };
            return permissions;
        }
        if (level !== 3) return permissions;

        pageDefinitions.forEach(page => {
            const allowed = page.key === "activity" || page.key === "account";
            permissions[page.key] = {
                access: allowed,
                edit: page.key === "account"
            };
        });
        bpaAccessSections.forEach(section => {
            permissions[section.key] = { access: false, edit: false };
        });
        permissions.bpa = { access: false, edit: false };
        return permissions;
    }

    function safePermissions(permissions, level) {
        const defaults = defaultPermissions(level, unitInput.value);
        const result = {};
        pageDefinitions.forEach(page => {
            const provided = permissions?.[page.key];
            const legacySection = bpaAccessSections.find(section =>
                section.children.some(child => child.key === page.key)
            );
            const legacyPagePermission = page.key === "bpaAgensi" ? permissions?.bpaSku : undefined;
            const legacyAccess = typeof legacyPagePermission?.access === "boolean"
                ? legacyPagePermission.access
                : legacySection && level <= 1
                    ? permissions?.[legacySection.key]?.access
                    : undefined;
            const access = typeof provided?.access === "boolean"
                ? provided.access
                : typeof legacyAccess === "boolean" ? legacyAccess : defaults[page.key].access;
            result[page.key] = {
                access,
                edit: page.key === "manageUsers"
                    ? access
                    : page.editable && access && (typeof provided?.edit === "boolean"
                        ? provided.edit
                        : typeof legacyPagePermission?.edit === "boolean"
                            ? legacyPagePermission.edit
                            : defaults[page.key].edit)
            };
        });
        result.account.access = true;
        result.account.edit = true;
        bpaAccessSections.forEach(section => {
            result[section.key] = {
                access: section.children.some(child => result[child.key].access),
                edit: false
            };
        });
        result.bpa = { access: bpaPageDefinitions.some(page => result[page.key].access), edit: false };
        return result;
    }

    function deriveAccessLevel(permissions, requestedLevel, unit = unitInput.value) {
        if (requestedLevel === 0) return 0;
        if (permissions.manageUsers.access) return 1;
        const unitCode = String(unit || "").toUpperCase();
        const assignedUnitEditKeys = bpaUnits.some(item => item.code === unitCode)
            ? [`bpaPrograms${unitCode}`, `bpaParticipants${unitCode}`]
            : [];
        const assignedUnitEditCount = assignedUnitEditKeys.filter(key =>
            permissions[key]?.access && permissions[key]?.edit
        ).length;
        const hasOnlyAssignedUnitEdit = assignedUnitEditCount === 1
            && !pageDefinitions.some(page =>
                page.key !== "account"
                && page.editable
                && !assignedUnitEditKeys.includes(page.key)
                && permissions[page.key].access
                && permissions[page.key].edit
            );
        if (requestedLevel === 3 && hasOnlyAssignedUnitEdit) return 3;
        if (pageDefinitions.some(page =>
            page.key !== "account"
            && page.editable
            && permissions[page.key].access
            && permissions[page.key].edit
        )) {
            return 2;
        }
        return 3;
    }

    function setDerivedAccessLevel(level) {
        isSyncingDerivedAccessLevel = true;
        try {
            accessLevelInput.value = String(level);
            accessLevelInput.dispatchEvent(new Event("change", { bubbles: true }));
        } finally {
            isSyncingDerivedAccessLevel = false;
        }
    }

    function showMessage(text, type = "error") {
        showDatasetSaveConfirmation(text, type);
        clearMessage();
    }

    function clearMessage() {
        message.hidden = true;
        message.textContent = "";
    }

    function randomIndex(max) {
        const range = 256 - (256 % max);
        const bytes = new Uint8Array(1);
        let value;
        do {
            window.crypto.getRandomValues(bytes);
            value = bytes[0];
        } while (value >= range);
        return value % max;
    }

    function generatePassword() {
        if (!window.crypto || typeof window.crypto.getRandomValues !== "function") {
            showMessage("Penjanaan kata laluan rawak tidak tersedia dalam pelayar ini.");
            return;
        }

        try {
            const uppercase = "ABCDEFGHJKLMNPQRSTUVWXYZ";
            const lowercase = "abcdefghijkmnopqrstuvwxyz";
            const digits = "23456789";
            const symbols = "!@#$%&*+-_";
            const characters = uppercase + lowercase + digits + symbols;
            const passwordCharacters = [
                uppercase[randomIndex(uppercase.length)],
                lowercase[randomIndex(lowercase.length)],
                digits[randomIndex(digits.length)],
                symbols[randomIndex(symbols.length)]
            ];

            while (passwordCharacters.length < 20) {
                passwordCharacters.push(characters[randomIndex(characters.length)]);
            }
            for (let index = passwordCharacters.length - 1; index > 0; index -= 1) {
                const swapIndex = randomIndex(index + 1);
                [passwordCharacters[index], passwordCharacters[swapIndex]] =
                    [passwordCharacters[swapIndex], passwordCharacters[index]];
            }
            generatedPassword = passwordCharacters.join("");
            passwordInput.value = generatedPassword;
            clearMessage();
        } catch (error) {
            console.error("Password generation error:", error);
            showMessage("Tidak dapat menjana kata laluan rawak. Sila cuba lagi.");
        }
    }

    async function copyGeneratedPassword() {
        if (!generatedPassword) {
            showDatasetSaveConfirmation("Jana kata laluan dahulu.", "error");
            return;
        }

        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(generatedPassword);
            } else {
                throw new Error("Clipboard API is unavailable.");
            }
        } catch (clipboardError) {
            const copyBuffer = document.createElement("textarea");
            copyBuffer.value = generatedPassword;
            copyBuffer.setAttribute("readonly", "");
            copyBuffer.style.position = "fixed";
            copyBuffer.style.opacity = "0";
            document.body.appendChild(copyBuffer);
            copyBuffer.select();
            try {
                if (!document.execCommand("copy")) {
                    throw clipboardError;
                }
            } catch (error) {
                console.error("Password copy error:", error);
                showDatasetSaveConfirmation("Tidak dapat menyalin kata laluan.", "error");
                return;
            } finally {
                copyBuffer.remove();
            }
        }

        showDatasetSaveConfirmation("Kata laluan disalin.");
    }

    function updateStatusButton(isActive) {
        const label = isActive ? "Nyahaktifkan Akaun" : "Aktifkan Akaun";
        const icon = isActive ? "bi-person-x" : "bi-person-check";
        statusButton.className = `budget-list-action bpa-budget-save-button managed-user-status-button${isActive ? " is-deactivate" : ""}`;
        statusButton.innerHTML = `<span class="budget-list-action-icon"><i class="bi ${icon}" aria-hidden="true"></i></span><span>${label}</span>`;
    }

    function updateUserActionButtons(user) {
        const isCurrentUser = user.username === window.appCurrentUser?.username;
        const canManageAccount = currentManagerLevel() === 0 || Number(user.accessLevel) > 1;
        const isActive = Number(user.active) === 1;
        statusButton.hidden = isCurrentUser || !canManageAccount;
        deleteButton.hidden = isCurrentUser
            || !canManageAccount
            || isActive
            || Number(user.approvalStatus) === 0;
        updateStatusButton(isActive);
    }

    function updateDeleteConfirmationButton() {
        confirmDeleteButton.disabled = deleteConfirmationInput.value.trim().toLocaleLowerCase() !== "buang";
    }

    function openDeleteConfirmation(user) {
        if (deleteButton.hidden || Number(user.active) === 1 || Number(user.approvalStatus) === 0) return;
        deleteTarget = user;
        deleteConfirmationInput.value = "";
        deleteConfirmationMessage.textContent =
            `Akaun ${user.username} akan dipadam secara kekal. Tindakan ini tidak boleh dibatalkan.`;
        deleteError.hidden = true;
        deleteError.textContent = "";
        updateDeleteConfirmationButton();
        deleteModal.showModal();
        deleteConfirmationInput.focus();
    }

    function closeDeleteConfirmation() {
        if (deleteModal.open) deleteModal.close();
    }

    async function confirmManagedUserDelete() {
        const target = deleteTarget;
        const confirmationText = deleteConfirmationInput.value.trim();
        if (!target || Number(target.active) === 1 || Number(target.approvalStatus) === 0) {
            deleteError.textContent = "Hanya akaun yang telah dinyahaktifkan boleh dipadam.";
            deleteError.hidden = false;
            return;
        }
        if (confirmationText.toLocaleLowerCase() !== "buang") {
            updateDeleteConfirmationButton();
            return;
        }

        confirmDeleteButton.disabled = true;
        try {
            await request(`/api/admin/users/${encodeURIComponent(target.id)}`, {
                method: "DELETE",
                body: JSON.stringify({
                    csrfToken: form.dataset.csrfToken,
                    confirmationText
                })
            });
            deleteModal.close();
            if (editingUser?.id === target.id) resetForm();
            showMessage(`Akaun ${target.username} berjaya dipadam.`, "success");
            await loadUsers();
        } catch (error) {
            console.error("User deletion error:", error);
            deleteError.textContent = error.message;
            deleteError.hidden = false;
        } finally {
            if (deleteModal.open) updateDeleteConfirmationButton();
        }
    }

    function setUnit(value) {
        unitInput.value = value || "";
        unitInput.dispatchEvent(new Event("change", { bubbles: true }));
    }

    function setSaveButtonLabel(label) {
        saveButton.querySelector(".managed-user-save-label").textContent = label;
    }

    function resetForm() {
        editingUser = null;
        generatedPassword = null;
        form.reset();
        setUnit("");
        usernameHelp.hidden = true;
        usernameInput.addEventListener("input", () => {
            usernameHelp.hidden = false;
        }, { once: true });
        usernameInput.readOnly = false;
        updateFormAvatar("");
        passwordInput.required = true;
        passwordHint.textContent = "";
        generatePasswordButton.disabled = false;
        setSaveButtonLabel("Tambah Pengguna");
        statusButton.hidden = true;
        deleteButton.hidden = true;
        accessLevelInput.disabled = false;
        accessButton.disabled = false;
        accessLevelInput.value = "3";
        accessLevelInput.querySelector('option[value="0"]').disabled = currentManagerLevel() !== 0;
        accessLevelInput.dispatchEvent(new Event("change", { bubbles: true }));
        draftPermissions = defaultNewUserPermissions(3);
        clearMessage();
    }

    function canManageTarget(user) {
        return currentManagerLevel() === 0
            || user.username === window.appCurrentUser?.username
            || Number(user.accessLevel) > 1;
    }

    function setFilterMenuOpen(isOpen) {
        filterMenu.classList.toggle("show", isOpen);
        filterButton.setAttribute("aria-expanded", String(isOpen));
        filterButton.closest(".managed-users-list-card").classList.toggle("filter-menu-open", isOpen);
    }

    async function reviewPendingUser(user, accept) {
        if (!accept && !await window.confirmBpaAction({
            titleText: "Tolak permohonan pengguna?",
            messageText: `Akaun ${user.username} akan ditolak dan dinyahaktifkan. Akaun kekal dalam senarai.`,
            confirmText: "Tolak permohonan"
        })) return;

        clearMessage();
        try {
            await request(`/api/admin/users/${encodeURIComponent(user.id)}`, {
                method: "PUT",
                body: JSON.stringify({
                    csrfToken: form.dataset.csrfToken,
                    displayName: user.displayName,
                    accessLevel: user.accessLevel,
                    permissions: user.permissions,
                    active: accept,
                    rejectPending: !accept
                })
            });
            showMessage(
                accept
                    ? `Akaun ${user.username} berjaya diluluskan.`
                    : `Permohonan ${user.username} ditolak dan akaun dinyahaktifkan.`,
                "success"
            );
            await loadUsers();
            await loadManagedUserActivity();
        } catch (error) {
            console.error("Pending user decision error:", error);
            showMessage(error.message);
        }
    }

    function renderUsers() {
        usersBody.replaceChildren();
        const query = searchInput.value.trim().toLocaleLowerCase();
        const accessLevel = document.querySelector('input[name="managedUserAccessFilter"]:checked').value;
        const filteredUsers = users.filter(user =>
            `${user.displayName} ${user.username}`.toLocaleLowerCase().includes(query) &&
            (!accessLevel || Number(user.accessLevel) === Number(accessLevel))
        );
        if (!filteredUsers.length) {
            const empty = document.createElement("div");
            empty.className = "managed-user-list-empty";
            empty.textContent = users.length ? "Tiada pengguna sepadan." : "Tiada pengguna.";
            usersBody.appendChild(empty);
            return;
        }

        filteredUsers.forEach(user => {
            const level = Number(user.accessLevel);
            const isPending = Number(user.approvalStatus) === 0;
            const accessDetails = {
                0: { label: "Dev", icon: "bi-code-slash" },
                1: { label: "Admin", icon: "bi-shield-lock" },
                2: { label: "Editor", icon: "bi-pencil-square" },
                3: { label: "Viewer", icon: "bi-eye" }
            }[level] || { label: "Tahap akses " + level, icon: "bi-person" };
            const row = document.createElement("div");
            row.className = "managed-user-list-row";
            row.setAttribute("role", "listitem");
            const item = document.createElement("button");
            item.type = "button";
            item.className = "managed-user-list-item";
            item.disabled = !canManageTarget(user);
            const inactiveDescription = Number(user.approvalStatus) === 0
                ? "menunggu kelulusan admin"
                : "akaun dinyahaktifkan";
            item.setAttribute(
                "aria-label",
                `Kemaskini ${user.displayName}, ${user.username}, akses ${accessDetails.label}${Number(user.active) === 1 ? "" : `, ${inactiveDescription}`}`
            );

            const userDetails = document.createElement("span");
            userDetails.className = "managed-user-list-details";
            const displayName = document.createElement("span");
            displayName.className = `managed-user-list-name${Number(user.active) === 1 ? "" : " is-inactive"}`;
            displayName.textContent = user.displayName.toLocaleUpperCase();
            const username = document.createElement("span");
            username.className = "managed-user-list-username";
            username.textContent = user.username;
            userDetails.append(displayName, username);
            const accessIcon = document.createElement("i");
            accessIcon.className = `bi ${accessDetails.icon} managed-user-access-icon`;
            accessIcon.dataset.accessLevel = String(level);
            accessIcon.title = accessDetails.label;
            accessIcon.setAttribute("aria-hidden", "true");
            const statusIcons = document.createElement("span");
            statusIcons.className = "managed-user-list-status-icons";
            if (Number(user.active) === 1) {
                statusIcons.appendChild(accessIcon);
            } else if (!isPending) {
                const inactiveIcon = document.createElement("i");
                inactiveIcon.className = "bi bi-person-x-fill managed-user-inactive-icon";
                inactiveIcon.title = inactiveDescription.charAt(0).toUpperCase() + inactiveDescription.slice(1);
                inactiveIcon.setAttribute("aria-hidden", "true");
                statusIcons.appendChild(inactiveIcon);
            }
            const profileIcon = document.createElement("i");
            profileIcon.className = "bi bi-person-fill managed-user-profile-icon";
            const usernameColor = window.getInverseTextAverageColor(user.username);
            profileIcon.style.backgroundColor = window.getUserColorBackground(usernameColor);
            profileIcon.style.color = window.getUserColorText(usernameColor);
            profileIcon.setAttribute("aria-hidden", "true");
            const profileAvatar = document.createElement("span");
            profileAvatar.className = "managed-user-list-avatar";
            profileAvatar.appendChild(profileIcon);
            if (isPending) {
                const approvalDot = document.createElement("span");
                approvalDot.className = "pending-approval-dot";
                approvalDot.setAttribute("role", "img");
                approvalDot.setAttribute("aria-label", "Akaun menunggu kelulusan");
                approvalDot.title = "Akaun menunggu kelulusan";
                profileAvatar.appendChild(approvalDot);
            }
            item.append(profileAvatar, userDetails);
            if (statusIcons.childElementCount) item.appendChild(statusIcons);
            item.addEventListener("click", () => beginEdit(user));
            row.appendChild(item);
            if (isPending) {
                row.classList.add("has-approval-actions");
                const approvalActions = document.createElement("div");
                approvalActions.className = "managed-user-approval-actions";
                [
                    { accept: true, icon: "bi-check-lg", label: "Luluskan" },
                    { accept: false, icon: "bi-x-lg", label: "Tolak" }
                ].forEach(action => {
                    const button = document.createElement("button");
                    button.type = "button";
                    button.className = `managed-user-approval-action ${action.accept ? "is-accept" : "is-reject"}`;
                    button.disabled = !canManageTarget(user);
                    button.title = `${action.label} akaun ${user.username}`;
                    button.setAttribute("aria-label", `${action.label} akaun ${user.username}`);
                    button.innerHTML = `<i class="bi ${action.icon}" aria-hidden="true"></i>`;
                    button.addEventListener("click", () => reviewPendingUser(user, action.accept));
                    approvalActions.appendChild(button);
                });
                row.appendChild(approvalActions);
            }
            usersBody.appendChild(row);
        });
    }

    function beginEdit(user) {
        editingUser = user;
        generatedPassword = null;
        usernameInput.value = user.username;
        updateFormAvatar(user.username);
        usernameInput.readOnly = currentManagerLevel() !== 0;
        displayNameInput.value = user.displayName.toLocaleUpperCase();
        emailInput.value = user.email || "";
        setUnit(user.unit);
        accessLevelInput.value = String(user.accessLevel);
        accessLevelInput.disabled = currentManagerLevel() !== 0 && Number(user.accessLevel) <= 1;
        accessLevelInput.querySelector('option[value="0"]').disabled = currentManagerLevel() !== 0;
        accessLevelInput.dispatchEvent(new Event("change", { bubbles: true }));
        passwordInput.value = "";
        passwordInput.required = false;
        passwordHint.textContent = "(kosongkan atau jana kata laluan baharu)";
        setSaveButtonLabel("Simpan Perubahan");
        accessButton.disabled = !canManageTarget(user);
        updateUserActionButtons(user);
        draftPermissions = safePermissions(user.permissions, Number(user.accessLevel));
        clearMessage();
        (usernameInput.readOnly ? displayNameInput : usernameInput).focus({ preventScroll: true });
    }

    async function request(url, options = {}) {
        const response = await fetch(url, {
            ...options,
            headers: {
                "Content-Type": "application/json",
                ...(options.headers || {})
            }
        });
        const data = await response.json();
        if (!response.ok || !data.success) {
            throw new Error(data.error || "Permintaan tidak dapat diselesaikan.");
        }
        return data;
    }

    function escapeActivityHtml(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function getManagedActivityAction(action) {
        return ({
            user_add: { label: "Pengguna ditambah", className: "add" },
            user_update: { label: "Pengguna dikemas kini", className: "update" },
            user_delete: { label: "Akaun dinyahaktifkan atau dipadam", className: "delete" },
            user_approve: { label: "Permohonan diluluskan", className: "add" },
            user_reject: { label: "Permohonan ditolak", className: "delete" }
        })[String(action ?? "").trim().toLowerCase()] || {
            label: String(action ?? ""),
            className: ""
        };
    }

    function getManagedActivityUserBadgeStyle(username) {
        if (typeof window.getInverseTextAverageColor !== "function") return "";
        const color = window.getInverseTextAverageColor(username);
        const background = `#${[1, 3, 5].map(offset => {
            const channel = parseInt(color.slice(offset, offset + 2), 16);
            return Math.round(channel + (255 - channel) * 0.85)
                .toString(16)
                .padStart(2, "0");
        }).join("").toUpperCase()}`;
        const textColor = `#${[1, 3, 5].map(offset =>
            Math.round(parseInt(color.slice(offset, offset + 2), 16) * 0.72)
                .toString(16)
                .padStart(2, "0")
        ).join("").toUpperCase()}`;
        return `background:${background};color:${textColor}`;
    }

    function renderManagedUserActivity() {
        if (!userActivityBody || !userActivityPaginationInfo) return;

        const query = userActivitySearch?.value.trim().toLocaleLowerCase() || "";
        const filteredActivities = userActivities.filter(activity => [
            activity.username,
            getManagedActivityAction(activity.action).label,
            activity.column_name,
            activity.dataset_name,
            activity.new_value,
            activity.created_at
        ].some(value => String(value ?? "").toLocaleLowerCase().includes(query)));
        const total = filteredActivities.length;
        const totalPages = Math.max(Math.ceil(total / userActivityRowsPerPage), 1);
        userActivityPage = Math.min(userActivityPage, totalPages);
        const start = (userActivityPage - 1) * userActivityRowsPerPage;
        const pageRows = filteredActivities.slice(start, start + userActivityRowsPerPage);

        userActivityBody.replaceChildren();
        if (!pageRows.length) {
            const emptyMessage = document.createElement("div");
            emptyMessage.className = "audit-activity-empty";
            emptyMessage.textContent = query
                ? "Tiada tindakan sepadan"
                : "Tiada tindakan pengurusan pengguna";
            userActivityBody.appendChild(emptyMessage);
        } else {
            pageRows.forEach(activity => {
                const item = document.createElement("article");
                item.className = "audit-activity-item";
                item.setAttribute("role", "listitem");
                const username = String(activity.username ?? "");
                const action = getManagedActivityAction(activity.action);
                const oldValue = String(activity.old_value || "—");
                const newValue = String(activity.new_value || activity.dataset_name || "—");
                const createdAt = String(activity.created_at ?? "").trim();
                const dateTime = createdAt.match(/^(\d{4}-\d{2}-\d{2})\s+(.+)$/);
                const badgeStyle = getManagedActivityUserBadgeStyle(username);
                const columnName = String(activity.column_name ?? "").trim();
                const datasetText = columnName && columnName.toLocaleLowerCase() !== "pengurusan pengguna"
                    ? columnName
                    : ({
                        user_add: "Akaun Pengguna",
                        user_update: "Maklumat Akaun",
                        user_delete: "Status Akaun",
                        user_approve: "Status Kelulusan",
                        user_reject: "Status Kelulusan"
                    })[String(activity.action ?? "").trim().toLowerCase()] || "—";
                const dateLabel = dateTime
                    ? new Date(`${dateTime[1]}T00:00:00`).toLocaleDateString("ms-MY", {
                        day: "numeric",
                        month: "short",
                        year: "numeric"
                    })
                    : createdAt || "—";
                const timeLabel = dateTime ? dateTime[2] : "";
                const oldValueText = escapeActivityHtml(oldValue);
                const newValueText = escapeActivityHtml(newValue);
                const changeSummary = `Sebelum: ${oldValue} → Selepas: ${newValue}`;
                const datetimeValue = dateTime
                    ? `${dateTime[1]}T${dateTime[2]}`
                    : createdAt;

                item.innerHTML = `
                    <div class="audit-activity-cell audit-activity-who">
                        <span class="audit-activity-cell-label">Pengguna</span>
                        <span class="audit-user-badge" style="${badgeStyle}">${escapeActivityHtml(username)}</span>
                    </div>
                    <div class="audit-activity-cell audit-activity-what">
                        <span class="audit-activity-cell-label">Tindakan</span>
                        <span class="audit-action ${action.className}">${escapeActivityHtml(action.label) || "—"}</span>
                    </div>
                    <div class="audit-activity-cell audit-activity-where">
                        <span class="audit-activity-cell-label">Pada</span>
                        <span class="audit-activity-dataset" title="${escapeActivityHtml(datasetText)}">${escapeActivityHtml(datasetText)}</span>
                    </div>
                    <div class="audit-activity-cell audit-activity-change-cell">
                        <span class="audit-activity-cell-label">Perubahan</span>
                        <div class="audit-activity-change-list" title="${escapeActivityHtml(changeSummary)}">
                            <div class="audit-activity-change-row">
                                <span class="audit-activity-value audit-activity-value--old" title="Sebelum: ${oldValueText}">${oldValueText}</span>
                                <span class="audit-activity-change-arrow" aria-hidden="true">→</span>
                                <span class="audit-activity-value audit-activity-value--new" title="Selepas: ${newValueText}">${newValueText}</span>
                            </div>
                        </div>
                    </div>
                    <div class="audit-activity-cell audit-activity-when">
                        <span class="audit-activity-cell-label">Tarikh &amp; Masa</span>
                        <time datetime="${escapeActivityHtml(datetimeValue)}">
                            <span class="audit-activity-date">${escapeActivityHtml(dateLabel)}</span>
                            <span class="audit-activity-clock">${escapeActivityHtml(timeLabel || "—")}</span>
                        </time>
                    </div>`;
                userActivityBody.appendChild(item);
            });
        }

        const firstItem = total ? start + 1 : 0;
        const lastItem = Math.min(start + userActivityRowsPerPage, total);
        userActivityPaginationInfo.textContent = total
            ? `${firstItem}–${lastItem} daripada ${total} tindakan`
            : "0 tindakan";

        [
            ["managedUserActivityFirstPage", userActivityPage === 1],
            ["managedUserActivityPreviousPage", userActivityPage === 1],
            ["managedUserActivityNextPage", userActivityPage === totalPages],
            ["managedUserActivityLastPage", userActivityPage === totalPages]
        ].forEach(([id, disabled]) => {
            const button = document.getElementById(id);
            if (button) button.disabled = disabled;
        });
    }

    async function loadManagedUserActivity() {
        if (!userActivityBody) return;
        userActivityBody.innerHTML = '<div class="audit-activity-empty">Memuatkan tindakan pengguna...</div>';
        try {
            const data = await request("/api/admin/user-activity?limit=1000");
            userActivities = Array.isArray(data.activities) ? data.activities : [];
            userActivityPage = 1;
            renderManagedUserActivity();
        } catch (error) {
            console.error("User management activity loading error:", error);
            userActivities = [];
            userActivityBody.innerHTML = `<div class="audit-activity-empty">${escapeActivityHtml(error.message)}</div>`;
            if (userActivityPaginationInfo) userActivityPaginationInfo.textContent = "Gagal memuatkan tindakan";
        }
    }

    function initializeManagedUserActivityControls() {
        if (!userActivityBody) return;
        if (userActivitySearch && userActivitySearch.dataset.bound !== "true") {
            userActivitySearch.dataset.bound = "true";
            userActivitySearch.addEventListener("input", () => {
                userActivityPage = 1;
                renderManagedUserActivity();
            });
        }
        [
            ["managedUserActivityFirstPage", () => { userActivityPage = 1; }],
            ["managedUserActivityPreviousPage", () => { userActivityPage = Math.max(1, userActivityPage - 1); }],
            ["managedUserActivityNextPage", () => {
                userActivityPage = Math.min(
                    Math.max(1, Math.ceil(userActivities.length / userActivityRowsPerPage)),
                    userActivityPage + 1
                );
            }],
            ["managedUserActivityLastPage", () => {
                userActivityPage = Math.max(1, Math.ceil(userActivities.length / userActivityRowsPerPage));
            }]
        ].forEach(([id, updatePage]) => {
            const button = document.getElementById(id);
            if (!button || button.dataset.bound === "true") return;
            button.dataset.bound = "true";
            button.addEventListener("click", () => {
                updatePage();
                renderManagedUserActivity();
            });
        });
    }

    async function loadUsers() {
        usersBody.innerHTML = '<div class="managed-user-list-empty">Memuatkan pengguna...</div>';
        try {
            const data = await request("/api/admin/users");
            users = data.users;
            window.dispatchEvent(new Event("app:users-updated"));
            renderUsers();
        } catch (error) {
            console.error("User list loading error:", error);
            usersBody.replaceChildren();
            const empty = document.createElement("div");
            empty.className = "managed-user-list-empty is-error";
            empty.textContent = error.message;
            usersBody.appendChild(empty);
        }
        await loadManagedUserActivity();
    }

    function syncBpaPermissionParents() {
        bpaAccessSections.forEach(section => {
            draftPermissions[section.key] = {
                access: section.children.some(child => draftPermissions[child.key].access),
                edit: false
            };
        });
        draftPermissions.bpa = {
            access: bpaPageDefinitions.some(page => draftPermissions[page.key]?.access),
            edit: false
        };
    }

    function createAccessRow(page, level) {
        const permission = draftPermissions[page.key];
        const canConfigureEdits = level > 0;
        const row = document.createElement("div");
        row.className = "managed-user-access-row";

        const pageLabel = document.createElement("label");
        pageLabel.className = "managed-user-page-access";
        const checkbox = document.createElement("input");
        checkbox.type = "checkbox";
        checkbox.checked = permission.access;
        checkbox.disabled = level === 0 || page.key === "account";
        checkbox.addEventListener("change", () => {
            permission.access = checkbox.checked;
            row.classList.toggle("is-disabled", !permission.access);
            if (actionSwitch) actionSwitch.disabled = !page.editable || !permission.access || !canConfigureEdits;
            syncBpaPermissionParents();
        });
        const checkboxText = document.createElement("span");
        checkboxText.textContent = page.label;
        pageLabel.append(checkbox, checkboxText);
        row.appendChild(pageLabel);

        let actionSwitch;
        if (page.editable && page.key !== "account") {
            const actionLabel = document.createElement("label");
            actionLabel.className = "managed-user-page-action";
            const switchInput = document.createElement("input");
            switchInput.type = "checkbox";
            switchInput.setAttribute("role", "switch");
            switchInput.checked = permission.edit;
            switchInput.disabled = page.key === "account" || !permission.access || !canConfigureEdits;
            switchInput.setAttribute("aria-label", page.action);
            switchInput.addEventListener("change", () => {
                permission.edit = switchInput.checked;
            });
            const actionText = document.createElement("span");
            actionText.textContent = page.action;
            actionLabel.append(switchInput, actionText);
            row.appendChild(actionLabel);
            actionSwitch = switchInput;
            checkbox.addEventListener("change", () => {
                actionSwitch.disabled = page.key === "account" || !page.editable || !permission.access || !canConfigureEdits;
            });
        } else {
            const readOnly = document.createElement("span");
            readOnly.className = "managed-user-view-label";
            readOnly.textContent = page.key === "account" ? page.action : "Paparan";
            row.appendChild(readOnly);
        }
        row.classList.toggle("is-disabled", !permission.access);
        return { row, checkbox, actionSwitch };
    }

    function createCollapsibleAccessSection(title, id, expanded) {
        const section = document.createElement("section");
        section.className = "managed-user-access-group";
        const heading = document.createElement("h3");
        heading.className = "managed-user-access-group-heading";
        const button = document.createElement("button");
        button.type = "button";
        button.className = "managed-user-access-group-toggle";
        button.setAttribute("aria-expanded", String(expanded));
        button.setAttribute("aria-controls", id);
        const label = document.createElement("span");
        label.textContent = title;
        const icon = document.createElement("i");
        icon.className = `bi ${expanded ? "bi-chevron-down" : "bi-chevron-right"}`;
        icon.setAttribute("aria-hidden", "true");
        button.append(label, icon);
        heading.appendChild(button);

        const content = document.createElement("div");
        content.className = "managed-user-access-group-content";
        content.id = id;
        content.hidden = !expanded;
        button.addEventListener("click", () => {
            const isExpanded = button.getAttribute("aria-expanded") !== "true";
            button.setAttribute("aria-expanded", String(isExpanded));
            content.hidden = !isExpanded;
            icon.className = `bi ${isExpanded ? "bi-chevron-down" : "bi-chevron-right"}`;
        });
        section.append(heading, content);
        return { section, content };
    }

    function renderNavigationPageGroup(container, group, level) {
        if (group.children.length === 1 && group.children[0].label === group.label) {
            container.appendChild(createAccessRow(group.children[0], level).row);
            return;
        }

        const section = document.createElement("section");
        section.className = "managed-user-access-section";

        const heading = document.createElement(group.children.length > 1 ? "label" : "div");
        heading.className = "managed-user-access-section-heading";
        const headingText = document.createElement("span");
        headingText.textContent = group.label;
        heading.appendChild(headingText);

        const children = document.createElement("div");
        children.className = "managed-user-access-section-children";
        const childRows = group.children.map(page => createAccessRow(page, level));
        childRows.forEach(({ row }) => children.appendChild(row));

        if (group.children.length > 1) {
            const sectionCheckbox = document.createElement("input");
            sectionCheckbox.type = "checkbox";
            sectionCheckbox.checked = group.children.every(child => draftPermissions[child.key].access);
            sectionCheckbox.indeterminate = group.children.some(child => draftPermissions[child.key].access)
                && !sectionCheckbox.checked;
            sectionCheckbox.disabled = level === 0;
            heading.prepend(sectionCheckbox);

            sectionCheckbox.addEventListener("change", () => {
                childRows.forEach(({ row, checkbox, actionSwitch }, index) => {
                    checkbox.checked = sectionCheckbox.checked;
                    draftPermissions[group.children[index].key].access = checkbox.checked;
                    row.classList.toggle("is-disabled", !checkbox.checked);
                    if (actionSwitch) {
                        const child = group.children[index];
                        const assignedUnitCode = String(accessTarget?.unit || unitInput.value || "").toUpperCase();
                        const canConfigureEdit =
                            level > 0 && level <= 2
                            || (level === 3 && ["bpaPrograms", "bpaParticipants"].some(section =>
                                child.key === `${section}${assignedUnitCode}`
                            ));
                        actionSwitch.disabled = !checkbox.checked || !canConfigureEdit;
                    }
                });
                sectionCheckbox.indeterminate = false;
                syncBpaPermissionParents();
            });
            childRows.forEach(({ checkbox }) => checkbox.addEventListener("change", () => {
                const allowed = group.children.map(child => draftPermissions[child.key].access);
                sectionCheckbox.checked = allowed.every(Boolean);
                sectionCheckbox.indeterminate = allowed.some(Boolean) && !sectionCheckbox.checked;
            }));
        }

        section.append(heading, children);
        container.appendChild(section);
    }

    function renderAccessOptions() {
        const level = modalAccessLevel;
        accessList.replaceChildren();

        navigationGroups.forEach((group, index) => {
            const navigation = createCollapsibleAccessSection(
                group.label,
                `managedUserNavigationGroup${index}`,
                true
            );
            group.pages.forEach(page => renderNavigationPageGroup(navigation.content, page, level));
            accessList.appendChild(navigation.section);
        });
    }

    function openAccessModal(user = null) {
        accessTarget = user;
        modalAccessLevel = user ? Number(user.accessLevel) : Number(accessLevelInput.value);
        if (user) {
            draftPermissions = safePermissions(user.permissions, modalAccessLevel);
        }
        originalModalPermissions = safePermissions(draftPermissions, modalAccessLevel);
        document.getElementById("managedUserAccessError").hidden = true;
        document.getElementById("managedUserAccessError").textContent = "";
        renderAccessOptions();
        if (!accessModal.open) accessModal.showModal();
        document.getElementById("closeManagedUserAccess").focus();
    }

    function closeAccessModal() {
        accessModal.style.removeProperty("height");
        if (!accessModal.open) {
            accessTarget = null;
            originalModalPermissions = null;
            accessButton.focus();
            return Promise.resolve();
        }

        accessModal.classList.add("is-closing");
        return new Promise(resolve => {
            let finished = false;
            const complete = () => {
                if (finished) return;
                finished = true;
                clearTimeout(timeout);
                accessModal.removeEventListener("animationend", onAnimationEnd);
                accessModal.close();
                accessModal.classList.remove("is-closing");
                accessTarget = null;
                originalModalPermissions = null;
                accessButton.focus();
                resolve();
            };
            const onAnimationEnd = event => {
                if (event.target === accessModal && event.animationName === "bpa-create-dialog-exit") {
                    complete();
                }
            };
            const timeout = setTimeout(complete, 250);
            accessModal.addEventListener("animationend", onAnimationEnd);
        });
    }

    function cancelAccessModal() {
        if (originalModalPermissions) {
            draftPermissions = originalModalPermissions;
        }
        closeAccessModal();
    }

    async function saveAccessModal() {
        const permissions = safePermissions(draftPermissions, modalAccessLevel);
        const accessLevel = deriveAccessLevel(permissions, modalAccessLevel, accessTarget?.unit || unitInput.value);
        if (!accessTarget) {
            draftPermissions = permissions;
            setDerivedAccessLevel(accessLevel);
            modalAccessLevel = accessLevel;
            closeAccessModal();
            showMessage("Kebenaran akan disimpan bersama akaun.", "success");
            return;
        }

        const saveButton = document.getElementById("saveManagedUserAccess");
        saveButton.disabled = true;
        try {
            const target = accessTarget;
            const targetUsername = target.username;
            await request(`/api/admin/users/${encodeURIComponent(target.id)}`, {
                method: "PUT",
                body: JSON.stringify({
                    csrfToken: form.dataset.csrfToken,
                    displayName: target.displayName,
                    accessLevel,
                    permissions,
                    active: Boolean(Number(target.active))
                })
            });
            if (editingUser?.id === target.id) {
                editingUser = { ...editingUser, accessLevel, permissions };
                setDerivedAccessLevel(accessLevel);
                accessLevelInput.disabled = currentManagerLevel() !== 0 && accessLevel <= 1;
                accessButton.disabled = !canManageTarget(editingUser);
                draftPermissions = permissions;
                modalAccessLevel = accessLevel;
                updateUserActionButtons(editingUser);
            }
            closeAccessModal();
            showMessage(`Kebenaran ${targetUsername} berjaya disimpan.`, "success");
            await loadUsers();
        } catch (error) {
            console.error("User access update error:", error);
            document.getElementById("managedUserAccessError").textContent = error.message;
            document.getElementById("managedUserAccessError").hidden = false;
        } finally {
            saveButton.disabled = false;
        }
    }

    async function toggleUserStatus(user) {
        const isActive = Number(user.active) === 1;
        if (isActive && !await window.confirmBpaAction({
            titleText: "Nyahaktifkan akaun?",
            messageText: `Akaun ${user.username} akan dinyahaktifkan. Rekod aktiviti akan dikekalkan.`,
            confirmText: "Nyahaktifkan"
        })) return;
        clearMessage();
        try {
            await request(`/api/admin/users/${encodeURIComponent(user.id)}`, {
                method: "PUT",
                body: JSON.stringify({
                    csrfToken: form.dataset.csrfToken,
                    displayName: user.displayName,
                    accessLevel: user.accessLevel,
                    permissions: user.permissions,
                    active: !isActive
                })
            });
            user.active = isActive ? 0 : 1;
            if (editingUser?.id === user.id) {
                editingUser = { ...editingUser, active: user.active };
                updateUserActionButtons(editingUser);
            }
            showMessage(`Akaun ${user.username} berjaya ${isActive ? "dinyahaktifkan" : "diaktifkan"}.`, "success");
            await loadUsers();
        } catch (error) {
            console.error("User status update error:", error);
            showMessage(error.message);
        }
    }

    document.getElementById("newManagedUserButton").addEventListener("click", () => {
        resetForm();
        usernameInput.focus();
        form.scrollIntoView({ behavior: "smooth", block: "start" });
    });
    searchInput.addEventListener("input", renderUsers);
    filterButton.addEventListener("click", () => {
        setFilterMenuOpen(!filterMenu.classList.contains("show"));
    });
    accessFilterOptions.forEach(option => {
        option.addEventListener("change", () => {
            renderUsers();
            setFilterMenuOpen(false);
        });
    });
    manageUsersPage.addEventListener("click", event => {
        if (filterMenu.contains(event.target) || filterButton.contains(event.target)) return;
        setFilterMenuOpen(false);
    });
    manageUsersPage.addEventListener("keydown", event => {
        if (event.key !== "Escape" || !filterMenu.classList.contains("show")) return;
        setFilterMenuOpen(false);
        filterButton.focus();
    });
    statusButton.addEventListener("click", () => {
        if (editingUser) toggleUserStatus(editingUser);
    });
    deleteButton.addEventListener("click", () => {
        if (editingUser) openDeleteConfirmation(editingUser);
    });
    deleteConfirmationInput.addEventListener("input", () => {
        deleteError.hidden = true;
        deleteError.textContent = "";
        updateDeleteConfirmationButton();
    });
    document.getElementById("closeManagedUserDelete").addEventListener("click", closeDeleteConfirmation);
    confirmDeleteButton.addEventListener("click", confirmManagedUserDelete);
    deleteModal.addEventListener("click", event => {
        if (event.target === deleteModal) closeDeleteConfirmation();
    });
    deleteModal.addEventListener("close", () => {
        deleteTarget = null;
        deleteConfirmationInput.value = "";
        deleteConfirmationMessage.textContent = "Akaun ini akan dipadam secara kekal. Tindakan ini tidak boleh dibatalkan.";
        deleteError.hidden = true;
        deleteError.textContent = "";
        updateDeleteConfirmationButton();
    });
    generatePasswordButton.addEventListener("click", generatePassword);
    passwordInput.addEventListener("click", copyGeneratedPassword);
    accessLevelInput.addEventListener("change", () => {
        if (isSyncingDerivedAccessLevel) return;
        const nextLevel = Number(accessLevelInput.value);
        if (nextLevel === 0 && currentManagerLevel() !== 0) {
            accessLevelInput.value = "2";
            showMessage("Hanya dev boleh memberikan tahap akses 0.");
            return;
        }
        draftPermissions = editingUser && nextLevel !== 2
            ? defaultPermissions(nextLevel, unitInput.value)
            : defaultNewUserPermissions(nextLevel, unitInput.value);
        modalAccessLevel = nextLevel;
        clearMessage();
    });
    unitInput.addEventListener("change", () => {
        const level = Number(accessLevelInput.value);
        const unitCode = String(unitInput.value || "").toUpperCase();
        if (lastSelectedUnitCode && lastSelectedUnitCode !== unitCode) {
            const dashboardAccessUnits = bpaUnits.filter(unit =>
                draftPermissions[`bpaDashboard${unit.code}`].access
            );
            if (dashboardAccessUnits.length === 1 && dashboardAccessUnits[0].code === lastSelectedUnitCode) {
                draftPermissions[`bpaDashboard${lastSelectedUnitCode}`].access = false;
            }

            const programAccessUnits = bpaUnits.filter(unit =>
                draftPermissions[`bpaPrograms${unit.code}`].access
            );
            if (programAccessUnits.length === 1 && programAccessUnits[0].code === lastSelectedUnitCode) {
                draftPermissions[`bpaPrograms${lastSelectedUnitCode}`].access = false;
                draftPermissions[`bpaPrograms${lastSelectedUnitCode}`].edit = false;
            }
            const participantAccessUnits = bpaUnits.filter(unit =>
                draftPermissions[`bpaParticipants${unit.code}`].access
            );
            if (participantAccessUnits.length === 1 && participantAccessUnits[0].code === lastSelectedUnitCode) {
                draftPermissions[`bpaParticipants${lastSelectedUnitCode}`].access = false;
                draftPermissions[`bpaParticipants${lastSelectedUnitCode}`].edit = false;
            }
        }
        if (bpaUnits.some(unit => unit.code === unitCode)) {
            if (level !== 2) draftPermissions[`bpaDashboard${unitCode}`].access = true;
            draftPermissions[`bpaPrograms${unitCode}`].access = true;
            if (editingUser) draftPermissions[`bpaPrograms${unitCode}`].edit = true;
            draftPermissions[`bpaParticipants${unitCode}`].access = true;
            if (level <= 2) draftPermissions[`bpaParticipants${unitCode}`].edit = true;
        }
        syncBpaPermissionParents();
        lastSelectedUnitCode = unitCode;
        modalAccessLevel = level;
    });
    accessButton.addEventListener("click", () => openAccessModal());
    document.getElementById("closeManagedUserAccess").addEventListener("click", cancelAccessModal);
    document.getElementById("saveManagedUserAccess").addEventListener("click", saveAccessModal);
    accessModal.addEventListener("click", event => {
        if (event.target === accessModal) cancelAccessModal();
    });
    accessModal.addEventListener("cancel", event => {
        event.preventDefault();
        cancelAccessModal();
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();
        clearMessage();
        saveButton.disabled = true;
        const selectedAccessLevel = Number(accessLevelInput.value);
        const permissions = safePermissions(draftPermissions, selectedAccessLevel);
        const accessLevel = deriveAccessLevel(permissions, selectedAccessLevel, unitInput.value);
        setDerivedAccessLevel(accessLevel);
        modalAccessLevel = accessLevel;
        draftPermissions = permissions;
        const payload = {
            csrfToken: form.dataset.csrfToken,
            username: usernameInput.value,
            displayName: displayNameInput.value.trim().toLocaleUpperCase(),
            email: emailInput.value.trim(),
            unit: unitInput.value,
            accessLevel,
            permissions,
            password: generatedPassword || ""
        };
        if (!editingUser && payload.password === "") {
            showMessage("Jana kata laluan sebelum menambah pengguna.");
            saveButton.disabled = false;
            return;
        }
        if (!editingUser || payload.username !== editingUser.username) {
            if (!/^[a-z0-9._]{1,100}$/.test(payload.username)) {
                showMessage("Nama pengguna hanya boleh mengandungi huruf kecil, nombor, titik (.) dan garis bawah (_).");
                saveButton.disabled = false;
                return;
            }
        }
        try {
            let successMessage;
            if (editingUser) {
                const editedUser = editingUser;
                const isCurrentUser = editedUser.username === window.appCurrentUser?.username;
                const result = await request(`/api/admin/users/${encodeURIComponent(editedUser.id)}`, {
                    method: "PUT",
                    body: JSON.stringify({
                        csrfToken: payload.csrfToken,
                        username: payload.username,
                        displayName: payload.displayName,
                        email: payload.email,
                        unit: payload.unit,
                        accessLevel: payload.accessLevel,
                        permissions: payload.permissions,
                        password: payload.password,
                        active: Boolean(Number(editedUser.active))
                    })
                });
                successMessage = `Akaun ${payload.username} berjaya dikemaskini.`;
                editingUser = {
                    ...editedUser,
                    username: result.username || payload.username,
                    displayName: payload.displayName,
                    email: payload.email,
                    unit: payload.unit,
                    accessLevel: payload.accessLevel,
                    permissions: payload.permissions
                };
                if (isCurrentUser) updateCurrentUserHeader(editingUser);
                generatedPassword = null;
                passwordInput.value = "";
                passwordInput.required = false;
                passwordHint.textContent = "(kosongkan atau jana kata laluan baharu)";
                usernameInput.value = editingUser.username;
                usernameInput.readOnly = currentManagerLevel() !== 0;
                updateFormAvatar(editingUser.username);
                displayNameInput.value = editingUser.displayName;
                emailInput.value = editingUser.email;
                setUnit(editingUser.unit);
                accessLevelInput.value = String(editingUser.accessLevel);
                accessLevelInput.disabled = currentManagerLevel() !== 0 && Number(editingUser.accessLevel) <= 1;
                accessLevelInput.dispatchEvent(new Event("change", { bubbles: true }));
                accessButton.disabled = !canManageTarget(editingUser);
                updateUserActionButtons(editingUser);
                draftPermissions = safePermissions(editingUser.permissions, Number(editingUser.accessLevel));
            } else {
                await request("/api/admin/users", {
                    method: "POST",
                    body: JSON.stringify(payload)
                });
                successMessage = `Akaun ${payload.username} berjaya ditambah.`;
                resetForm();
            }
            await loadUsers();
            showMessage(successMessage, "success");
        } catch (error) {
            console.error("User save error:", error);
            showMessage(error.message);
        } finally {
            saveButton.disabled = false;
        }
    });

    initializeManagedUserActivityControls();
    document.getElementById("managedUserAccessError").hidden = true;
    const pageLoadTask = request("/api/auth/me").then(data => {
        window.appCurrentUser = {
            username: data.username,
            displayName: data.displayName,
            accessLevel: Number(data.accessLevel),
            permissions: data.permissions || {}
        };
        accessLevelInput.querySelector('option[value="0"]').disabled = currentManagerLevel() !== 0;
        if (typeof window.applyAppPermissions === "function") window.applyAppPermissions();
        return loadUsers();
    }).catch(error => {
        console.error("Current user permission loading error:", error);
        showMessage(error.message);
    });
    window.registerAppPageLoadTask(pageLoadTask);
}

document.addEventListener("app:page-loaded", initializeUserManagement);
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeUserManagement, { once: true });
} else {
    initializeUserManagement();
}

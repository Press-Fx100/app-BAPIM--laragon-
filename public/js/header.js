async function initHeader() {
    updatePageInfo();
    setupSidebarToggle();
    setupUserDropdown();
    setupTableTooltips();
    await loadCurrentUser();
}

window.appCurrentUser = window.appCurrentUser || null;
document.addEventListener("app:page-loaded", updatePageInfo);
window.addEventListener("app:users-updated", updatePendingApprovalIndicators);

function canAccessAppPage(page) {
    const user = window.appCurrentUser;
    if (!user) return false;
    if (page === "account") return true;
    if (Number(user.accessLevel) === 0) return true;
    if (page === "recipientParticipants") {
        return canAccessAppPage("recipients")
            || canAccessAppPage("usahawan10k");
    }
    if (page === "participants" && user.permissions?.bpaParticipants) {
        return user.permissions.bpaParticipants.access === true;
    }
    return user.permissions?.[page]?.access === true;
}

function canEditAppPage(page) {
    const user = window.appCurrentUser;
    if (!user) return false;
    if (page === "account") return true;
    if (page === "recipientParticipants") {
        const activeView = document.querySelector(
            ".recipient-participant-shell [data-recipient-participant-view][aria-pressed='true']"
        )?.dataset.recipientParticipantView;
        if (activeView) return canEditAppPage(activeView);
        return ["recipients", "usahawan10k"].some(canEditAppPage);
    }
    if (page === "participants" && user.permissions?.bpaParticipants) {
        const unitPermissions = ["BPA", "UPP", "UAK", "UPU", "UPA", "ULK"]
            .map(unit => user.permissions[`bpaParticipants${unit}`])
            .filter(permission => permission?.access === true);
        const selectedUnit = document.querySelector(
            "#participantUnitSelector [data-participant-unit][aria-pressed='true']"
        )?.dataset.participantUnit;
        if (selectedUnit && selectedUnit !== "BPA") {
            const permission = user.permissions[`bpaParticipants${selectedUnit}`];
            return permission?.access === true && permission.edit === true;
        }
        return unitPermissions.length > 0
            && unitPermissions.every(permission => permission.edit === true);
    }
    return canAccessAppPage(page) && user.permissions?.[page]?.edit === true;
}

function pagePermissionForPath(path) {
    if (path === "/") return "dashboard";
    if (path === "/upp-dashboard") return "bpaDashboardUPP";
    if (path === "/penerima-peserta" || path === "/penerima-bantuan") {
        return "recipientParticipants";
    }
    if (path === "/peserta-program") return "participants";
    if (path === "/muat-naik") return "upload";
    if (path === "/set-data" || path.startsWith("/set-data/")) return "dataset";
    if (path === "/aktiviti-pengguna") return "activity";
    if (path === "/akaun-pengguna") return "account";
    if (path === "/pengurusan-pengguna") return "manageUsers";
    return null;
}

function getPermissionTableCell(target) {
    if (!(target instanceof Element)) return null;
    return target.closest(
        ".dataset-table .excel-cell, .recipient-table td[data-row][data-col]"
    );
}

function applyAppPermissions() {
    if (!window.appCurrentUser) return;
    document.querySelectorAll("[data-access-page]").forEach(element => {
        element.hidden = !canAccessAppPage(element.dataset.accessPage);
    });
    document.querySelectorAll("[data-permission-edit]").forEach(element => {
        element.hidden = !canEditAppPage(element.dataset.permissionEdit);
    });
    document.querySelectorAll("[data-permission-upload]").forEach(element => {
        element.hidden = !canEditAppPage(element.dataset.permissionUpload);
    });
    const updateButton = document.querySelector("#sidebar .update-check-button");
    if (updateButton) {
        updateButton.hidden = Number(window.appCurrentUser.accessLevel) !== 0;
    }
    const path = typeof window.appPathname === "function"
        ? window.appPathname(window.location.pathname)
        : window.location.pathname;
    const page = pagePermissionForPath(path);
    const readOnly = page !== null && !canEditAppPage(page);
    document.body.classList.toggle("permission-read-only", readOnly);
    if (readOnly) {
        document.querySelectorAll(
            ".dataset-table td.selected-cell, .dataset-table td.active-cell"
        ).forEach(cell => cell.classList.remove("selected-cell", "active-cell"));
    }
    document.dispatchEvent(new Event("app:permissions-updated"));
}

window.canAccessAppPage = canAccessAppPage;
window.canEditAppPage = canEditAppPage;
window.applyAppPermissions = applyAppPermissions;
document.addEventListener("app:page-loaded", applyAppPermissions);
document.addEventListener("dblclick", event => {
    const cell = getPermissionTableCell(event.target);
    const path = typeof window.appPathname === "function"
        ? window.appPathname(window.location.pathname)
        : window.location.pathname;
    const page = pagePermissionForPath(path);
    if (!cell || !page || canEditAppPage(page)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
}, true);
document.addEventListener("mousedown", event => {
    const cell = getPermissionTableCell(event.target);
    const path = typeof window.appPathname === "function"
        ? window.appPathname(window.location.pathname)
        : window.location.pathname;
    const page = pagePermissionForPath(path);
    if (
        !cell ||
        !page ||
        canEditAppPage(page) ||
        event.target.closest("button, a, input, select, textarea")
    ) return;
    event.stopImmediatePropagation();
}, true);
document.addEventListener("keydown", event => {
    const cell = getPermissionTableCell(event.target);
    const path = typeof window.appPathname === "function"
        ? window.appPathname(window.location.pathname)
        : window.location.pathname;
    const page = pagePermissionForPath(path);
    if (!cell || !page || canEditAppPage(page)) return;
    event.stopImmediatePropagation();
}, true);
document.addEventListener("paste", event => {
    const cell = getPermissionTableCell(event.target);
    const path = typeof window.appPathname === "function"
        ? window.appPathname(window.location.pathname)
        : window.location.pathname;
    const page = pagePermissionForPath(path);
    if (!cell || !page || canEditAppPage(page)) return;
    event.preventDefault();
    event.stopImmediatePropagation();
}, true);

function setupSidebarToggle() {
    const button = document.getElementById("sidebarToggle");

    if (!button || button.dataset.initialized === "true") {
        return;
    }

    button.dataset.initialized = "true";
    let labelTimer;
    const collapsed = localStorage.getItem("sidebarCollapsed") === "true";

    document.body.classList.toggle("sidebar-collapsed", collapsed);
    document.body.classList.remove("sidebar-labels-hidden");
    button.setAttribute("aria-expanded", String(!collapsed));
    button.setAttribute("aria-label", collapsed ? "Buka menu" : "Tutup menu");

    button.addEventListener("click", () => {
        const isCollapsed =
            document.body.classList.contains("sidebar-collapsed");

        if (isCollapsed) {
            document.body.classList.add("sidebar-opening");
            document.body.classList.add("sidebar-labels-hidden");
            document.body.offsetWidth;
            document.body.classList.remove("sidebar-collapsed");
            localStorage.setItem("sidebarCollapsed", "false");
            button.setAttribute("aria-expanded", "true");
            button.setAttribute("aria-label", "Tutup menu");
            window.clearTimeout(labelTimer);
            labelTimer = window.setTimeout(() => {
                document.body.classList.remove("sidebar-opening");
                document.body.classList.remove("sidebar-labels-hidden");
            }, 180);
        } else {
            document.body.classList.add("sidebar-labels-hidden");
            document.body.classList.remove("sidebar-opening");
            document.body.classList.add("sidebar-collapsed");
            localStorage.setItem("sidebarCollapsed", "true");
            button.setAttribute("aria-expanded", "false");
            button.setAttribute("aria-label", "Buka menu");
            window.clearTimeout(labelTimer);
            labelTimer = window.setTimeout(() => {
                document.body.classList.remove("sidebar-labels-hidden");
            }, 180);
        }
    });
}

function setupTableTooltips() {
    document.addEventListener("mouseover", event => {
        const cell = event.target.closest(
            ".dataset-table td, .dashboard-table td, .analysis-table td"
        );

        if (!cell || cell.scrollWidth <= cell.clientWidth) {
            return;
        }

        cell.title = cell.textContent.trim();
    });
}

function updatePageInfo() {
    const path = typeof window.appPathname === "function"
        ? window.appPathname(window.location.pathname)
        : window.location.pathname;

    let title = "Papan Pemuka";
    let breadcrumb = "SISTEM PENGURUSAN DATA";

    if (path === "/") {
        title = "Dashboard";
    } else if (path === "/upp-dashboard") {
        title = "Dashboard UPP";
    } else if (path === "/muat-naik") {
        title = "Muat Naik";
    } else if (path === "/set-data") {
        title = "Set Data";
    } else if (path.startsWith("/set-data/")) {
        title = "Paparan Set Data";
    } else if (path === "/aktiviti-pengguna") {
        title = "Aktiviti Pengguna";
    } else if (path === "/akaun-pengguna") {
        title = "Profil Pengguna";
    } else if (path === "/pengurusan-pengguna") {
        title = "Pengurusan Pengguna";
    } else if (path === "/penerima-peserta" || path === "/penerima-bantuan") {
        title = "Penerima Bantuan & Usahawan 10K";
    } else if (path === "/peserta-program") {
        title = "Peserta Program";
    } else if (path === "/cipta-akaun") {
        title = "Cipta Akaun";
    } else if (path.startsWith("/bpa/")) {
        breadcrumb = "BAHAGIAN PEMBANGUNAN ASNAF";
        const bpaTitles = {
            "/bpa/dashboard": "Dashboard BPA",
            "/bpa/admin/dashboard_admin": "Dashboard Admin BPA",
            "/bpa/admin/user_add": "Tambah User BPA",
            "/bpa/admin/user_list": "Senarai User BPA",
            "/bpa/admin/bajet_add": "Tambah Bajet BPA",
            "/bpa/admin/bajet_list": "Bajet BPA",
            "/bpa/admin/sku_add": "Tambah SKU BPA",
            "/bpa/admin/sku_list": "SKU BPA",
            "/bpa/admin/agensi_add": "Tambah Agensi",
            "/bpa/admin/agensi_edit": "Edit Agensi",
            "/bpa/admin/agensi_list": "Kerjasama Agensi",
            "/bpa/laporan/program_list": "Program BPA",
            "/bpa/uak/dashboard": "Dashboard UAK",
            "/bpa/upa/dashboard": "Dashboard UPA",
            "/bpa/upu/dashboard": "Dashboard UPU",
            "/bpa/ulk/dashboard": "Dashboard ULK",
        };
        const routeName = path.split("/").pop().replace(/\.php$/i, "").replace(/[_-]+/g, " ");
        title = bpaTitles[path] || routeName.replace(/\b\w/g, character => character.toUpperCase());
    }

    const titleElement =
        document.getElementById("pageTitle");

    const breadcrumbElement =
        document.getElementById("pageBreadcrumb");

    if (titleElement) {
        typeHeaderTitle(titleElement, title.toUpperCase());
    }

    if (breadcrumbElement) {
        breadcrumbElement.textContent = breadcrumb;
    }

    document.title = title;
}

function typeHeaderTitle(element, text) {
    if (
        !element ||
        element.textContent === text ||
        (element.dataset.typingText === text && element.classList.contains("is-typing"))
    ) {
        return;
    }

    const run = Number(element.dataset.typingRun || "0") + 1;
    element.dataset.typingRun = String(run);
    element.dataset.typingText = text;
    element.classList.add("is-typing");
    element.textContent = "";

    let index = 0;
    const typeNextCharacter = () => {
        if (run !== Number(element.dataset.typingRun)) {
            return;
        }

        element.textContent = text.slice(0, index + 1);
        index += 1;

        if (index < text.length) {
            window.setTimeout(typeNextCharacter, 24);
        } else {
            element.classList.remove("is-typing");
        }
    };

    typeNextCharacter();
}

window.typeHeaderTitle = typeHeaderTitle;

function getUserColorBackground(color) {
    return `#${[1, 3, 5].map(offset => {
        const channel = parseInt(color.slice(offset, offset + 2), 16);
        return Math.round(channel + (255 - channel) * 0.85)
            .toString(16)
            .padStart(2, "0");
    }).join("").toUpperCase()}`;
}

function getUserColorText(color) {
    return `#${[1, 3, 5].map(offset =>
        Math.round(parseInt(color.slice(offset, offset + 2), 16) * 0.72)
            .toString(16)
            .padStart(2, "0")
    ).join("").toUpperCase()}`;
}


/* ==========================================
   USER DROPDOWN
   ========================================== */

function setupUserDropdown() {
    const dropdown =
        document.getElementById("userDropdown");

    const button =
        document.getElementById("userDropdownButton");

    const accountButton =
        document.getElementById("accountButton");

    const activityButton =
        document.getElementById("activityButton");

    const manageUsersButton =
        document.getElementById("manageUsersButton");

    const logoutButton =
        document.getElementById("logoutButton");
    const menu =
        document.getElementById("userDropdownMenu");

    if (!dropdown || !button) {
        return;
    }

    if (button.dataset.dropdownBound === "true") {
        return;
    }

    button.dataset.dropdownBound = "true";

    const closeDropdown = () => {
        dropdown.classList.remove("open");
        button.setAttribute("aria-expanded", "false");
        menu?.setAttribute("aria-hidden", "true");
    };

    button.addEventListener("click", event => {
        event.stopPropagation();

        const isOpen = dropdown.classList.toggle("open");

        button.setAttribute("aria-expanded", String(isOpen));
        menu?.setAttribute("aria-hidden", String(!isOpen));
    });

    document.addEventListener("click", event => {
        if (!dropdown.contains(event.target)) {
            closeDropdown();
        }
    });

    dropdown.addEventListener("keydown", event => {
        if (event.key === "Escape" && dropdown.classList.contains("open")) {
            closeDropdown();
            button.focus();
        }
    });

    if (accountButton) {
        accountButton.addEventListener("click", () => {
            closeDropdown();
            const accountUrl = typeof window.appUrl === "function" ? window.appUrl("/akaun-pengguna") : "/akaun-pengguna";
            if (typeof window.appUrl === "function") {
                window.dispatchEvent(new CustomEvent("app:navigate", { detail: { url: accountUrl } }));
            } else {
                window.location.assign(accountUrl);
            }
        });
    }

    if (activityButton) {
        activityButton.addEventListener("click", () => {
            closeDropdown();
            const activityUrl = typeof window.appUrl === "function" ? window.appUrl("/aktiviti-pengguna") : "/aktiviti-pengguna";
            if (typeof window.appUrl === "function") {
                window.dispatchEvent(new CustomEvent("app:navigate", { detail: { url: activityUrl } }));
            } else {
                window.location.assign(activityUrl);
            }
        });
    }

    if (manageUsersButton) {
        manageUsersButton.addEventListener("click", () => {
            closeDropdown();
            const usersUrl = typeof window.appUrl === "function" ? window.appUrl("/pengurusan-pengguna") : "/pengurusan-pengguna";
            if (typeof window.appUrl === "function") {
                window.dispatchEvent(new CustomEvent("app:navigate", { detail: { url: usersUrl } }));
            } else {
                window.location.assign(usersUrl);
            }
        });
    }

    if (logoutButton) {
        logoutButton.addEventListener("click", () => {
            closeDropdown();
            logout();
        });
    }
}


/* ==========================================
   LOGOUT
   ========================================== */

async function logout() {
    try {
        const response =
            await fetch("/api/auth/logout", {
                method: "POST"
            });

        if (!response.ok) {
            throw new Error("Logout failed");
        }

    } catch (error) {
        console.error(
            "Logout error:",
            error
        );
    }

    localStorage.removeItem("loggedInUser");
    localStorage.removeItem("displayName");

    document.body.classList.add("auth-logout-transition");
    await window.animateAuthPageTransition?.(
        document.querySelector(".app-wrapper"),
        "exit"
    );

    window.location.href = typeof window.appUrl === "function"
        ? window.appUrl("/log-masuk")
        : "/log-masuk";
}


/* ==========================================
   LOAD CURRENT USER
   ========================================== */

async function loadCurrentUser() {
    const userDisplayName =
        document.getElementById("userDisplayName");

    const userName =
        document.getElementById("userName");

    const userIcon =
        document.getElementById("userIcon");

    try {
        const response =
            await fetch("/api/auth/me", {
                method: "GET",
                cache: "no-store"
            });

        if (!response.ok) {
            throw new Error("Not authenticated");
        }

        const data =
            await response.json();

        if (!data.success || !data.username) {
            throw new Error("Invalid session");
        }

        const displayName =
            data.displayName ||
            data.username;

        if (userDisplayName) {
            userDisplayName.textContent =
                displayName.toLocaleUpperCase();
        }

        if (userName) {
            userName.textContent =
                data.username;
        }

        window.appCurrentUser = {
            username: data.username,
            displayName: displayName.toLocaleUpperCase(),
            unit: String(data.unit ?? "").toUpperCase(),
            accessLevel: Number(data.accessLevel ?? 2),
            permissions: data.permissions || {}
        };
        applyAppPermissions();
        updatePendingApprovalIndicators();

        if (userIcon) {
            const color = window.getInverseTextAverageColor(data.username);
            userIcon.style.backgroundColor = getUserColorBackground(color);
            userIcon.style.color = getUserColorText(color);
            userIcon.hidden = false;
        }

    } catch (error) {
        console.error(
            "Failed to load current user:",
            error
        );

        localStorage.removeItem("loggedInUser");
        localStorage.removeItem("displayName");
        localStorage.removeItem("loginSession");

        const path = typeof window.appPathname === "function"
            ? window.appPathname(window.location.pathname)
            : window.location.pathname;
        if (path !== "/log-masuk") {
            window.location.replace(
                typeof window.appUrl === "function"
                    ? window.appUrl("/log-masuk")
                    : "/log-masuk"
            );
        }
    }
}

async function updatePendingApprovalIndicators() {
    const headerIndicator = document.getElementById("headerPendingApprovalDot");
    const menuIndicator = document.getElementById("manageUsersPendingApprovalDot");
    if (!headerIndicator || !menuIndicator) return;

    if (Number(window.appCurrentUser?.accessLevel ?? 2) > 1) {
        headerIndicator.hidden = true;
        menuIndicator.hidden = true;
        return;
    }

    try {
        const response = await fetch("/api/admin/users/pending-count", {
            method: "GET",
            cache: "no-store"
        });
        if (!response.ok) {
            throw new Error(`Pending account count request failed (HTTP ${response.status}).`);
        }

        const data = await response.json();
        if (!data.success || !Number.isInteger(Number(data.pendingCount))) {
            throw new Error("Pending account count response is invalid.");
        }

        const hasPendingUsers = Number(data.pendingCount) > 0;
        headerIndicator.hidden = !hasPendingUsers;
        menuIndicator.hidden = !hasPendingUsers;
    } catch (error) {
        console.error("Failed to load pending account indicators:", error);
    }
}


window.initHeader = initHeader;
initHeader();
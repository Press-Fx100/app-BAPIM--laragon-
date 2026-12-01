const accountSelection =
    document.getElementById("accountSelection");

const accountList =
    document.getElementById("accountList");

const loginFormSection =
    document.getElementById("loginFormSection");

const loginForm =
    document.getElementById("loginForm");

const usernameInput =
    document.getElementById("username");

const passwordInput =
    document.getElementById("password");

const loginButton =
    document.getElementById("loginButton");

const showLoginButton =
    document.getElementById("showLoginButton");

const backToAccountsButton =
    document.getElementById("backToAccountsButton");

const message =
    document.getElementById("message");

const loginStatusCard =
    document.getElementById("loginStatusCard");

const loginStatusKicker =
    document.getElementById("loginStatusKicker");

const loginStatusTitle =
    document.getElementById("loginStatusTitle");

const loginStatusDescription =
    document.getElementById("loginStatusDescription");

const loginStatusReturnButton =
    document.getElementById("loginStatusReturnButton");

const usernameHelp =
    document.querySelector(".username-help");

let loginAlertTimer = null;

function setLoginInputInvalid(input, isInvalid) {
    if (!input) return;
    input.classList.toggle("is-invalid", isInvalid);
    if (isInvalid) {
        input.setAttribute("aria-invalid", "true");
    } else {
        input.removeAttribute("aria-invalid");
    }
}

function showLoginAlert(text) {
    let alertBadge = document.querySelector(".login-alert-badge");
    if (!alertBadge) {
        alertBadge = document.createElement("div");
        alertBadge.className = "save-success-badge is-error login-alert-badge";
        alertBadge.setAttribute("role", "alert");
        alertBadge.setAttribute("aria-live", "assertive");
        document.body.appendChild(alertBadge);
    }

    alertBadge.textContent = text;
    alertBadge.style.top = "20px";
    window.clearTimeout(loginAlertTimer);
    alertBadge.classList.remove("is-visible");
    requestAnimationFrame(() => alertBadge.classList.add("is-visible"));
    loginAlertTimer = window.setTimeout(
        () => alertBadge.classList.remove("is-visible"),
        2400
    );
}

let cachedUsers = [];

if (usernameInput) {
    usernameInput.addEventListener("input", () => {
        const attemptedSpace = /\s/.test(usernameInput.value);
        const caret = usernameInput.selectionStart;
        const valueWithoutSpaces = usernameInput.value.replace(/\s/g, "");
        if (valueWithoutSpaces !== usernameInput.value) {
            const cleanCaret = usernameInput.value
                .slice(0, caret ?? usernameInput.value.length)
                .replace(/\s/g, "")
                .length;
            usernameInput.value = valueWithoutSpaces;
            usernameInput.setSelectionRange(cleanCaret, cleanCaret);
        }
        if (!usernameInput.value.includes("@")) {
            const value = usernameInput.value.toLowerCase();
            const username = value.replace(/[^a-z0-9._]/g, "");
            if (username !== usernameInput.value) {
                const cleanCaret = value.slice(0, caret ?? value.length).replace(/[^a-z0-9._]/g, "").length;
                usernameInput.value = username;
                usernameInput.setSelectionRange(cleanCaret, cleanCaret);
            }
        }
        if (usernameHelp) {
            if (attemptedSpace) {
                usernameHelp.hidden = false;
            } else if (usernameInput.value === "" || usernameInput.value.includes("@")) {
                usernameHelp.hidden = true;
            }
        }
        if (usernameInput.value !== "") {
            setLoginInputInvalid(usernameInput, false);
        }
    });
}

if (passwordInput) {
    passwordInput.addEventListener("input", () => {
        if (passwordInput.value !== "") {
            setLoginInputInvalid(passwordInput, false);
        }
    });
}


// ============================================================
// INITIALIZE
// ============================================================

document.addEventListener(
    "DOMContentLoaded",
    startLogin
);


// ============================================================
// START LOGIN
// ============================================================

async function startLogin() {
    clearMessage();

    const statusQuery = new URLSearchParams(window.location.search).get("status");
    const loginStatusByQuery = {
        pending: "pending_approval",
        no_access: "no_access",
        deactivated: "deactivated"
    };
    if (statusQuery && showLoginStatus(loginStatusByQuery[statusQuery])) {
        return;
    }

    console.log("[AUTH] Connecting...");

    try {
        const response = await fetch(
            "/api/auth/start",
            {
                method: "GET",
                cache: "no-store",
                headers: {
                    "Cache-Control": "no-cache"
                }
            }
        );

        if (!response.ok) {
            console.log(
                "[AUTH] Server connection failed."
            );

            showLoginForm();
            return;
        }

        const data =
            await response.json();

        if (!data.success) {
            console.log(
                "[AUTH] Authentication service unavailable."
            );

            showLoginForm();
            return;
        }

        console.log(
            "[AUTH] Connected."
        );

        console.log("[AUTH] Local MySQL authentication is available.");

        cachedUsers =
            Array.isArray(data.users)
                ? data.users
                : [];

        if (cachedUsers.length > 0) {
            console.log(
                `[AUTH] ${cachedUsers.length} cached account(s) found.`
            );

            showAccountSelection();
        } else {
            console.log(
                "[AUTH] No cached accounts found."
            );

            showLoginForm();
        }

    } catch (error) {
        console.error(
            "[AUTH] Connection error:",
            error
        );

        console.log(
            "[AUTH] Unable to connect to authentication service."
        );

        showLoginForm();
    }
}


// ============================================================
// SHOW ACCOUNT SELECTION
// ============================================================

function showAccountSelection() {
    if (!accountSelection || !loginFormSection) {
        return;
    }

    loginFormSection.hidden = true;
    accountSelection.hidden = false;
    if (loginStatusCard) loginStatusCard.hidden = true;

    if (backToAccountsButton) {
        backToAccountsButton.hidden = false;
    }

    renderAccounts();
}


// ============================================================
// SHOW LOGIN FORM
// ============================================================

function showLoginForm() {
    if (!accountSelection || !loginFormSection) {
        return;
    }

    accountSelection.hidden = true;
    loginFormSection.hidden = false;
    if (loginStatusCard) loginStatusCard.hidden = true;
    if (loginButton) {
        loginButton.disabled = false;
        loginButton.textContent = "Log Masuk";
    }
    if (loginStatusReturnButton) loginStatusReturnButton.disabled = false;

    if (backToAccountsButton) {
        backToAccountsButton.hidden =
            cachedUsers.length === 0;
    }

    if (usernameInput) {
        usernameInput.focus();
    }
}

if (loginStatusReturnButton) {
    loginStatusReturnButton.addEventListener("click", () => {
        const url = new URL(window.location.href);
        url.searchParams.delete("status");

        if (
            loginStatusCard?.classList.contains("login-status-card--pending")
            && typeof window.transitionAuthPanelContent === "function"
        ) {
            loginStatusReturnButton.disabled = true;
            window.transitionAuthPanelContent(() => {
                window.history.replaceState(null, "", url);
                showLoginForm();
            }).catch(transitionError => {
                console.error("Could not animate the return to login:", transitionError);
                window.history.replaceState(null, "", url);
                loginStatusReturnButton.disabled = false;
                showLoginForm();
            });
            return;
        }

        window.history.replaceState(null, "", url);
        showLoginForm();
    });
}


// ============================================================
// RENDER CACHED ACCOUNTS
// ============================================================

function renderAccounts() {
    if (!accountList) {
        return;
    }

    accountList.innerHTML = "";

    if (!cachedUsers.length) {
        showLoginForm();
        return;
    }

    cachedUsers.forEach(user => {
        const username =
            String(
                user.username || ""
            ).trim();

        const displayName =
            String(
                user.displayName ||
                username
            ).trim();

        if (!username) {
            return;
        }

        const accountButton =
            document.createElement("div");

        accountButton.className =
            "account-button";

        const initial =
            displayName
                .charAt(0)
                .toUpperCase() || "?";

        accountButton.innerHTML = `
            <span class="account-icon">
                ${escapeHtml(initial)}
            </span>

            <span class="account-details">
                <span class="account-name">
                    ${escapeHtml(displayName)}
                </span>

                <span class="account-username">
                    ${escapeHtml(username)}
                </span>
            </span>

            <button
                type="button"
                class="remove-account-button"
                title="Buang profil"
                aria-label="Buang profil ${escapeHtml(username)}"
            >
                <i class="bi bi-x-lg" aria-hidden="true"></i>
            </button>
        `;

        const removeButton =
            accountButton.querySelector(
                ".remove-account-button"
            );

        accountButton.addEventListener(
            "click",
            event => {
                if (
                    event.target.closest(
                        ".remove-account-button"
                    )
                ) {
                    return;
                }

                loginWithCachedAccount(
                    username,
                    accountButton
                );
            }
        );

        if (removeButton) {
            removeButton.addEventListener(
                "click",
                event => {
                    event.stopPropagation();

                    removeCachedAccount(
                        username,
                        accountButton,
                        removeButton
                    );
                }
            );
        }

        accountList.appendChild(
            accountButton
        );
    });
}


// ============================================================
// REMOVE CACHED ACCOUNT
// ============================================================

async function removeCachedAccount(
    username,
    accountElement,
    removeButton
) {
    if (!username) {
        return;
    }

    const confirmed = await window.confirmBpaAction({
        titleText: "Buang profil?",
        messageText: `Buang profil "${username}" daripada komputer ini?`,
        confirmText: "Buang profil"
    });

    if (!confirmed) {
        return;
    }

    if (removeButton) {
        removeButton.disabled = true;
    }

    console.log(
        `[AUTH] Removing cached account: ${username}`
    );

    try {
        const response = await fetch(
            `/api/auth/users/${encodeURIComponent(username)}`,
            {
                method: "DELETE",
                cache: "no-store"
            }
        );

        const data =
            await response.json();

        if (
            !response.ok ||
            !data.success
        ) {
            console.log(
                `[AUTH] Failed to remove account: ${username}`
            );

            showMessage(
                data.error ||
                "Gagal membuang profil.",
                "error"
            );

            if (removeButton) {
                removeButton.disabled = false;
            }

            return;
        }

        console.log(
            `[AUTH] Account removed: ${username}`
        );

        cachedUsers =
            cachedUsers.filter(
                user =>
                    user.username !== username
            );

        if (accountElement) {
            accountElement.remove();
        }

        clearMessage();

        if (!cachedUsers.length) {
            showLoginForm();
        }

    } catch (error) {
        console.error(
            "[AUTH] Remove account error:",
            error
        );

        showMessage(
            "Tidak dapat membuang profil.",
            "error"
        );

        if (removeButton) {
            removeButton.disabled = false;
        }
    }
}


// ============================================================
// LOGIN USING CACHED ACCOUNT
// ============================================================

async function loginWithCachedAccount(
    username,
    accountElement
) {
    if (!username) {
        return;
    }

    clearMessage();

    console.log(
        `[AUTH] Connecting as ${username}...`
    );

    setAccountButtonsDisabled(true);

    try {
        const response = await fetch(
            "/api/auth/offline-login",
            {
                method: "POST",
                cache: "no-store",
                headers: {
                    "Content-Type":
                        "application/json"
                },
                body: JSON.stringify({
                    username
                })
            }
        );

        const data =
            await response.json();

        if (
            !response.ok ||
            !data.success
        ) {
            console.log(
                `[AUTH] Login failed for ${username}.`
            );

            showMessage(
                data.error ||
                "Log masuk gagal.",
                "error"
            );

            setAccountButtonsDisabled(false);

            return;
        }

        if (data.online) {
            console.log(
                "[AUTH] Firestore connected."
            );
        } else {
            console.log(
                "[AUTH] Logged in using cached account."
            );
        }

        console.log(
            `[AUTH] Welcome ${data.displayName || username}.`
        );

        loginSuccess(data);

    } catch (error) {
        console.error(
            "[AUTH] Cached account login error:",
            error
        );

        showMessage(
            "Tidak dapat memproses log masuk.",
            "error"
        );

        setAccountButtonsDisabled(false);
    }
}


// ============================================================
// NORMAL LOGIN
// ============================================================

async function handleLogin(event) {
    event.preventDefault();

    clearMessage();

    const username = usernameInput ? usernameInput.value : "";

    const password = passwordInput ? passwordInput.value : "";

    const missingInputs = [usernameInput, passwordInput].filter(
        input => input && input.value === ""
    );
    [usernameInput, passwordInput].forEach(input => {
        if (!input) return;
        setLoginInputInvalid(input, input.value === "");
    });
    if (missingInputs.length > 0) {
        missingInputs[0].focus();
        return;
    }

    if (!username.includes("@") && !/^[a-z0-9._]{1,100}$/.test(username)) {
        setLoginInputInvalid(usernameInput, true);
        showMessage(
            "Username hanya boleh mengandungi huruf kecil, nombor, titik (.) dan garis bawah (_).",
            "error"
        );
        return;
    }

    if (loginButton) {
        loginButton.disabled = true;
        loginButton.textContent =
            "Log masuk...";
    }

    console.log(
        `[AUTH] Connecting as ${username}...`
    );

    try {
        const response = await fetch(
            "/api/auth/login",
            {
                method: "POST",
                cache: "no-store",
                headers: {
                    "Content-Type":
                        "application/json"
                },
                body: JSON.stringify({
                    username,
                    password
                })
            }
        );

        const data =
            await response.json();

        if (data.status === "pending_approval") {
            const pendingUrl = new URL(window.location.href);
            pendingUrl.search = "";
            pendingUrl.searchParams.set("status", "pending");
            if (passwordInput) passwordInput.value = "";

            const showPendingStatus = () => {
                window.history.replaceState(null, "", pendingUrl);
                showLoginStatus(data.status, false);
            };
            try {
                if (typeof window.transitionAuthPanelContent === "function") {
                    await window.transitionAuthPanelContent(showPendingStatus);
                } else {
                    showPendingStatus();
                }
            } catch (transitionError) {
                console.error("Could not animate the pending approval transition:", transitionError);
                showPendingStatus();
                if (loginButton) {
                    loginButton.disabled = false;
                    loginButton.textContent = "Log Masuk";
                }
            }
            return;
        }

        if (data.status && showLoginStatus(data.status)) {
            if (loginButton) {
                loginButton.disabled = false;
                loginButton.textContent = "Log Masuk";
            }
            return;
        }

        if (
            !response.ok ||
            !data.success
        ) {
            console.log(
                `[AUTH] Login failed for ${username}.`
            );

            if (response.status === 401) {
                showLoginAlert("Nama pengguna atau kata laluan tidak sah.");
            } else {
                showMessage(
                    data.error ||
                    "Nama pengguna atau kata laluan tidak sah.",
                    "error"
                );
            }

            if (loginButton) {
                loginButton.disabled = false;
                loginButton.textContent =
                    "Log Masuk";
            }

            return;
        }

        console.log(
            "[AUTH] Login successful."
        );

        console.log(
            `[AUTH] Welcome ${data.displayName || username}.`
        );

        loginSuccess(data);

    } catch (error) {
        console.error(
            "[AUTH] Login error:",
            error
        );

        showMessage(
            "Tidak dapat menyambung ke pelayan.",
            "error"
        );

        if (loginButton) {
            loginButton.disabled = false;
            loginButton.textContent =
                "Log Masuk";
        }
    }
}


// ============================================================
// LOGIN SUCCESS
// ============================================================

async function loginSuccess(data) {
    const username =
        data.username || "";

    const displayName =
        data.displayName ||
        username;

    if (!username) {
        showMessage(
            "Maklumat pengguna tidak sah.",
            "error"
        );
        return;
    }

    try {
        const response =
            await fetch("/api/auth/session", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    username
                })
            });

        const sessionData =
            await response.json();

        if (
            !response.ok ||
            !sessionData.success
        ) {
            showMessage(
                sessionData.error ||
                "Gagal mencipta sesi.",
                "error"
            );
            return;
        }

        localStorage.setItem(
            "loggedInUser",
            username
        );

        localStorage.setItem(
            "displayName",
            displayName
        );

        localStorage.setItem(
            "loginSession",
            "active"
        );

        console.log(
            `[AUTH] Welcome ${displayName}.`
        );

        try {
            sessionStorage.setItem("authTransition", "login");
        } catch (error) {
            console.error("Could not save the login transition state:", error);
        }

        const landingPath = sessionData.landingPath || "/";
        window.location.replace(
            typeof window.appUrl === "function" ? window.appUrl(landingPath) : landingPath
        );

    } catch (error) {
        console.error(
            "[AUTH] Session error:",
            error
        );

        showMessage(
            "Gagal mencipta sesi log masuk.",
            "error"
        );
    }
}


// ============================================================
// DISABLE ACCOUNT BUTTONS
// ============================================================

function setAccountButtonsDisabled(
    disabled
) {
    if (accountList) {
        const buttons =
            accountList.querySelectorAll(
                ".account-button"
            );

        buttons.forEach(button => {
            button.style.pointerEvents =
                disabled ? "none" : "";

            button.style.opacity =
                disabled ? "0.6" : "";
        });
    }

    if (showLoginButton) {
        showLoginButton.disabled =
            disabled;
    }
}


// ============================================================
// MESSAGE
// ============================================================

function clearMessage() {
    if (!message) {
        return;
    }

    message.hidden = true;
    message.textContent = "";
    message.className = "message";
}

function showLoginStatus(status, animatePending = true) {
    const statuses = {
        no_access: {
            className: "no-access",
            kicker: "AKSES SISTEM",
            title: "Tiada akses ke halaman",
            description: "Akaun anda belum diberikan akses ke mana-mana halaman. Sila hubungi pentadbir untuk mendapatkan kebenaran."
        },
        deactivated: {
            className: "deactivated",
            kicker: "STATUS AKAUN",
            title: "Akaun dinyahaktifkan",
            description: "Akaun anda telah dinyahaktifkan. Sila hubungi pentadbir jika anda memerlukan bantuan."
        },
        pending_approval: {
            className: "pending",
            kicker: "PENGESAHAN AKAUN",
            title: "Menunggu kelulusan admin",
            description: "Profil anda telah dicipta dan sedang menunggu kelulusan pentadbir. Anda boleh log masuk selepas akaun diluluskan."
        }
    };
    const statusDetails = statuses[status];
    if (
        !statusDetails
        || !loginStatusCard
        || !loginStatusKicker
        || !loginStatusTitle
        || !loginStatusDescription
    ) {
        return false;
    }

    clearMessage();
    if (loginFormSection) loginFormSection.hidden = true;
    if (accountSelection) accountSelection.hidden = true;
    if (backToAccountsButton) backToAccountsButton.hidden = true;
    if (passwordInput) passwordInput.value = "";
    loginStatusCard.className = `login-status-card login-status-card--${statusDetails.className}`;
    loginStatusKicker.textContent = statusDetails.kicker;
    loginStatusTitle.textContent = statusDetails.title;
    loginStatusDescription.textContent = statusDetails.description;
    loginStatusCard.hidden = false;
    if (
        status === "pending_approval"
        && animatePending
        && !document.documentElement.classList.contains("auth-form-transition-enter")
        && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        && typeof loginStatusCard.animate === "function"
    ) {
        loginStatusCard.animate(
            [
                { opacity: 0, transform: "translateY(8px)" },
                { opacity: 1, transform: "translateY(0)" }
            ],
            {
                duration: 220,
                easing: "ease-out"
            }
        );
    }
    return true;
}


function showMessage(
    text,
    type = "error"
) {
    if (!message) {
        return;
    }

    message.textContent =
        text;

    message.className =
        `message ${type}`;

    message.hidden = false;
}


// ============================================================
// HTML ESCAPE
// ============================================================

function escapeHtml(value) {
    return String(value)
        .replace(
            /&/g,
            "&amp;"
        )
        .replace(
            /</g,
            "&lt;"
        )
        .replace(
            />/g,
            "&gt;"
        )
        .replace(
            /"/g,
            "&quot;"
        )
        .replace(
            /'/g,
            "&#039;"
        );
}


// ============================================================
// EVENT LISTENERS
// ============================================================

if (loginForm) {
    loginForm.addEventListener(
        "submit",
        handleLogin
    );
}


if (showLoginButton) {
    showLoginButton.addEventListener(
        "click",
        () => {
            clearMessage();
            showLoginForm();
        }
    );
}


if (backToAccountsButton) {
    backToAccountsButton.addEventListener(
        "click",
        () => {
            clearMessage();

            if (passwordInput) {
                passwordInput.value = "";
            }

            if (cachedUsers.length > 0) {
                showAccountSelection();
            }
        }
    );
}
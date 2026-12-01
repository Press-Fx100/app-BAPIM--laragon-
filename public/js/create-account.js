const form = document.getElementById("createAccountForm");
const emailInput = document.getElementById("email");
const usernameInput = document.getElementById("username");
const displayNameInput = document.getElementById("displayName");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirmPassword");
const createAccountButton = document.getElementById("createAccountButton");
const message = document.getElementById("message");
const usernameHelp = document.querySelector(".username-help");
let accountAlertTimer = null;

function setFieldInvalid(input, isInvalid) {
    input.classList.toggle("is-invalid", isInvalid);
    if (isInvalid) {
        input.setAttribute("aria-invalid", "true");
    } else {
        input.removeAttribute("aria-invalid");
    }
}

function showAccountAlert(text) {
    let alertBadge = document.querySelector(".signup-alert-badge");
    if (!alertBadge) {
        alertBadge = document.createElement("div");
        alertBadge.className = "save-success-badge is-error signup-alert-badge";
        alertBadge.setAttribute("role", "alert");
        alertBadge.setAttribute("aria-live", "assertive");
        document.body.appendChild(alertBadge);
    }

    alertBadge.textContent = text;
    alertBadge.style.top = "20px";
    window.clearTimeout(accountAlertTimer);
    alertBadge.classList.remove("is-visible");
    requestAnimationFrame(() => alertBadge.classList.add("is-visible"));
    accountAlertTimer = window.setTimeout(
        () => alertBadge.classList.remove("is-visible"),
        2400
    );
}

[displayNameInput, usernameInput, emailInput, passwordInput, confirmPasswordInput]
    .forEach(input => {
        input.addEventListener("input", () => {
            const isValid = input === displayNameInput
                ? input.value.trim() !== ""
                : input.validity.valid;
            if (isValid) setFieldInvalid(input, false);
        });
    });

emailInput.addEventListener("keydown", event => {
    if (/\s/.test(event.key)) {
        event.preventDefault();
    }
});

emailInput.addEventListener("input", () => {
    const email = emailInput.value.replace(/\s/g, "");
    if (email !== emailInput.value) {
        emailInput.value = email;
    }
});

function updatePasswordMatchState() {
    const passwordsMatch = passwordInput.value !== "" &&
        confirmPasswordInput.value !== "" &&
        passwordInput.value === confirmPasswordInput.value;
    passwordInput.classList.toggle("password-match", passwordsMatch);
    confirmPasswordInput.classList.toggle("password-match", passwordsMatch);
}

if (usernameHelp) {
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
    usernameInput.addEventListener("invalid", () => {
        usernameHelp.hidden = false;
    });
}

passwordInput.addEventListener("input", updatePasswordMatchState);
confirmPasswordInput.addEventListener("input", updatePasswordMatchState);

function showMessage(text, type) {
    message.textContent = text;
    message.className = `message ${type}`;
    message.hidden = false;
}

function hideMessage() {
    message.hidden = true;
    message.textContent = "";
}

form.addEventListener("submit", async event => {
    event.preventDefault();

    hideMessage();

    const formInputs = [
        displayNameInput,
        usernameInput,
        passwordInput,
        confirmPasswordInput
    ];
    const missingInputs = formInputs.filter(input => {
        const isMissing = input === displayNameInput
            ? input.value.trim() === ""
            : input.value === "";
        setFieldInvalid(input, isMissing);
        return isMissing;
    });
    if (missingInputs.length > 0) {
        showAccountAlert("Sila lengkapkan semua ruangan.");
        missingInputs[0].focus();
        return;
    }

    const username = usernameInput.value;
    const displayName = displayNameInput.value.trim().toLocaleUpperCase();
    const password = passwordInput.value;
    const confirmPassword = confirmPasswordInput.value;

    const email = emailInput.value.trim();

    if (!username || !displayName || !password) {
        showMessage(
            "Sila lengkapkan semua ruangan.",
            "error"
        );
        return;
    }

    if (!/^[a-z0-9._]{1,100}$/.test(username)) {
        setFieldInvalid(usernameInput, true);
        showMessage(
            "Nama pengguna hanya boleh mengandungi huruf kecil, nombor, titik (.) dan garis bawah (_).",
            "error"
        );
        return;
    }

    if (email !== "" && (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))) {
        setFieldInvalid(emailInput, true);
        showMessage("Sila masukkan alamat e-mel yang sah.", "error");
        return;
    }

    if (password !== confirmPassword) {
        setFieldInvalid(confirmPasswordInput, true);
        showMessage(
            "Pengesahan kata laluan tidak sepadan.",
            "error"
        );
        return;
    }

    createAccountButton.disabled = true;
    createAccountButton.textContent = "Mencipta profil...";

    try {
        const response = await fetch(
            "/api/auth/create-account",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    username,
                    displayName,
                    password
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
            showMessage(
                data.error || "Gagal mencipta profil.",
                "error"
            );

            return;
        }

        const pendingUrl = typeof window.appUrl === "function"
            ? window.appUrl("/log-masuk?status=pending")
            : "/log-masuk?status=pending";
        if (typeof window.transitionToPendingApproval === "function") {
            try {
                await window.transitionToPendingApproval(pendingUrl);
            } catch (transitionError) {
                console.error("Could not animate the pending approval transition:", transitionError);
                window.location.replace(pendingUrl);
            }
        } else {
            window.location.replace(pendingUrl);
        }
        return;

    } catch (error) {
        console.error(error);

        showMessage(
            "Tidak dapat menyambung ke pelayan.",
            "error"
        );
    } finally {
        createAccountButton.disabled = false;
        createAccountButton.textContent = "Cipta Profil";
    }
});
const appPathname = pathname =>
    typeof window.appPathname === "function"
        ? window.appPathname(pathname)
        : pathname;

const pageContent =
    document.getElementById("page-content");
let displayedPagePath = appPathname(window.location.pathname);
const dashboardNode =
    appPathname(window.location.pathname) === "/"
        ? pageContent?.firstElementChild
        : null;
const pageCache = new Map();
let documentLoaded = document.readyState === "complete";
let layoutReady = false;
let initialRevealStarted = false;
let initialPageTasks = [];
let pageLoadTasks = initialPageTasks;
let tableHeaderDrag = null;
let suppressTableHeaderClick = null;
let leaveConfirmationPending = false;
let bpaAddModal = null;
let programFilterController = null;
const customSelectPortalMenus = new WeakMap();
const customSelectPortalOwners = new WeakMap();
const customSelectPortalPositions = new WeakMap();
const bpaKpiNumberAnimationStates = new WeakMap();
const appScrollAnimations = new WeakMap();
const programDateRangeStates = new WeakMap();
const unitProgramDatePickerMenus = new WeakMap();
const unitProgramDateMenuPickers = new WeakMap();
let activeBpaAppAlert = null;
let bpaAppAlertTimer = null;

(() => {
    const scrollFactor = 0.6;
    const scrollableOverflow = /^(auto|scroll|overlay)$/;

    const queueScroll = (element, axis, delta) => {
        let state = appScrollAnimations.get(element);
        if (!state) {
            state = {
                left: element.scrollLeft,
                top: element.scrollTop,
                frame: 0,
                lastFrame: 0
            };
            appScrollAnimations.set(element, state);
        }

        const isVertical = axis === "y";
        const scrollSize = isVertical ? element.scrollHeight : element.scrollWidth;
        const clientSize = isVertical ? element.clientHeight : element.clientWidth;
        const key = isVertical ? "top" : "left";
        state[key] = Math.max(0, Math.min(
            state[key] + delta,
            scrollSize - clientSize
        ));
        if (state.frame) return;

        const animate = timestamp => {
            const elapsed = state.lastFrame
                ? Math.min(timestamp - state.lastFrame, 50)
                : 16;
            const progress = 1 - Math.exp(-elapsed / 75);
            const topDifference = state.top - element.scrollTop;
            const leftDifference = state.left - element.scrollLeft;

            if (Math.abs(topDifference) < 0.5 && Math.abs(leftDifference) < 0.5) {
                element.scrollTop = state.top;
                element.scrollLeft = state.left;
                state.frame = 0;
                state.lastFrame = 0;
                return;
            }

            element.scrollTop += topDifference * progress;
            element.scrollLeft += leftDifference * progress;
            state.lastFrame = timestamp;
            state.frame = window.requestAnimationFrame(animate);
        };

        state.frame = window.requestAnimationFrame(animate);
    };

    const findScrollableTarget = (target, axis, delta) => {
        let element = target instanceof Element ? target : target?.parentElement;

        while (element) {
            const isDocumentRoot = element === document.scrollingElement;
            const style = window.getComputedStyle(element);
            const overflow = axis === "y" ? style.overflowY : style.overflowX;
            const scrollSize = axis === "y" ? element.scrollHeight : element.scrollWidth;
            const clientSize = axis === "y" ? element.clientHeight : element.clientWidth;
            const scrollState = appScrollAnimations.get(element);
            const position = axis === "y"
                ? scrollState?.top ?? element.scrollTop
                : scrollState?.left ?? element.scrollLeft;
            const maxPosition = scrollSize - clientSize;
            const overscrollBehavior = axis === "y"
                ? style.overscrollBehaviorY
                : style.overscrollBehaviorX;

            if (
                (isDocumentRoot || scrollableOverflow.test(overflow)) &&
                maxPosition > 1
            ) {
                if (delta < 0 && position > 0) return element;
                if (delta > 0 && position < maxPosition - 1) return element;
                if (overscrollBehavior === "contain" || overscrollBehavior === "none") return null;
            }
            element = element.parentElement;
        }

        return null;
    };

    document.addEventListener("wheel", event => {
        if (event.ctrlKey) return;

        let deltaX = event.deltaX;
        let deltaY = event.deltaY;
        if (event.shiftKey && deltaX === 0) {
            deltaX = deltaY;
            deltaY = 0;
        }

        if (event.deltaMode === 1) {
            deltaX *= 16;
            deltaY *= 16;
        } else if (event.deltaMode === 2) {
            deltaX *= window.innerWidth;
            deltaY *= window.innerHeight;
        }

        const numberInput = event.target instanceof Element
            ? event.target.closest("input[type='number']")
            : null;
        const control = event.target instanceof Element
            ? event.target.closest("select, input[type='range']")
            : null;
        const modalNumberInput = numberInput?.closest(".bpa-create-dialog, dialog, .modal");
        if (control || (numberInput && !modalNumberInput)) return;

        const targetX = findScrollableTarget(event.target, "x", deltaX);
        const targetY = findScrollableTarget(event.target, "y", deltaY);
        if (!targetX && !targetY) {
            if (numberInput) event.preventDefault();
            return;
        }

        event.preventDefault();
        if (targetX) queueScroll(targetX, "x", deltaX * scrollFactor);
        if (targetY) queueScroll(targetY, "y", deltaY * scrollFactor);
    }, { capture: true, passive: false });
})();

function cancelAppScrollAnimation(element) {
    const state = appScrollAnimations.get(element);
    if (!state) return;
    if (state.frame) window.cancelAnimationFrame(state.frame);
    appScrollAnimations.delete(element);
}

function showBpaAppAlert(message, type = "info") {
    if (!message) return;
    const topbar = document.querySelector(".topbar");
    if (!topbar) return;

    let badge = activeBpaAppAlert || document.querySelector(".save-success-badge");
    if (!badge) {
        badge = document.createElement("div");
        badge.className = "save-success-badge";
        document.body.appendChild(badge);
    }

    if (typeof badge.showPopover === "function") {
        badge.setAttribute("popover", "manual");
        if (!badge.matches(":popover-open")) badge.showPopover();
    }

    activeBpaAppAlert = badge;
    badge.textContent = message;
    badge.classList.toggle("is-error", type === "danger");
    badge.classList.toggle("is-bottom", type === "danger");
    badge.setAttribute("role", type === "danger" ? "alert" : "status");
    badge.setAttribute("aria-live", type === "danger" ? "assertive" : "polite");
    if (type === "danger") {
        badge.style.removeProperty("top");
    } else {
        badge.style.bottom = "auto";
        badge.style.top = `${topbar.getBoundingClientRect().bottom}px`;
    }
    window.clearTimeout(bpaAppAlertTimer);
    badge.classList.remove("is-visible");
    requestAnimationFrame(() => badge.classList.add("is-visible"));
    bpaAppAlertTimer = window.setTimeout(() => {
        badge.classList.remove("is-visible");
        window.setTimeout(() => {
            if (badge.matches(":popover-open")) badge.hidePopover();
            if (activeBpaAppAlert === badge) activeBpaAppAlert = null;
        }, 350);
    }, 1800);
}

window.showAppAlert = showBpaAppAlert;

function showBpaPageAlerts(root = document) {
    const alerts = [...root.querySelectorAll("[data-bpa-app-alert]")];
    alerts.forEach(alert => {
        showBpaAppAlert(alert.dataset.bpaAppAlert, alert.dataset.bpaAppAlertType);
        alert.remove();
    });

    if (alerts.length && new URLSearchParams(window.location.search).has("msg")) {
        const url = new URL(window.location.href);
        url.searchParams.delete("msg");
        window.history.replaceState(window.history.state, "", url.href);
    }
}

function showBpaFormAlerts(dialog) {
    const alerts = [...dialog.querySelectorAll(".bpa-create-dialog__body .alert")];
    alerts.forEach(alert => {
        const type = alert.classList.contains("alert-danger") ? "danger" :
            alert.classList.contains("alert-success") ? "success" : "info";
        const message = alert.textContent.trim();
        alert.remove();
        if (type === "success") {
            showBpaSaveConfirmation(message);
        } else {
            showBpaAppAlert(message, type);
        }
    });
}

function showBpaSaveConfirmation(message = "Disimpan") {
    showBpaAppAlert(message, "success");
}

function confirmLeavingWithUnsavedChanges() {
    if (leaveConfirmationPending) return Promise.resolve(false);
    leaveConfirmationPending = true;
    const isSaving = typeof window.isSavingTableChanges === "function" &&
        window.isSavingTableChanges();
    const messageText = isSaving
        ? "Penyimpanan sedang berlangsung. Meninggalkan halaman sekarang mungkin menyebabkan perubahan tidak tersimpan. Teruskan?"
        : "Terdapat perubahan yang belum disimpan. Jika meneruskan, perubahan ini akan hilang. Teruskan?";
    return window.confirmBpaAction({
        titleText: "Perubahan belum disimpan",
        messageText,
        confirmText: "Teruskan"
    }).finally(() => {
        leaveConfirmationPending = false;
    });
}

window.addEventListener("beforeunload", event => {
    const hasUnsavedChanges = typeof window.hasUnsavedTableChanges === "function" &&
        window.hasUnsavedTableChanges();
    const isSaving = typeof window.isSavingTableChanges === "function" &&
        window.isSavingTableChanges();

    if (!hasUnsavedChanges && !isSaving) return;

    event.preventDefault();
    event.returnValue = "";
});

function closeBpaCreateDialog(dialog) {
    if (!(dialog instanceof HTMLDialogElement) || !dialog.open || dialog.classList.contains("is-closing")) {
        return Promise.resolve();
    }

    dialog.classList.add("is-closing");
    return new Promise(resolve => {
        let finished = false;
        const finish = () => {
            if (finished) return;
            finished = true;
            clearTimeout(timeout);
            dialog.removeEventListener("animationend", onAnimationEnd);
            dialog.close();
            dialog.classList.remove("is-closing");
            resolve();
        };
        const onAnimationEnd = event => {
            if (event.target === dialog && event.animationName === "bpa-create-dialog-exit") finish();
        };
        const timeout = setTimeout(finish, 250);
        dialog.addEventListener("animationend", onAnimationEnd);
    });
}

window.closeBpaCreateDialog = closeBpaCreateDialog;

const dialogBackdropPointerStarts = new WeakMap();
document.addEventListener("pointerdown", event => {
    const dialog = event.target instanceof HTMLDialogElement
        ? event.target
        : event.target instanceof Element
            ? event.target.closest("dialog")
            : null;
    if (!dialog?.open) return;

    const bounds = dialog.getBoundingClientRect();
    const startedOutside = event.target === dialog && (
        event.clientX < bounds.left || event.clientX > bounds.right
        || event.clientY < bounds.top || event.clientY > bounds.bottom
    );
    dialogBackdropPointerStarts.set(dialog, { startedOutside });
}, true);

document.addEventListener("click", event => {
    const dialog = event.target instanceof HTMLDialogElement
        ? event.target
        : event.target instanceof Element
            ? event.target.closest("dialog")
            : null;
    if (!dialog?.open) return;

    const pointerStart = dialogBackdropPointerStarts.get(dialog);
    dialogBackdropPointerStarts.delete(dialog);
    if (event.target !== dialog) return;

    const bounds = dialog.getBoundingClientRect();
    const endedOutside = event.clientX < bounds.left || event.clientX > bounds.right
        || event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (pointerStart?.startedOutside && endedOutside) return;

    event.preventDefault();
    event.stopImmediatePropagation();
}, true);

document.addEventListener("click", event => {
    const noteTrigger = event.target instanceof Element
        ? event.target.closest("[data-sku-note-open], [data-budget-note-open]")
        : null;
    if (noteTrigger) {
        const dialogId = noteTrigger.dataset.skuNoteOpen || noteTrigger.dataset.budgetNoteOpen;
        const dialog = document.getElementById(dialogId);
        if (dialog instanceof HTMLDialogElement && !dialog.open) {
            dialog.classList.remove("is-closing");
            if (dialog.dataset.noteCancelHandler !== "true") {
                dialog.addEventListener("cancel", cancelEvent => {
                    cancelEvent.preventDefault();
                    closeBpaCreateDialog(dialog);
                });
                dialog.addEventListener("keydown", keydownEvent => {
                    if (keydownEvent.key !== "Escape") return;
                    keydownEvent.preventDefault();
                    closeBpaCreateDialog(dialog);
                });
                dialog.dataset.noteCancelHandler = "true";
            }
            dialog.showModal();
        }
        return;
    }

    if (event.target instanceof HTMLDialogElement
        && event.target.matches(".bpa-note-dialog")
        && event.target.open) {
        const bounds = event.target.getBoundingClientRect();
        if (event.clientX < bounds.left || event.clientX > bounds.right
            || event.clientY < bounds.top || event.clientY > bounds.bottom) {
            closeBpaCreateDialog(event.target);
        }
        return;
    }

    if (event.target instanceof HTMLDialogElement && event.target.open) {
        const dialog = event.target;
        const bounds = dialog.getBoundingClientRect();
        const clickedOutside = event.clientX < bounds.left || event.clientX > bounds.right
            || event.clientY < bounds.top || event.clientY > bounds.bottom;
        if (!clickedOutside) return;

        event.preventDefault();
        event.stopImmediatePropagation();
        const cancelEvent = new Event("cancel", { cancelable: true });
        if (dialog.dispatchEvent(cancelEvent) && dialog.open) {
            dialog.close();
        }
        return;
    }

    const noteClose = event.target instanceof Element
        ? event.target.closest("[data-sku-note-close], [data-budget-note-close]")
        : null;
    if (noteClose) {
        const dialog = noteClose.closest("dialog");
        closeBpaCreateDialog(dialog);
        return;
    }

    const trigger = event.target instanceof Element
        ? event.target.closest(".search-toolbar-group button[aria-controls]")
        : null;
    if (!trigger) return;

    const targetMenuId = trigger.getAttribute("aria-controls");
    window.setTimeout(() => {
        const targetMenu = document.getElementById(targetMenuId);
        const targetIsOpen = targetMenu?.classList.contains("show") || false;
        document.querySelectorAll(
            ".search-toolbar-group .column-menu.show, " +
            ".search-toolbar-group .filter-menu.show, " +
            ".search-toolbar-group .audit-calendar-menu.show, " +
            ".search-toolbar-group .program-date-range-menu.show"
        ).forEach(menu => {
            if (!targetIsOpen || menu !== targetMenu) {
                menu.classList.remove("show");
            }
        });
        if (targetIsOpen && targetMenu?.closest(".upload-page-header")) {
            targetMenu.closest(".upload-page-header")
                .querySelectorAll(".custom-select.show")
                .forEach(closeCustomSelect);
        }
        document.querySelectorAll(".search-toolbar-group button[aria-controls]")
            .forEach(button => {
                const menu = document.getElementById(button.getAttribute("aria-controls"));
                button.setAttribute("aria-expanded", String(menu?.classList.contains("show") || false));
            });
    }, 0);
}, true);

document.addEventListener("pointerdown", event => {
    if (event.button !== 0 || !(event.target instanceof Element)) {
        return;
    }

    const header = event.target.closest("th");
    const wrapper = header?.closest(
        ".table-wrapper, .table-container, .table-responsive, .dataset-upload-table-wrapper"
    );

    if (
        !header ||
        !wrapper ||
        (event.pointerType === "touch" && header.closest(".program-unit-table")) ||
        wrapper.scrollWidth <= wrapper.clientWidth ||
        event.target.closest("button, input, select, textarea, a, .column-resize-handle")
    ) {
        return;
    }

    cancelAppScrollAnimation(wrapper);
    tableHeaderDrag = {
        header,
        wrapper,
        pointerId: event.pointerId,
        startX: event.clientX,
        startScrollLeft: wrapper.scrollLeft,
        moved: false
    };
    header.setPointerCapture(event.pointerId);
});

document.addEventListener("pointermove", event => {
    if (!tableHeaderDrag || event.pointerId !== tableHeaderDrag.pointerId) {
        return;
    }

    const distance = event.clientX - tableHeaderDrag.startX;
    if (!tableHeaderDrag.moved && Math.abs(distance) < 5) {
        return;
    }

    tableHeaderDrag.moved = true;
    tableHeaderDrag.wrapper.classList.add("table-header-dragging");
    tableHeaderDrag.wrapper.scrollLeft =
        tableHeaderDrag.startScrollLeft - distance;
    event.preventDefault();
});

function finishTableHeaderDrag(event) {
    if (!tableHeaderDrag || event.pointerId !== tableHeaderDrag.pointerId) {
        return;
    }

    const drag = tableHeaderDrag;
    tableHeaderDrag = null;
    drag.wrapper.classList.remove("table-header-dragging");

    if (drag.moved) {
        suppressTableHeaderClick = drag.header;
        window.setTimeout(() => {
            suppressTableHeaderClick = null;
        }, 500);
    }
}

document.addEventListener("pointerup", finishTableHeaderDrag);
document.addEventListener("pointercancel", finishTableHeaderDrag);
document.addEventListener("click", event => {
    if (
        !suppressTableHeaderClick ||
        !(event.target instanceof Element) ||
        event.target.closest("th") !== suppressTableHeaderClick
    ) {
        return;
    }

    suppressTableHeaderClick = null;
    event.preventDefault();
    event.stopImmediatePropagation();
}, true);

document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const option = event.target.closest(".custom-select-option");
    if (option && !option.disabled) {
        const menu = option.closest(".custom-select-menu");
        const wrapper = option.closest(".custom-select") ||
            (menu ? customSelectPortalOwners.get(menu) : null);
        const select = wrapper?.querySelector("select");
        if (!wrapper || !select) return;

        event.preventDefault();
        event.stopImmediatePropagation();
        select.value = option.dataset.value || "";
        select.dispatchEvent(new Event("change", { bubbles: true }));

        wrapper.querySelectorAll(".custom-select-option").forEach(item => {
            item.classList.toggle("active", item === option);
        });
        closeCustomSelect(wrapper);
        return;
    }

    const button = event.target.closest(".custom-select-button");
    if (!button || button.disabled) return;

    const wrapper = button.closest(".custom-select");
    if (!wrapper) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    document.querySelectorAll(".custom-select.show").forEach(open => {
        if (open !== wrapper) closeCustomSelect(open);
    });
    if (wrapper.classList.contains("show")) {
        closeCustomSelect(wrapper);
    } else {
        const uploadSearchCard = wrapper.closest(".upload-page-header");
        if (uploadSearchCard) {
            uploadSearchCard.querySelectorAll(".filter-menu.show").forEach(menu => {
                menu.classList.remove("show");
                const trigger = uploadSearchCard.querySelector(
                    `button[aria-controls="${menu.id}"]`
                );
                trigger?.setAttribute("aria-expanded", "false");
            });
        }
        openCustomSelect(wrapper, button);
    }
}, true);

function closeCustomSelect(wrapper) {
    wrapper.classList.remove("show", "drop-up");
    wrapper.querySelector(".custom-select-button")
        ?.setAttribute("aria-expanded", "false");
    const menu = customSelectPortalMenus.get(wrapper);
    const position = customSelectPortalPositions.get(wrapper);
    const select = wrapper.querySelector("select");
    if (position) {
        window.removeEventListener("resize", position);
        window.removeEventListener("scroll", position, true);
        customSelectPortalPositions.delete(wrapper);
    }
    if (!menu || !select) return;
    customSelectPortalMenus.delete(wrapper);
    customSelectPortalOwners.delete(menu);
    menu.classList.remove(
        "custom-select-menu-portal",
        "custom-select-menu-dialog-portal",
        "custom-select-menu-card-portal",
        "recipient-add-select-menu"
    );
    menu.style.removeProperty("left");
    menu.style.removeProperty("top");
    menu.style.removeProperty("bottom");
    menu.style.removeProperty("width");
    menu.style.removeProperty("max-height");
    menu.style.removeProperty("right");
    wrapper.closest("dialog")?.classList.remove("bpa-create-dialog--select-open");
    wrapper.closest(".dataset-upload-card")
        ?.classList.remove("dataset-upload-card--select-open");
    wrapper.insertBefore(menu, select);
}

function resetCustomSelects(root = document) {
    root.querySelectorAll(".custom-select.show").forEach(closeCustomSelect);
    root.querySelectorAll("select[data-custom-select-initialized='true']").forEach(select => {
        const wrapper = select.closest(".custom-select");
        if (!wrapper) return;
        const menu = wrapper.querySelector(".custom-select-menu");
        wrapper.classList.remove("show", "drop-up");
        wrapper.querySelector(".custom-select-button")?.setAttribute("aria-expanded", "false");
        menu?.classList.remove("show");
    });
}

function positionCustomSelectPortal(menu, button) {
    const bounds = button.getBoundingClientRect();
    const menuHeight = Math.min(260, menu.children.length * 34 + 12);
    const container = button.closest("dialog, .dataset-upload-card");
    const containerBounds = container?.getBoundingClientRect();
    const viewportBottom = Math.min(window.innerHeight, containerBounds?.bottom ?? window.innerHeight);
    const viewportTop = Math.max(0, containerBounds?.top ?? 0);
    const availableBelow = Math.max(0, viewportBottom - bounds.bottom - 8);
    const availableAbove = Math.max(0, bounds.top - viewportTop - 8);
    const dropUp = availableBelow < menuHeight && availableAbove > availableBelow;
    const available = dropUp ? availableAbove : availableBelow;
    const menuLeft = container
        ? bounds.left - containerBounds.left - container.clientLeft
        : bounds.left;
    const menuTop = container
        ? bounds.bottom + 7 - containerBounds.top - container.clientTop
        : bounds.bottom + 7;
    menu.style.left = `${menuLeft}px`;
    menu.style.right = "auto";
    menu.style.width = `${bounds.width}px`;
    menu.style.maxHeight = `${Math.max(60, Math.min(260, available))}px`;
    menu.style.top = dropUp ? "auto" : `${menuTop}px`;
    const menuBottom = container
        ? container.clientHeight - (bounds.top - containerBounds.top - container.clientTop) + 7
        : window.innerHeight - bounds.top + 7;
    menu.style.bottom = dropUp ? `${menuBottom}px` : "auto";
}

function openCustomSelect(wrapper, button) {
    wrapper.classList.add("show");
    button.setAttribute("aria-expanded", "true");

    const menu = wrapper.querySelector(".custom-select-menu");
    const modalRoot = wrapper.closest(
        "#recipientAddForm, .bpa-create-dialog, .dataset-upload-card"
    );
    if (modalRoot && modalRoot.id !== "datasetEditOverlay") {
        menu.classList.add("custom-select-menu-portal");
        const dialog = button.closest("dialog");
        const uploadCard = button.closest(".dataset-upload-card");
        const portalRoot = dialog || uploadCard || modalRoot;
        if (dialog) {
            menu.classList.add("custom-select-menu-dialog-portal");
            dialog.classList.add("bpa-create-dialog--select-open");
        }
        if (uploadCard) {
            menu.classList.add("custom-select-menu-card-portal");
            uploadCard.classList.add("dataset-upload-card--select-open");
        }
        if (modalRoot.id === "recipientAddForm") {
            menu.classList.add("recipient-add-select-menu");
        }
        portalRoot.appendChild(menu);
        customSelectPortalMenus.set(wrapper, menu);
        customSelectPortalOwners.set(menu, wrapper);
        positionCustomSelectPortal(menu, button);
        const reposition = () => {
            if (menu.classList.contains("custom-select-menu-portal")) {
                positionCustomSelectPortal(menu, button);
            }
        };
        customSelectPortalPositions.set(wrapper, reposition);
        window.addEventListener("resize", reposition);
        window.addEventListener("scroll", reposition, true);
        return;
    }

    const card = wrapper.closest(".dataset-upload-card.dataset-add-card");
    if (!card) return;
    const buttonBounds = button.getBoundingClientRect();
    const menuHeight = Math.min(260, menu.children.length * 34 + 12);
    const availableBelow = Math.max(0, window.innerHeight - buttonBounds.bottom - 20);
    const availableAbove = Math.max(0, buttonBounds.top - 20);
    const dropUp = availableBelow < menuHeight && availableAbove > availableBelow;
    const available = dropUp ? availableAbove : availableBelow;
    wrapper.classList.toggle("drop-up", dropUp);
    menu.style.setProperty(
        "--custom-select-max-height",
        `${Math.max(60, Math.min(260, available))}px`
    );
}

function initializeCustomSelects() {

    document.querySelectorAll("select").forEach(select => {
        if (
            select.id === "uploadUnitInCharge" ||
            select.id === "datasetEditUnit"
        ) {
            const units = [
                { value: "", label: select.id === "datasetEditUnit" ? "Tiada unit ditetapkan" : "Pilih unit" },
                { value: "UPP", label: "UPP" },
                { value: "UPU", label: "UPU" },
                { value: "ULK", label: "ULK" },
                { value: "UAK", label: "UAK" },
                { value: "UPA", label: "UPA" }
            ];
            units.forEach(unit => {
                if (![...select.options].some(option => option.value === unit.value)) {
                    select.add(new Option(unit.label, unit.value));
                }
            });
        }
        if (
            select.dataset.customSelectInitialized === "true" ||
            select.dataset.customSelectSkip === "true"
        ) {
            return;
        }

        const wrapper = document.createElement("div");
        wrapper.className = "custom-select";
        wrapper.dataset.customSelectInitialized = "true";

        const button = document.createElement("button");
        button.type = "button";
        button.className = "custom-select-button";
        button.setAttribute("aria-haspopup", "listbox");
        button.setAttribute("aria-expanded", "false");
        button.dataset.iconOnly = select.dataset.iconOnly || "false";

        const menu = document.createElement("div");
        menu.className = "custom-select-menu";
        menu.setAttribute("role", "listbox");

        const syncButton = () => {
            const option = select.options[select.selectedIndex];
            const optionLabel = option?.value === "" && select.dataset.emptyLabel
                ? select.dataset.emptyLabel
                : option?.textContent || "";
            const iconClass = option?.dataset.icon || select.dataset.icon;
            if (iconClass) {
                const icon = document.createElement("i");
                icon.className = `bi ${iconClass}`;
                icon.setAttribute("aria-hidden", "true");
                if (select.dataset.iconOnly === "true") {
                    button.replaceChildren(icon);
                    button.title = option?.textContent.trim() || "";
                    button.setAttribute(
                        "aria-label",
                        `${select.getAttribute("aria-label") || "Pilih"}: ${button.title}`
                    );
                } else {
                    const label = document.createElement("span");
                    label.textContent = optionLabel;
                    button.replaceChildren(icon, label);
                }
            } else {
                button.textContent = optionLabel;
            }
            button.disabled = select.disabled;
            button.setAttribute("aria-disabled", String(select.disabled));
            wrapper.classList.toggle("disabled", select.disabled);
            menu.querySelectorAll("[role='option']").forEach(item => {
                item.classList.toggle(
                    "active",
                    item.dataset.value === select.value
                );
                item.disabled = select.disabled;
            });
        };

        const rebuildMenu = () => {
            menu.replaceChildren();

            Array.from(select.options).forEach(option => {
            const item = document.createElement("button");
            item.type = "button";
            item.className = "custom-select-option";
            item.textContent = option.textContent;
            item.dataset.value = option.value;
            item.setAttribute("role", "option");
            menu.appendChild(item);
            });
            syncButton();
        };

        select.dataset.customSelectInitialized = "true";
        select.hidden = true;
        select.parentNode.insertBefore(wrapper, select);
        wrapper.append(button, menu, select);
        select.addEventListener("change", syncButton);
        rebuildMenu();

        const observer = new MutationObserver(rebuildMenu);
        observer.observe(select, {
            attributes: true,
            attributeFilter: ["disabled"],
            childList: true
        });
    });

}

document.addEventListener("click", () => {
    document.querySelectorAll(".custom-select.show").forEach(wrapper => {
        closeCustomSelect(wrapper);
    });
});

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeCustomSelects, { once: true });
} else {
    initializeCustomSelects();
}

const customSelectObserver = new MutationObserver(initializeCustomSelects);
customSelectObserver.observe(document.body, { childList: true, subtree: true });

if (pageContent) {
    pageContent.classList.add("page-transition");
}

function registerPageLoadTask(task) {
    if (task && typeof task.then === "function") {
        pageLoadTasks.push(Promise.resolve(task));
    }
}

window.registerAppPageLoadTask = registerPageLoadTask;

if (window.appInitialPageReady) {
    registerPageLoadTask(window.appInitialPageReady);
}

function beginPageLoading() {
    document.body.classList.add("app-page-loading");
}

async function waitForPageLoadTasks(tasks) {
    let completed = 0;
    while (completed < tasks.length) {
        const batch = tasks.slice(completed);
        completed = tasks.length;
        const results = await Promise.allSettled(batch);
        results.forEach(result => {
            if (result.status === "rejected") {
                console.error("Page initialization failed:", result.reason);
            }
        });
    }
}

function waitForStylesheets() {
    const stylesheets = [...document.querySelectorAll('link[rel="stylesheet"]')]
        .filter(stylesheet => !stylesheet.disabled);

    return Promise.all(stylesheets.map(stylesheet => {
        if (stylesheet.sheet) {
            return Promise.resolve();
        }
        if (documentLoaded) {
            console.error(`Stylesheet unavailable after page load: ${stylesheet.href}`);
            return Promise.resolve();
        }

        return new Promise(resolve => {
            const finish = error => {
                stylesheet.removeEventListener("load", onLoad);
                stylesheet.removeEventListener("error", onError);
                if (error) {
                    console.error(`Stylesheet failed to load: ${stylesheet.href}`, error);
                }
                resolve();
            };
            const onLoad = () => finish();
            const onError = event => finish(event);

            stylesheet.addEventListener("load", onLoad, { once: true });
            stylesheet.addEventListener("error", onError, { once: true });
        });
    }));
}

async function finishPageLoading(initial = false, { animateDashboardCharts = true } = {}) {
    pageContent?.classList.add("is-ready");
    if (initial && pageContent) {
        pageContent.style.transition = "none";
        pageContent.classList.add("is-visible");
        document.body.classList.remove("app-page-loading");
        pageContent.offsetWidth;
        pageContent.style.removeProperty("transition");
        refreshBpaDashboardCharts(pageContent, { animate: animateDashboardCharts });
        document.dispatchEvent(new Event("app:initial-page-ready"));
        document.dispatchEvent(new Event("app:page-visible"));
        return;
    }

    document.body.classList.remove("app-page-loading");
    await nextFrame();
    pageContent?.classList.add("is-visible");
    refreshBpaDashboardCharts(pageContent, { animate: animateDashboardCharts });
    document.dispatchEvent(new Event("app:page-visible"));
}

function refreshBpaDashboardCharts(root = pageContent, { animate = false } = {}) {
    if (
        document.visibilityState === "hidden" ||
        appPathname(window.location.pathname) !== "/bpa/dashboard" ||
        !window.Chart
    ) {
        return;
    }

    window.requestAnimationFrame(() => {
        window.requestAnimationFrame(() => {
            root?.querySelectorAll("#unitChart, #statusChart").forEach(canvas => {
                const chart = window.Chart.getChart(canvas);
                if (!chart) return;

                const { width, height } = canvas.getBoundingClientRect();
                if (width <= 0 || height <= 0) return;

                chart.resize();
                if (animate) {
                    chart.reset();
                    chart.update();
                } else {
                    chart.update("none");
                }
            });
        });
    });
}

function destroyBpaDashboardCharts(root) {
    if (!window.Chart || !root) return;

    root.querySelectorAll("canvas").forEach(canvas => {
        window.Chart.getChart(canvas)?.destroy();
    });
}

document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") {
        refreshBpaDashboardCharts();
    }
});

async function revealInitialPage() {
    if (
        !pageContent ||
        !documentLoaded ||
        !layoutReady ||
        initialRevealStarted
    ) {
        return;
    }

    initialRevealStarted = true;
    await waitForPageLoadTasks(initialPageTasks);
    await waitForStylesheets();
    await document.fonts.ready;
    await nextFrame();
    await initializeBpaDashboardSwitcher();
    if (
        appPathname(window.location.pathname) === "/bpa/dashboard" &&
        typeof window.preloadUnitDashboardParticipantRows === "function"
    ) {
        const initialUnit = pageContent
            ?.querySelector(".bpa-dashboard-content, .dashboard-page")
            ?.dataset.dashboardUnit;
        if (initialUnit && initialUnit !== "UPP") {
            window.preloadUnitDashboardParticipantRows("UPP").catch(error => {
                console.warn("UPP participant preload failed:", error);
            });
        }
    }
    const bpaDashboardRoot = appPathname(window.location.pathname) === "/bpa/dashboard"
        ? pageContent.querySelector(".bpa-dashboard-content")
        : null;
    const isUppDashboard = pageContent
        ?.querySelector(".bpa-shell-page")
        ?.dataset.dashboardUnit === "UPP";
    if (bpaDashboardRoot) {
        const unit = bpaDashboardRoot.dataset.dashboardUnit;
        if (unit !== "BPA" && unit !== "UPP") {
            animateBpaDashboardParticipantCards(bpaDashboardRoot, {
                includeDashboardCards: true
            });
            animateBpaDashboardEntry(bpaDashboardRoot, {
                includeSelector: false,
                includeDashboardCards: false
            });
        } else {
            animateBpaDashboardEntry(bpaDashboardRoot);
        }
    } else if (!isUppDashboard) {
        animatePageEntry(pageContent);
    }
    await finishPageLoading(true);
}

function wait(milliseconds) {
    return new Promise(resolve => window.setTimeout(resolve, milliseconds));
}

function nextFrame() {
    if (document.visibilityState === "hidden") {
        return Promise.resolve();
    }

    return new Promise(resolve => window.requestAnimationFrame(() => resolve()));
}

async function replacePageContent(update) {
    if (!pageContent) {
        update();
        return;
    }

    if (pageContent.classList.contains("is-visible")) {
        update();
        return;
    }

    pageContent.classList.remove("is-ready");
    pageContent.classList.remove("is-visible");
    update();
    pageContent.offsetWidth;
    await nextFrame();
}

async function revealPageContent() {
    if (!pageContent) {
        return;
    }

    pageContent.offsetWidth;
    await nextFrame();
    pageContent.classList.add("is-visible");
    await wait(220);
}

function updateActiveNavigation(pathname) {
    pathname = appPathname(pathname);
    document.querySelectorAll("#sidebar .nav-item").forEach(item => {
        const page =
            pathname === "/"
                ? "dashboard"
                : pathname === "/muat-naik"
                    ? "muat-naik"
                    : pathname === "/peserta-program"
                        ? "peserta-program"
                        : pathname.startsWith("/set-data") ||
                            pathname === "/penerima-peserta" ||
                            pathname === "/penerima-bantuan"
                            ? "penerima-bantuan"
                            : pathname === "/aktiviti-pengguna"
                                ? "user"
                                : "";

        item.classList.toggle(
            "active",
            item.dataset.page === page
        );
    });

    if (pathname.startsWith("/bpa/")) {
        document.querySelectorAll("#sidebar .nav-item[data-page^='bpa-']").forEach(item => {
            const itemPathname = appPathname(new URL(item.href, window.location.href).pathname);
            item.classList.toggle("active", itemPathname === pathname);
        });
    }
}

function removeBpaPageStyles() {
    document.querySelectorAll("style[data-bpa-page-style]").forEach(style => style.remove());
}

function installBpaPageStyles(parsedPage) {
    removeBpaPageStyles();
    parsedPage.querySelectorAll("head style[data-bpa-page-style]").forEach(style => {
        document.head.append(style.cloneNode(true));
    });
}

function installBpaModalPageStyles(parsedPage, backgroundStyles) {
    installBpaPageStyles(parsedPage);
    const installedStyles = new Set(
        [...document.querySelectorAll("style[data-bpa-page-style]")]
            .map(style => style.textContent)
    );
    backgroundStyles.forEach(style => {
        if (installedStyles.has(style.textContent)) return;
        installedStyles.add(style.textContent);
        document.head.append(style.cloneNode(true));
    });
}

async function executeBpaPageScripts(parsedPage, baseUrl) {
    const scripts = parsedPage.querySelectorAll("script[data-bpa-page-script]");
    if (appPathname(new URL(baseUrl, window.location.href).pathname) === "/bpa/dashboard") {
        bpaDashboardScripts = [...scripts]
            .filter(script => !script.src)
            .map(script => script.cloneNode(true));
    }

    for (const script of scripts) {
        if (script.src) {
            const source = new URL(script.getAttribute("src"), baseUrl).href;
            const existing = [...document.querySelectorAll("script[data-bpa-library]")]
                .some(loadedScript => loadedScript.src === source);
            if (existing) continue;

            await new Promise((resolve, reject) => {
                const loadedScript = document.createElement("script");
                loadedScript.src = source;
                loadedScript.async = false;
                loadedScript.dataset.bpaLibrary = "true";
                loadedScript.addEventListener("load", resolve, { once: true });
                loadedScript.addEventListener("error", () => {
                    reject(new Error(`Could not load BPA script: ${source}`));
                }, { once: true });
                document.head.append(loadedScript);
            });
            continue;
        }

    }
    executeBpaInlineScripts(scripts);
}

function executeBpaInlineScripts(scripts) {
    for (const script of scripts) {
        if (script.src || !script.matches("script[data-bpa-page-script]")) continue;
        const declarations = [...script.textContent.matchAll(/\bfunction\s+([A-Za-z_$][\w$]*)\s*\(/g)]
            .map(match => match[1]);
        const exports = declarations.length
            ? `\nreturn {${[...new Set(declarations)]
                .map(name => `${JSON.stringify(name)}: typeof ${name} === "undefined" ? undefined : ${name}`)
                .join(",")}};`
            : "";
        const pageFunctions = new Function(`${script.textContent}${exports}`)();
        if (pageFunctions) {
            Object.entries(pageFunctions).forEach(([name, value]) => {
                if (typeof value === "function") window[name] = value;
            });
        }
    }
}

const bpaDashboardCards = [
    { id: "BPA", label: "BPA", detail: "Bahagian Pembangunan Asnaf", icon: "bi-diagram-3", color: "red" },
    {
        id: "UPP",
        label: "UPP",
        detail: "Unit Pentadbiran dan Permantauan",
        icon: "bi-clipboard2-check",
        color: "teal"
    },
    { id: "UPU", label: "UPU", detail: "Usahawan", icon: "bi-briefcase", color: "blue" },
    { id: "ULK", label: "ULK", detail: "Latihan Kerjaya", icon: "bi-mortarboard", color: "purple" },
    { id: "UAK", label: "UAK", detail: "Agama Islam", icon: "bi-book", color: "green" },
    { id: "UPA", label: "UPA", detail: "Agrotani", icon: "bi-tree", color: "yellow" }
];
const bpaProgramListCards = [
    { id: "BPA", label: "BPA", detail: "Bahagian Pembangunan Asnaf", icon: "bi-diagram-3", color: "red" },
    { id: "UPP", label: "UPP", detail: "Unit Pentadbiran dan Pemantauan", icon: "bi-clipboard2-check", color: "teal" },
    { id: "UPU", label: "UPU", detail: "Usahawan", icon: "bi-briefcase", color: "blue" },
    { id: "ULK", label: "ULK", detail: "Latihan Kerjaya", icon: "bi-mortarboard", color: "purple" },
    { id: "UAK", label: "UAK", detail: "Agama Islam", icon: "bi-book", color: "green" },
    { id: "UPA", label: "UPA", detail: "Agrotani", icon: "bi-tree", color: "yellow" }
];
let bpaDashboardCache = new Map();
let bpaDashboardStyles = [];
let bpaDashboardScripts = [];
let bpaUppAdditionalChartGridCache = null;

function clearBpaUppAdditionalChartGridCache() {
    if (!bpaUppAdditionalChartGridCache) return;
    bpaUppAdditionalChartGridCache.querySelectorAll("canvas").forEach(canvas => {
        window.Chart?.getChart(canvas)?.destroy();
    });
    bpaUppAdditionalChartGridCache = null;
}

function getBpaCardsForAccess(cards, permissionPrefix) {
    const permissions = window.appCurrentUser?.permissions || {};
    return cards.filter(card =>
        permissions[`${permissionPrefix}${card.id}`]?.access === true
    );
}

function formatProgramDateKey(dateKey) {
    if (!dateKey) return "";
    const [year, month, day] = dateKey.split("-");
    return `${day}/${month}/${year}`;
}

function parseProgramDateKey(dateKey) {
    if (!dateKey) return null;
    const [year, month, day] = dateKey.split("-").map(Number);
    if (!year || !month || !day) return null;
    return new Date(year, month - 1, day);
}

function updateProgramDateFilterButton(root, start, end) {
    const picker = root.querySelector("[data-program-date-filter]");
    const button = picker?.querySelector(".program-date-button");
    if (!button) return;
    button.title = "Pilih julat tarikh";
    button.setAttribute("aria-label", "Pilih julat tarikh");
    button.classList.toggle(
        "active",
        start !== picker.dataset.defaultStart || end !== picker.dataset.defaultEnd
    );
}

function renderProgramDateRange(picker) {
    const state = programDateRangeStates.get(picker);
    const calendar = unitProgramDatePickerMenus.get(picker) || picker;
    const monthLabel = calendar.querySelector("[data-program-calendar-month]");
    const daysContainer = calendar.querySelector("[data-program-calendar-days]");
    const preview = calendar.querySelector("[data-program-date-preview]");
    const applyButton = calendar.querySelector("[data-program-date-apply]");
    if (!state || !monthLabel || !daysContainer || !preview || !applyButton) return;

    const year = state.month.getFullYear();
    const month = state.month.getMonth();
    const monthNames = [
        "Januari", "Februari", "Mac", "April", "Mei", "Jun",
        "Julai", "Ogos", "September", "Oktober", "November", "Disember"
    ];
    monthLabel.textContent = `${monthNames[month]} ${year}`;

    const firstWeekday = (new Date(year, month, 1).getDay() + 6) % 7;
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const hasRange = Boolean(state.draftStart && state.draftEnd);
    const rangeStart = hasRange ? (state.draftStart < state.draftEnd ? state.draftStart : state.draftEnd) : "";
    const rangeEnd = hasRange ? (state.draftStart > state.draftEnd ? state.draftStart : state.draftEnd) : "";
    const today = new Date();
    const todayKey = [
        today.getFullYear(),
        String(today.getMonth() + 1).padStart(2, "0"),
        String(today.getDate()).padStart(2, "0")
    ].join("-");
    const buttons = [];

    for (let index = 0; index < firstWeekday; index += 1) {
        buttons.push('<span class="audit-calendar-empty" aria-hidden="true"></span>');
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
        const dateKey = [
            year,
            String(month + 1).padStart(2, "0"),
            String(day).padStart(2, "0")
        ].join("-");
        const classes = ["program-date-range-day"];
        if (hasRange && dateKey >= rangeStart && dateKey <= rangeEnd) classes.push("in-range");
        if (dateKey === state.draftStart) classes.push("range-start");
        if (dateKey === state.draftEnd) classes.push("range-end");
        if (dateKey === todayKey) classes.push("today");
        buttons.push(
            `<button type="button" class="${classes.join(" ")}" data-program-calendar-date="${dateKey}" aria-pressed="${dateKey === state.draftStart || dateKey === state.draftEnd}">${day}</button>`
        );
    }

    daysContainer.innerHTML = buttons.join("");
    preview.textContent = state.draftStart
        ? state.draftEnd
            ? `${formatProgramDateKey(state.draftStart)} hingga ${formatProgramDateKey(state.draftEnd)}`
            : formatProgramDateKey(state.draftStart)
        : "";
    applyButton.disabled = !hasRange;
}

function initializeProgramDateRangeFilters(root = document) {
    root.querySelectorAll("[data-program-date-filter]").forEach(picker => {
        if (programDateRangeStates.has(picker)) return;
        const form = picker.closest("form");
        const startInput = form?.querySelector("[data-program-date-start]");
        const endInput = form?.querySelector("[data-program-date-end]");
        const button = picker.querySelector(".program-date-button");
        if (!form || !startInput || !endInput || !button) return;

        const start = startInput.value;
        const end = endInput.value;
        const state = {
            month: parseProgramDateKey(start) || new Date(),
            draftStart: start,
            draftEnd: end
        };
        state.month.setDate(1);
        programDateRangeStates.set(picker, state);
        updateProgramDateFilterButton(root, start, end);
    });
}

function closeProgramDateRangePicker(picker) {
    const button = picker.querySelector(".program-date-button");
    const menu = picker.querySelector(".program-date-range-menu");
    menu?.classList.remove("show");
    button?.setAttribute("aria-expanded", "false");
}

function applyProgramDateRange(picker, start, end) {
    const form = picker.closest("form");
    const startInput = form?.querySelector("[data-program-date-start]");
    const endInput = form?.querySelector("[data-program-date-end]");
    const button = picker.querySelector(".program-date-button");
    if (!form || !startInput || !endInput || !button) return;

    startInput.value = start;
    endInput.value = end;
    updateProgramDateFilterButton(picker.closest(".bpa-shell-page") || document, start, end);
    closeProgramDateRangePicker(picker);
    form.requestSubmit();
}

document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const picker = event.target.closest("[data-program-date-filter]");
    if (!picker) {
        document.querySelectorAll("[data-program-date-filter] .program-date-range-menu.show")
            .forEach(menu => closeProgramDateRangePicker(menu.closest("[data-program-date-filter]")));
        return;
    }

    event.stopImmediatePropagation();
    const state = programDateRangeStates.get(picker);
    if (!state) return;
    const button = event.target.closest(".program-date-button");
    const menu = picker.querySelector(".program-date-range-menu");
    if (button) {
        event.preventDefault();
        const opening = !menu.classList.contains("show");
        document.querySelectorAll("[data-program-date-filter] .program-date-range-menu.show")
            .forEach(openMenu => closeProgramDateRangePicker(openMenu.closest("[data-program-date-filter]")));
        menu.classList.toggle("show", opening);
        button.setAttribute("aria-expanded", String(opening));
        if (opening) {
            state.draftStart = picker.closest("form").querySelector("[data-program-date-start]").value;
            state.draftEnd = picker.closest("form").querySelector("[data-program-date-end]").value;
            state.month = parseProgramDateKey(state.draftStart) || new Date();
            state.month.setDate(1);
            renderProgramDateRange(picker);
        }
        return;
    }

    const monthButton = event.target.closest("[data-program-month-offset]");
    if (monthButton) {
        state.month.setMonth(state.month.getMonth() + Number(monthButton.dataset.programMonthOffset));
        renderProgramDateRange(picker);
        return;
    }

    const dayButton = event.target.closest("[data-program-calendar-date]");
    if (dayButton) {
        const selectedDate = dayButton.dataset.programCalendarDate;
        if (!state.draftStart || state.draftEnd) {
            state.draftStart = selectedDate;
            state.draftEnd = "";
        } else if (selectedDate < state.draftStart) {
            state.draftEnd = state.draftStart;
            state.draftStart = selectedDate;
        } else {
            state.draftEnd = selectedDate;
        }
        renderProgramDateRange(picker);
        return;
    }

    if (event.target.closest("[data-program-date-apply]")) {
        if (state.draftStart && state.draftEnd) {
            applyProgramDateRange(picker, state.draftStart, state.draftEnd);
        }
        return;
    }

    if (event.target.closest("[data-program-date-clear]")) {
        applyProgramDateRange(picker, picker.dataset.defaultStart, picker.dataset.defaultEnd);
    }
});

document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    document.querySelectorAll("[data-program-date-filter]").forEach(picker => {
        if (!picker.contains(event.target)) closeProgramDateRangePicker(picker);
    });
});

document.addEventListener("input", event => {
    const search = event.target instanceof Element
        ? event.target.closest("[data-program-filter-form] input[name='q'], [data-unit-program-filter-form] input[name='q']")
        : null;
    if (!search) return;
    programFilterController?.abort();
    if (search.form?.isConnected) search.form.requestSubmit();
});

document.addEventListener("change", event => {
    const control = event.target instanceof Element
        ? event.target.closest("[data-program-filter-form] select, [data-unit-program-filter-form] select")
        : null;
    if (!control || control.form?.dataset.programResetting === "true") return;
    programFilterController?.abort();
    control.form?.requestSubmit();
});

function getProgramReportValue(row, key) {
    const value = Number.parseFloat(row.dataset[key] || "0");
    return Number.isFinite(value) ? value : 0;
}

function updateProgramReportSummary(table) {
    const rows = [...table.querySelectorAll("tbody tr[data-program-row]")];
    const selectedRows = rows.filter(row => row.classList.contains("is-selected"));
    const summaryRows = selectedRows.length ? selectedRows : rows;
    const totals = summaryRows.reduce((summary, row) => {
        summary.participants += getProgramReportValue(row, "programParticipants");
        summary.allocation += getProgramReportValue(row, "programAllocation");
        summary.spending += getProgramReportValue(row, "programSpending");
        summary.wakalah += getProgramReportValue(row, "programWakalah");
        return summary;
    }, {
        programs: summaryRows.length,
        participants: 0,
        allocation: 0,
        spending: 0,
        wakalah: 0
    });

    const summary = table.closest("[data-program-results]");
    if (!summary) return;

    const countFormatter = new Intl.NumberFormat("en-US", {
        maximumFractionDigits: 0
    });
    const moneyFormatter = new Intl.NumberFormat("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });
    const values = {
        programs: countFormatter.format(totals.programs),
        participants: countFormatter.format(totals.participants),
        allocation: `RM ${moneyFormatter.format(totals.allocation)}`,
        spending: `RM ${moneyFormatter.format(totals.spending)}`,
        wakalah: `RM ${moneyFormatter.format(totals.wakalah)}`
    };

    summary.querySelectorAll("[data-program-summary]").forEach(cardValue => {
        const key = cardValue.dataset.programSummary;
        if (Object.hasOwn(values, key)) {
            cardValue.textContent = values[key];
        }
    });
}

function toggleProgramReportRow(row) {
    const table = row.closest("table.table-report");
    if (!table) return;

    const isSelected = !row.classList.contains("is-selected");
    row.classList.toggle("is-selected", isSelected);
    row.setAttribute("aria-selected", String(isSelected));
    updateProgramReportSummary(table);
}

document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const row = event.target.closest("tr[data-program-row]");
    if (!row || event.target.closest("a, button, input, select, textarea")) return;
    toggleProgramReportRow(row);
});

document.addEventListener("keydown", event => {
    if (!(event.target instanceof Element)) return;
    const row = event.target.closest("tr[data-program-row]");
    if (
        !row ||
        event.target !== row ||
        (event.key !== "Enter" && event.key !== " ")
    ) {
        return;
    }
    event.preventDefault();
    toggleProgramReportRow(row);
});

document.addEventListener("change", event => {
    if (
        event.target instanceof HTMLSelectElement &&
        event.target.id === "participantYearSelect"
    ) {
        if (event.detail?.source) return;
        const root = event.target.closest(".bpa-shell-page");
        if (root?.dataset.dashboardUnit !== "UPP") return;

        const requestedYear = event.target.value || "semua";
        syncUppDashboardYearControls(root, requestedYear);
        window.updateBpaDashboardYear?.(requestedYear);
        return;
    }

    const control = event.target instanceof Element
        ? event.target.closest("#bpa-dashboard-year, #bpa-unit-dashboard-year")
        : null;
    if (!control) return;

    const requestedYear = control.value;
    const usesUlkParticipantStartYear =
        control.dataset.dashboardYearMode === "participants" &&
        control.dataset.dashboardYearUnit === "ULK";
    if (requestedYear === "semua") {
        if (usesUlkParticipantStartYear) {
            control.dataset.participantYear = requestedYear;
            bpaParticipantDashboardYear = requestedYear;
            window.updateUnitDashboardParticipantYear?.("ULK", requestedYear);
            return;
        }
        control.dataset.participantYear = requestedYear;
        control.dataset.programYear = requestedYear;
        bpaParticipantDashboardYear = requestedYear;
        bpaDashboardProgramYear = requestedYear;
        const root = control.closest(".bpa-shell-page");
        if (root?.dataset.dashboardUnit === "UPP") {
            syncUppDashboardYearControls(root, requestedYear, true);
        }
        window.updateBpaDashboardYear?.(requestedYear);
        return;
    }

    const requestedYearNumber = Number(requestedYear);
    if (!Number.isFinite(requestedYearNumber) || requestedYearNumber <= 0) return;

    const availableYears = (() => {
        try {
            return JSON.parse(control.dataset.availableYears || "[]");
        } catch {
            return [];
        }
    })();
    if (availableYears.length && !availableYears.includes(requestedYearNumber)) return;

    if (usesUlkParticipantStartYear) {
        control.dataset.participantYear = requestedYear;
        bpaParticipantDashboardYear = requestedYear;
        window.updateUnitDashboardParticipantYear?.("ULK", requestedYear);
        return;
    }

    if (control.dataset.dashboardYearMode === "participants") {
        control.dataset.participantYear = requestedYear;
        bpaParticipantDashboardYear = requestedYear;
        control.dataset.programYear = requestedYear;
        bpaDashboardProgramYear = requestedYear;
        const root = control.closest(".bpa-shell-page");
        if (root?.dataset.dashboardUnit === "UPP") {
            syncUppDashboardYearControls(root, requestedYear, true);
        }
        window.updateBpaDashboardYear?.(requestedYear);
        return;
    }

    control.dataset.programYear = requestedYear;
    bpaDashboardProgramYear = requestedYear;
    const root = control.closest(".bpa-shell-page");
    if (root?.dataset.dashboardUnit === "UPP") {
        syncUppDashboardYearControls(root, requestedYear, true);
    }
    window.updateBpaDashboardYear?.(requestedYear);
});

function initializeBpaProgramListSwitcher() {
    if (appPathname(window.location.pathname) !== "/bpa/laporan/program_list") return;
    const root = pageContent?.querySelector(".bpa-shell-page");
    if (!root || root.dataset.programListSwitcherReady === "true" || !window.appCurrentUser) return;

    root.dataset.programListSwitcherReady = "true";
    initializeProgramDateRangeFilters(root);
    const unitDescriptions = JSON.parse(root.dataset.unitDescriptions || "{}");
    bpaProgramListCards.forEach(card => {
        if (unitDescriptions[card.id]) {
            card.detail = unitDescriptions[card.id];
        }
    });
    const allowedCards = getBpaCardsForAccess(bpaProgramListCards, "bpaPrograms");
    const initialUnit = root.dataset.programListInitialUnit || allowedCards[0]?.id || "BPA";
    const selector = document.createElement("section");
    selector.className = "bpa-dashboard-selector bpa-program-list-selector";
    selector.setAttribute("aria-label", "Pilih senarai program");
    selector.innerHTML = allowedCards.map(card => `
        <button type="button" class="bpa-dashboard-card bpa-dashboard-card--${card.color}"
            data-bpa-program-list-unit="${card.id}" aria-pressed="${card.id === initialUnit}">
            <span class="bpa-dashboard-card__accent" aria-hidden="true"></span>
            <span class="bpa-dashboard-card__copy">
                <strong>${card.label}</strong>
                <small>${card.detail}</small>
            </span>
            <i class="bi ${card.icon}" aria-hidden="true"></i>
        </button>
    `).join("").trim();
    selector.dataset.activeUnit = initialUnit;
    selector.hidden = allowedCards.length <= 1;
    root.before(selector);

    if (initialUnit !== "BPA") root.dataset.programListUnit = initialUnit;
}

async function loadBpaProgramList(unit, parameters, request = {}) {
    const url = new URL(window.appUrl("/bpa/laporan/program_list"), window.location.origin);
    parameters.forEach((value, key) => {
        if (key !== "unit") url.searchParams.append(key, value);
    });
    if (unit !== "BPA") url.searchParams.set("unit", unit);

    const headers = { "X-BPA-PROGRAM-LIST-UNIT": unit };
    const response = await fetch(url.href, {
        method: request.method || "GET",
        headers,
        body: request.body,
        signal: request.signal
    });
    if (!response.ok) {
        throw new Error(`Senarai program ${unit} tidak dapat dimuatkan (HTTP ${response.status}).`);
    }

    const parsedPage = new DOMParser().parseFromString(await response.text(), "text/html");
    const list = parsedPage.querySelector("main.main-content .bpa-shell-page");
    if (!list) {
        throw new Error(`Kandungan senarai program ${unit} tiada dalam respons.`);
    }

    return {
        markup: list.innerHTML,
        styles: [...parsedPage.querySelectorAll("head style[data-bpa-page-style]")]
            .map(style => style.cloneNode(true)),
        scripts: [...parsedPage.querySelectorAll("script[data-bpa-page-script]")]
            .filter(script => !script.src)
            .map(script => script.cloneNode(true)),
        url: response.url
    };
}

function updateBpaProgramListResults(root, markup) {
    const incoming = document.createElement("div");
    incoming.innerHTML = markup;
    const currentTitle =
        root.querySelector(".program-page-header h4") ||
        root.querySelector("h4.fw-bold.mb-0");
    const incomingTitle =
        incoming.querySelector(".program-page-header h4") ||
        incoming.querySelector("h4.fw-bold.mb-0");
    if (currentTitle && incomingTitle && currentTitle.textContent !== incomingTitle.textContent) {
        currentTitle.textContent = incomingTitle.textContent;
        currentTitle.classList.remove("program-title-change-enter");
        void currentTitle.offsetWidth;
        currentTitle.classList.add("program-title-change-enter");
        const finishTitleTransition = event => {
            if (event.target !== currentTitle) return;
            currentTitle.classList.remove("program-title-change-enter");
            currentTitle.removeEventListener("animationend", finishTitleTransition);
        };
        currentTitle.removeEventListener("animationend", finishTitleTransition);
        currentTitle.addEventListener("animationend", finishTitleTransition);
    }

    const currentResults = root.querySelector("[data-program-results]");
    if (currentResults) {
        const incomingResults = incoming.querySelector("[data-program-results]");
        if (!incomingResults) {
            throw new Error("Ringkasan dan jadual program tiada dalam respons.");
        }
        const currentSummaryCards = [...currentResults.querySelectorAll(".summary-number")];
        const incomingSummaryCards = [...incomingResults.querySelectorAll(".summary-number")];
        if (currentSummaryCards.length !== incomingSummaryCards.length) {
            throw new Error("Ringkasan program tidak sepadan dengan respons.");
        }
        currentSummaryCards.forEach((value, index) => {
            value.textContent = incomingSummaryCards[index].textContent;
        });

        const currentReport = currentResults.querySelector(".program-report-card");
        const incomingReport = incomingResults.querySelector(".program-report-card");
        if (!currentReport || !incomingReport) {
            throw new Error("Jadual program tiada dalam respons.");
        }
        currentReport.replaceChildren(...incomingReport.childNodes);
    } else {
        const currentSummaryCards = [...root.querySelectorAll(".summary-number")];
        const incomingSummaryCards = [...incoming.querySelectorAll(".summary-number")];
        if (currentSummaryCards.length !== incomingSummaryCards.length) {
            throw new Error("Ringkasan program tidak sepadan dengan respons.");
        }
        currentSummaryCards.forEach((value, index) => {
            value.textContent = incomingSummaryCards[index].textContent;
        });

        const currentTable = root.querySelector("table");
        const incomingTable = incoming.querySelector("table");
        const currentTableCard = currentTable?.closest(".card, .content-card");
        const incomingTableCard = incomingTable?.closest(".card, .content-card");
        if (!currentTableCard || !incomingTableCard) {
            throw new Error("Jadual program tidak dapat dikemas kini.");
        }
        currentTableCard.replaceWith(incomingTableCard);
    }

    animateBpaDashboardKpiNumbers(root, ".summary-number");

    const currentError = root.querySelector(".alert.alert-danger.no-print");
    const incomingError = incoming.querySelector(".alert.alert-danger.no-print");
    if (currentError && incomingError) {
        currentError.replaceWith(incomingError);
    } else if (currentError) {
        currentError.remove();
    } else if (incomingError) {
        const filterCard = root.querySelector(".program-filter-card");
        if (filterCard) filterCard.before(incomingError);
    }

    const incomingExportLinks = [...incoming.querySelectorAll('a[href*="program_export"]')];
    root.querySelectorAll('a[href*="program_export"]').forEach(link => {
        const pathname = new URL(link.href, window.location.origin).pathname;
        const incomingLink = incomingExportLinks.find(candidate =>
            new URL(candidate.href, window.location.origin).pathname === pathname
        );
        if (incomingLink) link.href = incomingLink.href;
    });
}

function replaceBpaProgramListMarkup(root, markup) {
    const incoming = document.createElement("div");
    incoming.innerHTML = markup;

    const currentFilterCard = root.querySelector(".program-filter-card");
    const incomingFilterCard = incoming.querySelector(".program-filter-card");
    const currentHeading = currentFilterCard?.querySelector(".program-filter-heading");
    const incomingHeading = incomingFilterCard?.querySelector(".program-filter-heading");
    const currentHeadingTitle = currentHeading?.querySelector("h5");
    const incomingHeadingTitle = incomingHeading?.querySelector("h5");
    const currentHeadingDescription = currentHeading?.querySelector("p");
    const incomingHeadingDescription = incomingHeading?.querySelector("p");
    const currentForm = currentFilterCard?.querySelector(".program-filter-form");
    const incomingForm = incomingFilterCard?.querySelector(".program-filter-form");
    const currentSearch = currentForm?.querySelector(".program-search-box input");
    const incomingSearch = incomingForm?.querySelector(".program-search-box input");
    const currentGroup = currentForm?.querySelector(".program-filter-group");
    const incomingGroup = incomingForm?.querySelector(".program-filter-group");
    if (
        !currentFilterCard || !incomingFilterCard ||
        !currentHeadingTitle || !incomingHeadingTitle ||
        !currentHeadingDescription || !incomingHeadingDescription ||
        !currentForm || !incomingForm || !currentSearch || !incomingSearch ||
        !currentGroup || !incomingGroup
    ) {
        throw new Error("Kad carian program tiada dalam respons.");
    }

    currentHeadingTitle.textContent = incomingHeadingTitle.textContent;
    currentHeadingDescription.textContent = incomingHeadingDescription.textContent;

    [...currentForm.attributes].forEach(attribute => {
        currentForm.removeAttribute(attribute.name);
    });
    [...incomingForm.attributes].forEach(attribute => {
        currentForm.setAttribute(attribute.name, attribute.value);
    });

    currentForm.querySelectorAll('input[type="hidden"]').forEach(input => input.remove());
    [...incomingForm.querySelectorAll('input[type="hidden"]')].forEach(input => {
        currentForm.insertBefore(input.cloneNode(true), currentForm.firstChild);
    });
    currentSearch.value = incomingSearch.value;
    currentSearch.placeholder = incomingSearch.placeholder;
    currentSearch.setAttribute("aria-label", incomingSearch.getAttribute("aria-label") || "");
    currentGroup.replaceWith(incomingGroup.cloneNode(true));
    incomingFilterCard.replaceWith(currentFilterCard);

    root.replaceChildren(...incoming.childNodes);
}

function animateBpaProgramListElement(
    element,
    className,
    delay = 0,
    { immediate = false } = {}
) {
    if (!element) return;

    if (typeof element.animate === "function") {
        const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const startAnimation = () => {
            if (!element.isConnected) return;

            const animation = element.animate(
                [
                    { opacity: 0, transform: `translateY(${reducedMotion ? 6 : 16}px)` },
                    { opacity: 1, transform: "translateY(0)" }
                ],
                {
                    duration: reducedMotion ? 180 : 350,
                    delay,
                    easing: "cubic-bezier(.2, .75, .25, 1)",
                    fill: "both"
                }
            );
            animation.onfinish = () => animation.cancel();
        };
        if (immediate) {
            startAnimation();
        } else {
            window.requestAnimationFrame(() => {
                window.requestAnimationFrame(startAnimation);
            });
        }
        return;
    }

    element.classList.remove(className);
    element.style.setProperty("--bpa-dashboard-toolbar-enter-delay", `${delay}ms`);
    void element.offsetWidth;
    element.classList.add(className);
    const finishAnimation = event => {
        if (event.target !== element) return;
        element.classList.remove(className);
        element.style.removeProperty("--bpa-dashboard-toolbar-enter-delay");
        element.removeEventListener("animationend", finishAnimation);
    };
    element.addEventListener("animationend", finishAnimation);
}

function animateChangedBpaProgramListText(root, previousRoot, selector, className, delay = 0) {
    const currentElements = [...root.querySelectorAll(selector)];
    const previousElements = [...previousRoot.querySelectorAll(selector)];

    currentElements.forEach((element, index) => {
        const previousText = previousElements[index]?.textContent.replace(/\s+/g, " ").trim();
        const currentText = element.textContent.replace(/\s+/g, " ").trim();
        if (previousText !== undefined && currentText !== previousText) {
            animateBpaProgramListElement(element, className, delay);
        }
    });
}

function animateBpaProgramListTransition(root, previousRoot) {
    root.dataset.programListView = "true";
    const unitChanged =
        root.dataset.programListUnit !== previousRoot.dataset.programListUnit;
    const container = root.querySelector(":scope > .container, :scope > .container-fluid");
    const previousContainer = previousRoot.querySelector(":scope > .container, :scope > .container-fluid");
    const titleCardSelector =
        ":scope > .program-page-header, :scope > .d-flex.justify-content-between.align-items-center.mb-3";
    const titleCard = container?.querySelector(titleCardSelector);
    const previousTitleCard = previousContainer?.querySelector(titleCardSelector);
    const titleText = titleCard?.firstElementChild;
    const previousTitleText = previousTitleCard?.firstElementChild;
    if (
        titleText &&
        previousTitleText?.textContent.replace(/\s+/g, " ").trim() !==
            titleText.textContent.replace(/\s+/g, " ").trim()
    ) {
        animateBpaProgramListElement(titleText, "bpa-dashboard-title-enter");
    }

    animateChangedBpaProgramListText(
        root,
        previousRoot,
        ".program-page-actions > *, .budget-page-actions > *",
        "bpa-dashboard-toolbar-control-enter"
    );

    animateChangedBpaProgramListText(
        root,
        previousRoot,
        ".program-filter-heading > *, .sku-filter-heading > *",
        "bpa-dashboard-content-enter",
        70
    );

    const searchInputSelector = ".program-filter-card .program-search-box input";
    const currentSearchInputs = [...root.querySelectorAll(searchInputSelector)];
    const previousSearchInputs = [...previousRoot.querySelectorAll(searchInputSelector)];
    currentSearchInputs.forEach((input, index) => {
        if (input.placeholder !== previousSearchInputs[index]?.placeholder) {
            animateBpaProgramListElement(input, "bpa-dashboard-content-enter", 70);
        }
    });

    const filterGroup = root.querySelector(".program-filter-group");
    const previousFilterGroup = previousRoot.querySelector(".program-filter-group");
    const switchingBetweenUnits =
        root.dataset.programListUnit !== undefined &&
        previousRoot.dataset.programListUnit !== undefined;
    if (filterGroup && previousFilterGroup && !switchingBetweenUnits) {
        filterGroup.querySelectorAll(
            ".custom-select-button, .program-date-button"
        ).forEach((button, index) => {
            animateBpaProgramListElement(
                button,
                "bpa-dashboard-toolbar-control-enter",
                40 + index * 55
            );
        });
    }

    const sections = [
        unitChanged ? null : root.querySelector(".program-summary-cards"),
        unitChanged
            ? null
            : root.querySelector("[data-program-results] > .row.g-3.mb-3.no-print"),
        root.querySelector(".program-report-card") || container?.querySelector(":scope > .card:last-child")
    ].filter(Boolean);

    if (unitChanged) {
        const summaryCards = root.querySelector(".program-summary-cards") ||
            root.querySelector("[data-program-results] > .row.g-3.mb-3.no-print");
        if (summaryCards) {
            const previousSummaryCards = previousRoot.querySelector(".program-summary-cards") ||
                previousRoot.querySelector("[data-program-results] > .row.g-3.mb-3.no-print");
            const previousNumbers = previousSummaryCards
                ? [...previousSummaryCards.querySelectorAll(".summary-number")]
                    .map(value => value.textContent)
                : undefined;
            animateBpaDashboardKpiNumbers(
                summaryCards,
                ".summary-number",
                undefined,
                previousNumbers,
                { smoothMissingValues: true }
            );
        }
    }

    sections.forEach((section, index) => {
        animateBpaProgramListElement(section, "bpa-dashboard-content-enter", 80 + index * 45);
    });
}

async function selectBpaProgramList(unit, selector, root, parameters = new URLSearchParams(), request = {}) {
    const card = bpaProgramListCards.find(item => item.id === unit);
    if (!card || !selector.isConnected || !root.isConnected) return;

    if (!request.preserveLayout) {
        programFilterController?.abort();
        programFilterController = null;
    }

    selector.dataset.activeUnit = unit;
    if (!request.preserveLayout) {
        selector.querySelectorAll("[data-bpa-program-list-unit]").forEach(button => {
            button.setAttribute("aria-pressed", String(button.dataset.bpaProgramListUnit === unit));
            button.disabled = true;
        });
    }

    try {
        const result = await loadBpaProgramList(unit, parameters, request);
        if (request.preserveLayout) {
            updateBpaProgramListResults(root, result.markup);
        } else {
            const previousRoot = document.createElement("div");
            previousRoot.innerHTML = root.innerHTML;
            if (root.dataset.programListUnit !== undefined) {
                previousRoot.dataset.programListUnit = root.dataset.programListUnit;
            }
            removeBpaPageStyles();
            result.styles.forEach(style => document.head.append(style.cloneNode(true)));
            replaceBpaProgramListMarkup(root, result.markup);
            initializeProgramDateRangeFilters(root);
            if (unit === "BPA") {
                delete root.dataset.programListUnit;
            } else {
                root.dataset.programListUnit = unit;
            }
            if (result.scripts.length) executeBpaInlineScripts(result.scripts);
            initializeCustomSelects();
            animateBpaProgramListTransition(root, previousRoot);
        }

        const currentUrl = new URL(window.location.href);
        currentUrl.pathname = window.appUrl("/bpa/laporan/program_list");
        currentUrl.search = "";
        parameters.forEach((value, key) => currentUrl.searchParams.append(key, value));
        if (unit !== "BPA") currentUrl.searchParams.set("unit", unit);
        window.history.replaceState({}, "", currentUrl.href);
    } finally {
        if (!request.preserveLayout) {
            selector.querySelectorAll("[data-bpa-program-list-unit]").forEach(button => {
                button.disabled = false;
            });
        }
    }
}

function initializeBpaDashboardSwitcher() {
    if (appPathname(window.location.pathname) !== "/bpa/dashboard") return Promise.resolve();
    const root = pageContent?.querySelector(".bpa-shell-page");
    if (!root || !window.appCurrentUser) return Promise.resolve();
    if (root.dataset.dashboardSwitcherReady === "true") {
        return root.bpaDashboardInitialLoadPromise || Promise.resolve();
    }

    bpaDashboardActivePage = "program";
    bpaParticipantDashboardYear = "";
    root.dataset.dashboardSwitcherReady = "true";
    root.addEventListener("click", event => {
        const target = event.target instanceof Element ? event.target : null;
        if (!target) return;

        const button = target.closest("[data-bpa-unit-dashboard-view]");
        if (!button || !root.contains(button)) return;

        const page = button.dataset.bpaUnitDashboardView;
        if (page) {
            const animateParticipantCharts =
                page === "peserta" && root.dataset.dashboardUnit !== "UPP";
            setBpaUnitDashboardPage(root, page, true, animateParticipantCharts);
            if (page === "peserta" && root.dataset.dashboardUnit === "UPP") {
                ensureUppDashboardData(root, "participants");
            }
            if (page === "program" && root.dataset.dashboardUnit === "UPP") {
                ensureUppProgramContent(root);
            }
        }
    });
    const allowedCards = getBpaCardsForAccess(bpaDashboardCards, "bpaDashboard");
    const initialUnit = root.dataset.dashboardInitialUnit || allowedCards[0]?.id || "BPA";
    const initialDashboardTitle = `Dashboard ${initialUnit}`;
    const pageTitle = document.getElementById("pageTitle");
    if (pageTitle) {
        window.typeHeaderTitle(pageTitle, initialDashboardTitle.toUpperCase());
    }
    document.title = initialDashboardTitle;
    bpaDashboardActivePage = initialUnit === "BPA" ? "program" : "peserta";
    root.dataset.dashboardUnit = initialUnit === "UPP" ? "BPA" : initialUnit;
    if (initialUnit === "UPP") {
        root.classList.remove("dashboard-data-pending");
        root.classList.add("bpa-upp-dashboard-preloading");
        root.querySelector("#statsSection")?.setAttribute("hidden", "");
        root.querySelector("#chartsSection")?.setAttribute("hidden", "");
    }
    const unitDescriptions = JSON.parse(root.dataset.unitDescriptions || "{}");
    bpaDashboardCards.forEach(card => {
        if (unitDescriptions[card.id]) {
            card.detail = unitDescriptions[card.id];
        }
    });
    bpaDashboardStyles = [...document.querySelectorAll("style[data-bpa-page-style]")]
        .map(style => style.cloneNode(true));
    const inlineDashboardScripts = [...document.querySelectorAll("script[data-bpa-page-script]")]
        .filter(script => !script.src);
    bpaDashboardScripts = inlineDashboardScripts.map(script => script.cloneNode(true));
    const initialUrl = new URL(window.location.href);
    const initialYear = root.querySelector(
        "#bpa-unit-dashboard-year, #bpa-dashboard-year"
    )?.value
        || initialUrl.searchParams.get("tahun")
        || String(new Date().getFullYear());
    bpaDashboardProgramYear = initialYear;
    if (initialUrl.searchParams.has("tahun")) {
        initialUrl.searchParams.delete("tahun");
        window.history.replaceState(window.history.state, "", initialUrl.href);
    }
    bpaDashboardCache = new Map([[`${initialUnit === "UPP" ? "BPA" : initialUnit}:${initialYear}`, {
        markup: root.innerHTML,
        styles: bpaDashboardStyles,
        scripts: bpaDashboardScripts
    }]]);

    const toolbar = document.createElement("section");
    toolbar.className = "bpa-dashboard-selector bpa-dashboard-selector--units";
    toolbar.setAttribute("aria-label", "Pilih papan pemuka unit");
    toolbar.innerHTML = allowedCards.map(card => `
        <button type="button" class="bpa-dashboard-card bpa-dashboard-card--${card.color}"
            data-bpa-dashboard-unit="${card.id}" aria-pressed="${card.id === initialUnit}">
            <span class="bpa-dashboard-card__accent" aria-hidden="true"></span>
            <span class="bpa-dashboard-card__copy">
                <strong>${card.label}</strong>
                <small>${card.detail}</small>
            </span>
            <i class="bi ${card.icon}" aria-hidden="true"></i>
        </button>
    `).join("").trim();
    toolbar.querySelectorAll("[data-bpa-dashboard-unit]").forEach(button => {
        const card = allowedCards.find(item => item.id === button.dataset.bpaDashboardUnit);
        if (!card) return;
        button.title = card.detail;
        button.setAttribute("aria-label", `${card.label} - ${card.detail}`);
    });
    toolbar.hidden = allowedCards.length <= 1;
    root.before(toolbar);
    if (initialUnit === "UPP") {
        root.bpaDashboardInitialLoadPromise = selectBpaDashboard(initialUnit, toolbar, root).catch(error => {
            console.error("UPP dashboard load error:", error);
            showBpaDashboardError(root, error);
        });
        return root.bpaDashboardInitialLoadPromise;
    } else if (initialUnit !== "BPA") {
        root.bpaDashboardInitialLoadPromise = initializeBpaUnitParticipantCharts(
            root,
            initialUnit,
            initialYear,
            { animateEntry: false }
        );
        return root.bpaDashboardInitialLoadPromise;
    }
    return Promise.resolve();
}

function showBpaDashboardError(root, error) {
    root.innerHTML = "";
    const alert = document.createElement("div");
    alert.className = "alert alert-danger";
    alert.setAttribute("role", "alert");
    alert.textContent = error.message || "Papan pemuka unit tidak dapat dimuatkan.";
    root.append(alert);
}

let bpaDashboardActivePage = "program";
let bpaParticipantDashboardYear = "";
let bpaDashboardProgramYear = "";
const bpaUnitDashboardEntryAnimations = new WeakMap();
const bpaParticipantChartUnits = new Set(["UAK", "UPU", "UPA", "ULK"]);

function refreshBpaUnitDashboardYearSelect(select) {
    const wrapper = select.closest(".custom-select");
    const button = wrapper?.querySelector(".custom-select-button");
    const menu = wrapper?.querySelector(".custom-select-menu");
    if (!wrapper || !button || !menu) return;

    menu.replaceChildren(...Array.from(select.options, option => {
        const item = document.createElement("button");
        item.type = "button";
        item.className = "custom-select-option";
        item.textContent = option.textContent;
        item.dataset.value = option.value;
        item.setAttribute("role", "option");
        item.disabled = select.disabled;
        item.classList.toggle("active", option.value === select.value);
        return item;
    }));

    const option = select.options[select.selectedIndex];
    button.textContent = option?.value === "" && select.dataset.emptyLabel
        ? select.dataset.emptyLabel
        : option?.textContent.trim() || "";
    button.disabled = select.disabled;
    button.setAttribute("aria-disabled", String(select.disabled));
    wrapper.classList.toggle("disabled", select.disabled);
}

function setBpaUnitDashboardYearOptions(container, page) {
    if (container.dataset.dashboardUnit === "UPP") return;

    const select = container.querySelector("#bpa-unit-dashboard-year");
    if (!select) return;

    if (!select.dataset.programYearOptions) {
        const programOptions = [...select.options].map(option => ({
            value: option.value,
            label: option.textContent.trim()
        }));
        select.dataset.programYearOptions = JSON.stringify(programOptions);
        select.dataset.programYear = select.value;
        select.dataset.programYearAriaLabel =
            select.getAttribute("aria-label") || "Pilih tahun dashboard";
        select.dataset.programYearLabel =
            container.querySelector('label[for="bpa-unit-dashboard-year"]')?.textContent.trim()
            || "Tahun dashboard";
    }

    const label = container.querySelector('label[for="bpa-unit-dashboard-year"]');
    const unit = container.dataset.dashboardUnit;
    if (page === "peserta") {
        let participantYears = [];
        try {
            participantYears = JSON.parse(select.dataset.participantYears || "[]")
                .map(String);
        } catch (error) {
            console.error("Tahun peserta dashboard tidak sah:", error);
        }

        let programOptions = [];
        try {
            programOptions = JSON.parse(select.dataset.programYearOptions || "[]");
        } catch (error) {
            console.error("Tahun ringkasan dashboard tidak sah:", error);
        }
        const years = [...new Set(unit === "ULK"
            ? participantYears
            : [
                ...programOptions.map(option => String(option.value)),
                ...participantYears
            ])].filter(year =>
            /^\d{4}$/.test(year) &&
            Number(year) >= 2000 &&
            Number(year) <= 2100
        ).sort((a, b) => Number(b) - Number(a));
        const selectedYear = bpaParticipantDashboardYear === "semua"
            ? "semua"
            : years.includes(bpaParticipantDashboardYear)
            ? bpaParticipantDashboardYear
            : years.includes(select.dataset.programYear)
                ? select.dataset.programYear
                : years.find(year => Number(year) <= new Date().getFullYear())
                    || years[0]
                    || "";
        bpaParticipantDashboardYear = selectedYear;
        select.dataset.participantYear = selectedYear;
        select.dataset.dashboardYearMode = "participants";
        select.dataset.dashboardYearUnit = unit;
        select.dataset.availableYears = JSON.stringify(
            years.map(Number).filter(Number.isInteger)
        );
        select.dataset.currentYear = selectedYear;
        select.dataset.emptyLabel = years.length ? "" : "-";
        const yearOptions = [new Option("Semua", "semua")];
        yearOptions.push(...years.map(year => new Option(year, year)));
        if (!years.length) yearOptions.push(new Option("-", "", true, true));
        select.replaceChildren(...yearOptions);
        select.value = selectedYear;
        refreshBpaUnitDashboardYearSelect(select);
        select.setAttribute("aria-label", `Pilih tahun dashboard ${unit}`);
        if (label) label.textContent = `Tahun dashboard ${unit}`;
        return;
    }

    let programOptions = [];
    try {
        programOptions = JSON.parse(select.dataset.programYearOptions || "[]");
    } catch (error) {
        console.error("Tahun ringkasan dashboard tidak sah:", error);
    }

    const selectedYear = programOptions.some(option =>
        option.value === select.dataset.programYear
    )
        ? select.dataset.programYear
        : programOptions[0]?.value || "";
    select.dataset.dashboardYearMode = "program";
    select.dataset.dashboardYearUnit = unit;
    select.dataset.availableYears = JSON.stringify(
        programOptions.map(option => Number(option.value)).filter(Number.isInteger)
    );
    select.dataset.currentYear = selectedYear;
    delete select.dataset.emptyLabel;
    select.replaceChildren(...programOptions.map(option => new Option(option.label, option.value)));
    select.value = selectedYear;
    refreshBpaUnitDashboardYearSelect(select);
    select.setAttribute("aria-label", select.dataset.programYearAriaLabel);
    if (label) label.textContent = select.dataset.programYearLabel;
}

function animateBpaUnitDashboardPageEntry(
    container,
    page,
    { includeSwitcher = false, includePage = true } = {}
) {
    if (document.visibilityState === "hidden") return;

    const activePage = container.querySelector(
        `[data-bpa-unit-dashboard-page="${page}"]`
    );
    const switcher = includeSwitcher
        ? container.querySelector(".bpa-unit-dashboard-page-switch")
        : null;
    const targets = [
        includeSwitcher ? switcher : null,
        includePage ? activePage : null
    ].filter(element =>
        element && element.getClientRects().length > 0
    );
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    targets.forEach((element, index) => {
        bpaUnitDashboardEntryAnimations.get(element)?.cancel();
        const animation = element.animate(
            [
                { opacity: 0, transform: "translateY(10px)" },
                { opacity: 1, transform: "translateY(0)" }
            ],
            {
                duration: reducedMotion ? 180 : 350,
                delay: reducedMotion ? 0 : index * 35,
                easing: "cubic-bezier(.2, .75, .25, 1)",
                fill: "both"
            }
        );
        bpaUnitDashboardEntryAnimations.set(element, animation);
        animation.addEventListener("finish", () => {
            if (bpaUnitDashboardEntryAnimations.get(element) !== animation) return;
            bpaUnitDashboardEntryAnimations.delete(element);
            animation.cancel();
        }, { once: true });
    });
}

function getBpaUnitDashboardSummaryElements(programContent) {
    if (!programContent) return null;

    const children = [...programContent.children];
    const progressCard = children.find(child =>
        child.querySelector?.("h5")?.textContent.trim().startsWith("Progress SKU")
    );
    const programCardsRow = children.find(child => {
        if (!child.matches(".row.g-3")) return false;
        const headings = [...child.querySelectorAll("h5")].map(heading =>
            heading.textContent.trim()
        );
        return headings.some(heading => heading.startsWith("10 Program Terkini")) &&
            headings.some(heading => heading.startsWith("Program Akan Datang"));
    });
    if (!progressCard || !programCardsRow) return null;

    const kpiRows = [];
    for (const child of children) {
        if (child === progressCard) break;
        if (child.matches(".row") && child.querySelector(".card-kpi")) {
            kpiRows.push(child);
        }
    }

    return kpiRows.length
        ? { kpiRows, progressCard, programCardsRow }
        : null;
}

function setBpaUnitDashboardSummaryPlacement(container, page) {
    const programPage = container.querySelector(
        '[data-bpa-unit-dashboard-page="program"]'
    );
    const participantPage = container.querySelector(
        '[data-bpa-unit-dashboard-page="peserta"]'
    );
    const programContent = programPage?.querySelector(
        ".bpa-unit-program-dashboard-content"
    );
    const transfer = programContent?.bpaDashboardSummaryTransfer;
    if (page !== "peserta") {
        transfer?.elements.forEach(({ element, placeholder }) => {
            if (placeholder.parentNode) {
                placeholder.replaceWith(element);
            }
        });
        transfer?.groups.forEach(group => group.remove());
        if (programContent) {
            programContent.bpaDashboardSummaryTransfer = null;
        }
        return;
    }
    if (transfer) return;

    const chartStart = participantPage?.querySelector(
        ".bpa-unit-participant-charts, #chartsSection"
    );
    const chartEnd = participantPage?.querySelector(
        ".bpa-upp-recipient-chart-card, .bpa-ulk-additional-chart-section"
    )
        || participantPage?.querySelector(
            "#uppRecipientChartsSection, .bpa-unit-participant-charts"
        );
    if (!programContent || !participantPage || !chartStart || !chartEnd) return;

    const summaryElements = getBpaUnitDashboardSummaryElements(programContent);
    if (!summaryElements) return;
    const { kpiRows, progressCard, programCardsRow } = summaryElements;

    const groups = [
        { elements: kpiRows },
        { elements: [progressCard, programCardsRow] }
    ];
    const elements = groups.flatMap(group => group.elements).map(element => {
        const placeholder = document.createComment("dashboard summary position");
        element.before(placeholder);
        return { element, placeholder };
    });
    const groupElements = groups.map(group => {
        const wrapper = document.createElement("div");
        wrapper.className = "bpa-unit-program-dashboard-content";
        if (group.elements.includes(progressCard)) {
            wrapper.classList.add("mt-3");
        }
        group.elements.forEach(element => wrapper.append(element));
        return wrapper;
    });

    chartStart.before(groupElements[0]);
    chartEnd.after(groupElements[1]);
    programContent.bpaDashboardSummaryTransfer = {
        elements,
        groups: groupElements
    };
}

function setBpaUnitDashboardPage(
    container,
    page,
    animateTransition = false,
    animateCharts = true
) {
    const activePage = page === "peserta" ? "peserta" : "program";
    const previousPage = container.querySelector(
        ".bpa-unit-dashboard-page:not([hidden])"
    )?.dataset.bpaUnitDashboardPage;
    const pageChanged = previousPage !== activePage;
    bpaDashboardActivePage = activePage;
    setBpaUnitDashboardSummaryPlacement(container, activePage);
    setBpaUnitDashboardYearOptions(container, activePage);
    container.querySelectorAll("[data-bpa-unit-dashboard-page]").forEach(section => {
        section.hidden = section.dataset.bpaUnitDashboardPage !== activePage;
    });
    container.querySelectorAll("[data-bpa-unit-dashboard-view]").forEach(button => {
        const selected = button.dataset.bpaUnitDashboardView === activePage;
        button.setAttribute(
            "aria-pressed",
            String(selected)
        );
        button.disabled = selected;
        button.classList.toggle("is-active", selected);
    });
    const uppParticipantFilters = container.querySelector(".bpa-upp-participant-filters");
    if (uppParticipantFilters) {
        uppParticipantFilters.hidden = activePage !== "peserta";
    }
    const uppParticipantTitle = container.querySelector(".bpa-upp-dashboard-title");
    if (uppParticipantTitle) {
        uppParticipantTitle.hidden = activePage !== "peserta";
    }
    const uppProgramToolbar = container.querySelector(".bpa-upp-program-toolbar");
    if (uppProgramToolbar) {
        uppProgramToolbar.hidden = activePage !== "program";
    }
    const uppProgramYearControl = container.querySelector(".bpa-upp-program-year-control");
    if (uppProgramYearControl) {
        uppProgramYearControl.hidden = activePage !== "program";
    }

    const description = container.dataset.dashboardUnit === "UPP"
        ? null
        : container.querySelector(".bpa-unit-dashboard-toolbar .small-muted");
    if (description) {
        if (!description.dataset.programDescription) {
            description.dataset.programDescription = description.textContent.trim();
        }
        description.textContent = activePage === "program"
            ? description.dataset.programDescription
            : `Analisis peserta program ${container.dataset.dashboardUnit}.`;
    }

    if (container.dataset.dashboardUnit === "UPP" && activePage === "peserta") {
        if (container.dataset.uppDashboardInitialized === "true") {
            const participantDataReady =
                container.dataset.uppParticipantDataReady === "true" ||
                container.dataset.uppDashboardDataReady === "true";
            window.setDashboardMode?.(
                "participants",
                false,
                false,
                participantDataReady
            );
        }
        window.loadUppRecipientDashboardCharts?.();
        ensureUppProgramContent(container);
    }

    if (animateTransition && previousPage && previousPage !== activePage) {
        animateBpaUnitDashboardPageEntry(container, activePage);
    }

    if (activePage === "peserta" && animateCharts) {
        window.requestAnimationFrame(() => {
            window.requestAnimationFrame(() => {
                container.querySelectorAll(
                    '[data-bpa-unit-dashboard-page="peserta"] canvas'
                ).forEach(canvas => {
                    const chart = window.Chart?.getChart(canvas);
                    if (chart) {
                        chart.resize();
                        if (pageChanged) {
                            chart.reset();
                            chart.update();
                        } else {
                            chart.update("none");
                        }
                    }
                });
            });
        });
    }
}

function initializeBpaUppDashboardPages(root) {
    const toolbar = root.querySelector(".bpa-upp-program-toolbar");
    const programDashboard = root.querySelector("#uppProgramDashboard");
    const title = root.querySelector(".bpa-upp-dashboard-title");
    if (!toolbar || !programDashboard || !title) {
        throw new Error("Kandungan halaman dashboard UPP tidak ditemui.");
    }

    bpaDashboardActivePage = "peserta";
    const participantsSelected = true;
    const switcherToolbar = document.createElement("div");
    switcherToolbar.className = "bpa-upp-dashboard-page-switcher-toolbar";
    title.querySelector(".bpa-upp-unit-action")?.remove();
    const participantYearFilter = title.querySelector("#participantYearSelect")
        ?.closest(".bpa-upp-year-action");
    if (!participantYearFilter) {
        throw new Error("Penapis tahun peserta UPP tidak ditemui.");
    }
    participantYearFilter.style.display = "";
    const participantFilters = document.createElement("div");
    participantFilters.className = "bpa-upp-participant-filters";
    participantFilters.setAttribute("aria-label", "Penapis dashboard UPP");
    participantFilters.hidden = !participantsSelected;
    const participantPicFilter = title.querySelector(".bpa-upp-pic-action");
    if (participantPicFilter) {
        participantFilters.append(participantPicFilter);
    }
    participantFilters.append(participantYearFilter);
    const programLink = document.createElement("a");
    programLink.className = "bpa-admin-action bpa-admin-action--program";
    programLink.href = "/bpa/laporan/program_list?unit=UPP";
    programLink.dataset.appNavigation = "";
    programLink.setAttribute("aria-label", "Senarai program UPP");
    programLink.innerHTML = `
        <span class="bpa-admin-action-icon">
            <i class="bi bi-file-earmark-text" aria-hidden="true"></i>
        </span>
        <span>Program</span>
    `;
    participantFilters.append(programLink);
    const programYearControl = toolbar.querySelector(".bpa-unit-dashboard-year-form");
    const programTools = programYearControl?.closest(".bpa-unit-dashboard-tools");
    if (!programYearControl || !programTools) {
        throw new Error("Penapis tahun program UPP tidak ditemui.");
    }
    programYearControl.classList.add("bpa-upp-program-year-control");
    programYearControl.hidden = participantsSelected;
    toolbar.hidden = participantsSelected;
    title.hidden = !participantsSelected;
    programTools.remove();
    const titleActions = title.querySelector(".bpa-upp-dashboard-actions");
    if (titleActions && titleActions.children.length === 0) {
        titleActions.remove();
    }
    switcherToolbar.append(
        title,
        toolbar,
        participantFilters,
        programYearControl
    );

    const programPage = document.createElement("section");
    programPage.className = "bpa-unit-dashboard-page bpa-unit-dashboard-page--program";
    programPage.dataset.bpaUnitDashboardPage = "program";
    programPage.setAttribute("aria-label", "Ringkasan program UPP");

    const participantPage = document.createElement("section");
    participantPage.className = "bpa-unit-dashboard-page bpa-unit-dashboard-page--participants";
    participantPage.dataset.bpaUnitDashboardPage = "peserta";
    participantPage.setAttribute("aria-label", "Carta peserta dan penerima UPP");
    participantPage.hidden = true;

    const statsSection = root.querySelector("#statsSection");
    const chartsSection = root.querySelector("#chartsSection");
    const recipientChartsLoading = root.querySelector("#uppRecipientChartsLoading");
    if (recipientChartsLoading) {
        recipientChartsLoading.hidden = true;
    }
    const legendCard = statsSection?.querySelector(".dashboard-legend-card");
    const legendColumn = legendCard?.closest(".col-xl-4");
    if (statsSection && chartsSection) {
        statsSection.hidden = true;
        chartsSection.classList.remove("mb-4");
        if (legendColumn) {
            chartsSection.classList.add("bpa-upp-charts-with-legend");
            const chartHeader = document.createElement("div");
            chartHeader.className = "col-12 bpa-upp-participant-chart-header";
            chartHeader.innerHTML = `
                <div>
                    <h5>Peserta Program</h5>
                    <span>Taburan penyertaan dan bilangan peserta mengikut program.</span>
                </div>
                <div class="bpa-upp-participant-chart-tools"></div>
            `;
            chartsSection.querySelectorAll(
                "#pieChartSection .card-header-custom, #barChartSection .card-header-custom"
            ).forEach(header => {
                header.classList.add("bpa-upp-chart-panel-header", "visually-hidden");
            });
            const chartTools = chartHeader.querySelector(
                ".bpa-upp-participant-chart-tools"
            );
            const chartCountBadge = chartsSection.querySelector(
                "#barChartSection .bpa-unit-chart-count-badge"
            );
            if (chartCountBadge) chartTools?.append(chartCountBadge);
            root.querySelectorAll(
                "#uppRecipientChartsSection .chart-card .card-header-custom"
            ).forEach(header => {
                header.classList.add("bpa-upp-chart-panel-header", "visually-hidden");
            });
            chartsSection.prepend(chartHeader);

            const legendSection = document.createElement("section");
            legendSection.id = "uppDashboardLegendSection";
            legendSection.className = "row g-3 mt-3 bpa-unit-dashboard-legend-section";
            legendSection.setAttribute("aria-label", "Legenda carta");
            legendColumn.className = "col-12";
            legendSection.append(legendColumn);
            const chartCard = document.createElement("section");
            chartCard.className = "mb-3 bpa-unit-participant-charts bpa-unit-combined-chart-card";
            chartCard.setAttribute("aria-label", "Analisis peserta dan penerima UPP");
            const chartContent = document.createElement("div");
            chartContent.className = "bpa-unit-participant-content";
            chartCard.append(chartContent);
            chartsSection.classList.add("bpa-unit-participant-chart-panels");
            chartsSection.replaceWith(chartCard);
            chartContent.append(chartsSection, legendSection);

        }
    }

    programPage.append(programDashboard);
    [...root.children].forEach(child => participantPage.append(child));

    const recipientCharts = participantPage.querySelector("#uppRecipientChartsSection");
    const recipientLegend = participantPage.querySelector("#uppRecipientLegendSection");
    if (recipientCharts) {
        const recipientCard = document.createElement("section");
        recipientCard.className =
            "mb-3 bpa-unit-combined-chart-card bpa-upp-recipient-chart-card";
        recipientCard.hidden = true;
        recipientCard.setAttribute("aria-label", "Analisis penerima bantuan UPP");
        const recipientHeader = document.createElement("div");
        recipientHeader.className = "bpa-upp-participant-chart-header";
        recipientHeader.innerHTML = `
            <div>
                <h5>Penerima Bantuan</h5>
                <span>Taburan status dan bilangan penerima bantuan.</span>
            </div>
            <div class="bpa-upp-participant-chart-tools"></div>
        `;
        const recipientHeaderTools = recipientHeader.querySelector(
            ".bpa-upp-participant-chart-tools"
        );
        const recipientFilters = participantFilters.querySelector(".bpa-upp-pic-action");
        if (recipientFilters) {
            recipientFilters.style.display = "";
            recipientFilters.querySelector(".pic-control")?.style.removeProperty("display");
            recipientHeaderTools?.append(recipientFilters);
        }
        const recipientCountBadge = recipientCharts.querySelector("#uppRecipientCountBadge");
        if (recipientCountBadge) {
            recipientHeaderTools?.append(recipientCountBadge);
        }
        recipientCard.append(recipientHeader, recipientCharts);
        if (recipientLegend) {
            recipientLegend.classList.add("bpa-unit-dashboard-legend-section");
            recipientCard.append(recipientLegend);
        }
        const participantChartCard = participantPage.querySelector(
            ".bpa-unit-participant-charts"
        );
        if (participantChartCard) {
            const reportSection = document.createElement("section");
            reportSection.className = "bpa-upp-assistance-report-section";
            reportSection.setAttribute("aria-labelledby", "uppAssistanceReportTitle");

            const titleSection = document.createElement("div");
            titleSection.className = "bpa-upp-dashboard-title";

            const titleCopy = document.createElement("div");
            titleCopy.className = "bpa-upp-dashboard-title-copy";
            const title = document.createElement("h4");
            title.id = "uppAssistanceReportTitle";
            title.textContent =
                "LAPORAN BANTUAN AM PELAJAR IPT MAIWP DAN USAHAWAN 10K";
            const subtitle = document.createElement("p");
            subtitle.textContent =
                "Taburan dan jumlah penerima Bantuan Am Pelajar IPT MAIWP serta peserta Usahawan 10K.";
            titleCopy.append(title, subtitle);
            titleSection.append(titleCopy);

            const chartGrid = document.createElement("div");
            chartGrid.className = "bpa-upp-additional-chart-grid";
            chartGrid.setAttribute("aria-label", "Carta bantuan dan Usahawan 10K");
            [
                [
                    "uppRecipientStatusChart",
                    "Status Penerima Bantuan",
                    "pie",
                    "Penerima",
                    "Bilangan penerima mengikut status bantuan."
                ],
                [
                    "uppEmploymentStatusChart",
                    "Status Pekerjaan",
                    "horizontal",
                    "",
                    "Taburan penerima mengikut status pekerjaan."
                ],
                [
                    "uppActivityStatusChart",
                    "Status Aktiviti",
                    "line",
                    "",
                    "Progres terkumpul harian mengikut pengguna."
                ],
                [
                    "uppUsahawan10kStatusChart",
                    "Status Usahawan 10K",
                    "pie",
                    "Usahawan",
                    "Taburan status pemantauan Usahawan 10K."
                ]
            ].forEach(([id, label, type, centerLabel, descriptionText]) => {
                const card = document.createElement("article");
                card.className = [
                    "content-card",
                    "chart-card",
                    "bpa-ulk-additional-chart-card",
                    "bpa-upp-additional-chart-card",
                    type === "line" ? "bpa-upp-activity-chart-card" : "",
                    type === "horizontal" ? "bpa-upp-work-status-chart-card" : ""
                ].filter(Boolean).join(" ");

                const header = document.createElement("div");
                header.className = "card-header-custom";
                const heading = document.createElement("h5");
                heading.textContent = label;
                const copy = document.createElement("div");
                copy.append(heading);
                const description = document.createElement("span");
                description.textContent = descriptionText;
                copy.append(description);
                if (type === "line") {
                    description.className = "bpa-upp-activity-chart-description";

                    const monthNavigation = document.createElement("div");
                    monthNavigation.className = "bpa-upp-activity-month-navigation";
                    const monthLabel = document.createElement("span");
                    monthLabel.dataset.uppActivityMonthLabel = "";
                    monthLabel.setAttribute("aria-live", "polite");
                    const monthButtons = document.createElement("div");
                    monthButtons.className = "bpa-upp-activity-month-buttons";
                    [
                        [-1, "Bulan sebelumnya", "bi-chevron-left"],
                        [1, "Bulan seterusnya", "bi-chevron-right"]
                    ].forEach(([offset, ariaLabel, icon]) => {
                        const button = document.createElement("button");
                        button.type = "button";
                        button.className = "bpa-upp-activity-month-button";
                        button.dataset.uppActivityMonthOffset = String(offset);
                        button.setAttribute("aria-label", ariaLabel);
                        button.innerHTML =
                            `<i class="bi ${icon}" aria-hidden="true"></i>`;
                        monthButtons.append(button);
                    });
                    monthNavigation.append(monthLabel, monthButtons);
                    header.append(copy, monthNavigation);
                } else {
                    header.append(copy);
                }

                const wrapper = document.createElement("div");
                wrapper.className = "bpa-ulk-chart-wrapper";
                const canvas = document.createElement("canvas");
                canvas.id = id;
                canvas.setAttribute("role", "img");
                canvas.setAttribute("aria-label", label);
                wrapper.append(canvas);
                if (centerLabel) {
                    const center = document.createElement("div");
                    center.className = "pie-center";
                    const total = document.createElement("div");
                    total.className = "pie-center-number";
                    total.dataset.uppChartTotal = id;
                    total.textContent = "0";
                    const centerText = document.createElement("div");
                    centerText.className = "pie-center-label";
                    centerText.textContent = centerLabel;
                    center.append(total, centerText);
                    wrapper.append(center);
                }

                const message = document.createElement("div");
                message.className = "bpa-upp-chart-message";
                message.dataset.uppChartMessage = id;
                message.setAttribute("role", "status");
                message.hidden = true;
                wrapper.append(message);

                const legend = document.createElement("div");
                legend.className = "chart-legend bpa-ulk-chart-legend";
                legend.dataset.uppChartLegend = id;
                legend.setAttribute("role", "list");
                legend.setAttribute("aria-label", `${label}: kategori dan jumlah`);
                card.append(header, wrapper, legend);
                chartGrid.append(card);
            });

            reportSection.append(titleSection, chartGrid);
            participantChartCard.after(reportSection, recipientCard);
        } else {
            participantPage.append(recipientCard);
        }
    }

    root.append(switcherToolbar, programPage, participantPage);
    root.dataset.dashboardUnit = "UPP";

    setBpaUnitDashboardPage(root, bpaDashboardActivePage, false, false);
    const programYearSelect = root.querySelector(
        ".bpa-upp-program-year-control #bpa-unit-dashboard-year"
    );
    if (programYearSelect) {
        syncUppDashboardYearControls(root, programYearSelect.value, true);
    }
}

function createUpaAdditionalParticipantChartGrid() {
    const charts = [
        [
            "upaParticipantSsmChart",
            "Jumlah Mengikut SSM",
            "Bilangan peserta mengikut status SSM.",
            "doughnut"
        ],
        [
            "upaParticipantSsmProgramChart",
            "Jumlah SSM Mengikut Program",
            "Bilangan peserta dengan SSM mengikut program.",
            "horizontal"
        ]
    ];
    const section = document.createElement("section");
    section.className = "bpa-ulk-additional-chart-section bpa-upa-additional-chart-section";
    section.setAttribute("aria-labelledby", "upaAdditionalChartsTitle");

    const titleSection = document.createElement("div");
    titleSection.className = "bpa-upp-dashboard-title";
    const titleCopy = document.createElement("div");
    titleCopy.className = "bpa-upp-dashboard-title-copy";
    const title = document.createElement("h4");
    title.id = "upaAdditionalChartsTitle";
    title.textContent = "LAPORAN PESERTA PENGURUSAN AGRO";
    const subtitle = document.createElement("p");
    subtitle.textContent =
        "Ringkasan taburan peserta mengikut status SSM dan program.";
    titleCopy.append(title, subtitle);
    titleSection.append(titleCopy);

    const grid = document.createElement("div");
    grid.className = "bpa-ulk-additional-chart-grid bpa-upa-additional-chart-grid";
    grid.setAttribute("aria-label", "Carta tambahan peserta UPA");

    charts.forEach(([canvasId, chartTitle, descriptionText, chartType]) => {
        const card = document.createElement("article");
        card.className = [
            "content-card",
            "chart-card",
            "bpa-ulk-additional-chart-card",
            chartType === "doughnut"
                ? "bpa-upa-ssm-chart-card"
                : "bpa-upa-ssm-program-chart-card"
        ].join(" ");
        const header = document.createElement("div");
        header.className = "card-header-custom";
        const copy = document.createElement("div");
        const heading = document.createElement("h5");
        heading.textContent = chartTitle;
        const description = document.createElement("span");
        description.textContent = descriptionText;
        copy.append(heading, description);
        header.append(copy);

        const wrapper = document.createElement("div");
        wrapper.className = "bpa-ulk-chart-wrapper";
        const canvas = document.createElement("canvas");
        canvas.id = canvasId;
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", chartTitle);
        wrapper.append(canvas);
        card.append(header, wrapper);

        if (chartType === "doughnut") {
            const center = document.createElement("div");
            center.className = "pie-center";
            const total = document.createElement("div");
            total.className = "pie-center-number";
            total.dataset.upaChartTotal = canvasId;
            total.textContent = "0";
            const label = document.createElement("div");
            label.className = "pie-center-label";
            label.textContent = "Peserta";
            center.append(total, label);
            wrapper.append(center);
        }

        const legend = document.createElement("div");
        legend.className = "chart-legend bpa-ulk-chart-legend";
        legend.dataset.upaChartLegend = canvasId;
        legend.setAttribute("role", "list");
        legend.setAttribute("aria-label", `${chartTitle}: peserta mengikut kategori`);
        card.append(legend);
        grid.append(card);
    });

    section.append(titleSection, grid);
    return section;
}

function createUakAdditionalParticipantChartGrid() {
    const charts = [
        [
            "uakParticipantAsnafChart",
            "Jumlah Mengikut Kategori Asnaf",
            "Bilangan peserta mengikut kategori asnaf.",
            "doughnut"
        ],
        [
            "uakParticipantAssistanceChart",
            "Jumlah Mengikut Jenis Bantuan",
            "Bilangan peserta mengikut jenis bantuan.",
            "bar"
        ]
    ];
    const section = document.createElement("section");
    section.className = "bpa-ulk-additional-chart-section bpa-uak-additional-chart-section";
    section.setAttribute("aria-labelledby", "uakAdditionalChartsTitle");

    const titleSection = document.createElement("div");
    titleSection.className = "bpa-upp-dashboard-title";
    const titleCopy = document.createElement("div");
    titleCopy.className = "bpa-upp-dashboard-title-copy";
    const title = document.createElement("h4");
    title.id = "uakAdditionalChartsTitle";
    title.textContent = "LAPORAN PESERTA AKADEMIK DAN KEROHANIAN";
    const subtitle = document.createElement("p");
    subtitle.textContent =
        "Ringkasan taburan peserta mengikut kategori asnaf dan jenis bantuan.";
    titleCopy.append(title, subtitle);
    titleSection.append(titleCopy);

    const grid = document.createElement("div");
    grid.className = "bpa-ulk-additional-chart-grid bpa-uak-additional-chart-grid";
    grid.setAttribute("aria-label", "Carta tambahan peserta UAK");

    charts.forEach(([canvasId, chartTitle, descriptionText, chartType]) => {
        const card = document.createElement("article");
        card.className = [
            "content-card",
            "chart-card",
            "bpa-ulk-additional-chart-card",
            chartType === "doughnut" ? "bpa-uak-asnaf-chart-card" : "bpa-uak-assistance-chart-card"
        ].join(" ");
        const header = document.createElement("div");
        header.className = "card-header-custom";
        const copy = document.createElement("div");
        const heading = document.createElement("h5");
        heading.textContent = chartTitle;
        const description = document.createElement("span");
        description.textContent = descriptionText;
        copy.append(heading, description);
        header.append(copy);

        const wrapper = document.createElement("div");
        wrapper.className = "bpa-ulk-chart-wrapper";
        const canvas = document.createElement("canvas");
        canvas.id = canvasId;
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", chartTitle);
        wrapper.append(canvas);
        card.append(header, wrapper);

        if (chartType === "doughnut") {
            const center = document.createElement("div");
            center.className = "pie-center";
            const total = document.createElement("div");
            total.className = "pie-center-number";
            total.dataset.uakChartTotal = canvasId;
            total.textContent = "0";
            const label = document.createElement("div");
            label.className = "pie-center-label";
            label.textContent = "Peserta";
            center.append(total, label);
            wrapper.append(center);
        }

        const legend = document.createElement("div");
        legend.className = "chart-legend bpa-ulk-chart-legend";
        legend.dataset.uakChartLegend = canvasId;
        legend.setAttribute("role", "list");
        legend.setAttribute("aria-label", `${chartTitle}: peserta mengikut kategori`);
        card.append(legend);
        grid.append(card);
    });

    section.append(titleSection, grid);
    return section;
}

function createUlkAdditionalParticipantChartGrid() {
    const charts = [
        [
            "ulkBshChildrenChart",
            "Jumlah Penerima/Anak Penerima",
            "Taburan peserta mengikut status ketua keluarga penerima BSH."
        ],
        [
            "ulkStatusStudentChart",
            "Status Pelajar Pengajian & Kerjaya",
            "Taburan peserta mengikut status pengajian dan kerjaya terkini."
        ],
        [
            "ulkParticipantLevelChart",
            "Jumlah Keseluruhan Peserta Mengikut Tahap",
            "Bilangan peserta mengikut tahap pengajian."
        ],
        [
            "ulkParticipantRegionChart",
            "Jumlah Mengikut Kategori Wilayah",
            "Taburan peserta mengikut kategori wilayah."
        ],
        [
            "ulkParticipantAsnafChart",
            "Jumlah Mengikut Kategori Asnaf",
            "Bilangan peserta mengikut kategori asnaf."
        ],
        [
            "ulkAdmissionYearChart",
            "Jumlah Kemasukan Mengikut Tahun",
            "Trend jumlah kemasukan peserta mengikut tahun."
        ],
        [
            "ulkWorkingAdmissionYearChart",
            "Jumlah Bekerja Mengikut Tahun Kemasukan",
            "Trend peserta berstatus bekerja mengikut tahun kemasukan."
        ]
    ];
    const section = document.createElement("section");
    section.className = "bpa-ulk-additional-chart-section";
    section.setAttribute("aria-labelledby", "ulkAdditionalChartsTitle");

    const titleSection = document.createElement("div");
    titleSection.className = "bpa-upp-dashboard-title";
    const titleCopy = document.createElement("div");
    titleCopy.className = "bpa-upp-dashboard-title-copy";
    const title = document.createElement("h4");
    title.id = "ulkAdditionalChartsTitle";
    title.textContent = "LAPORAN PESERTA LATIHAN DAN KERJAYA TAJAAN MAIWP";
    const subtitle = document.createElement("p");
    subtitle.textContent =
        "Ringkasan taburan peserta, status pengajian dan kerjaya, serta trend kemasukan dan pekerjaan mengikut tahun.";
    titleCopy.append(title, subtitle);
    titleSection.append(titleCopy);

    const grid = document.createElement("div");
    grid.className = "bpa-ulk-additional-chart-grid";
    grid.setAttribute("aria-label", "Carta tambahan peserta ULK");

    charts.forEach(([canvasId, title, descriptionText]) => {
        const statusChart = canvasId === "ulkStatusStudentChart";
        const admissionTrendChart = [
            "ulkAdmissionYearChart",
            "ulkWorkingAdmissionYearChart"
        ].includes(canvasId);
        const card = document.createElement("article");
        card.className = [
            "content-card",
            "chart-card",
            "bpa-ulk-additional-chart-card",
            statusChart ? "bpa-ulk-status-chart-card" : "",
            admissionTrendChart ? "bpa-ulk-trend-chart-card" : ""
        ].filter(Boolean).join(" ");
        const header = document.createElement("div");
        header.className = "card-header-custom";
        const copy = document.createElement("div");
        const heading = document.createElement("h5");
        heading.textContent = title;
        const description = document.createElement("span");
        description.textContent = descriptionText;
        copy.append(heading, description);
        header.append(copy);
        const wrapper = document.createElement("div");
        wrapper.className = "bpa-ulk-chart-wrapper";
        const canvas = document.createElement("canvas");
        canvas.id = canvasId;
        canvas.setAttribute("role", "img");
        canvas.setAttribute("aria-label", title);
        wrapper.append(canvas);
        card.append(header, wrapper);
        const isPieChart = [
            "ulkBshChildrenChart",
            "ulkParticipantRegionChart"
        ].includes(canvasId);
        const hasCategoryLegend = isPieChart || [
            "ulkStatusStudentChart",
            "ulkParticipantLevelChart",
            "ulkParticipantAsnafChart"
        ].includes(canvasId);
        if (isPieChart) {
            const center = document.createElement("div");
            center.className = "pie-center";
            const total = document.createElement("div");
            total.className = "pie-center-number";
            total.dataset.ulkChartTotal = canvasId;
            total.textContent = "0";
            const label = document.createElement("div");
            label.className = "pie-center-label";
            label.textContent = "Peserta";
            center.append(total, label);
            wrapper.append(center);
        }

        if (hasCategoryLegend) {
            const legend = document.createElement("div");
            legend.className = "chart-legend bpa-ulk-chart-legend";
            legend.dataset.ulkChartLegend = canvasId;
            legend.setAttribute("role", "list");
            legend.setAttribute("aria-label", `${title}: peserta mengikut kategori`);
            card.append(legend);
        }
        grid.append(card);
    });

    section.append(titleSection, grid);
    return section;
}

async function initializeBpaUnitParticipantCharts(
    root,
    unit,
    year,
    {
        participantChartSection = null,
        participantChartCards = [],
        participantChartCanvases = [],
        participantLegendCard = null,
        animateEntry = true,
        animateUnitTransition = false
    } = {}
) {
    if (!bpaParticipantChartUnits.has(unit)) return;

    let section = participantChartSection
        || root.querySelector(".bpa-unit-participant-charts");
    let dashboardContainer = section?.closest(".container");
    if (!section) {
        const progressHeading = [...root.querySelectorAll("h1, h2, h3, h4, h5, h6")]
            .find(heading => heading.textContent.trim().startsWith("Progress SKU"));
        const progressCard = progressHeading?.closest(".card");
        if (!progressCard) {
            throw new Error(`Bahagian Progress SKU ${unit} tidak ditemui.`);
        }
        dashboardContainer = progressCard.closest(".container") || root;

        section = document.createElement("section");
        section.className = "mb-3 bpa-unit-participant-charts bpa-unit-combined-chart-card";
        section.setAttribute("aria-label", `Analisis peserta program ${unit}`);
        section.innerHTML = `
            <div class="bpa-unit-participant-content">
                <div class="bpa-upp-participant-chart-header">
                    <div>
                        <h5>Peserta Program</h5>
                        <span>Taburan penyertaan dan bilangan peserta mengikut program.</span>
                    </div>
                    <div class="bpa-upp-participant-chart-tools"></div>
                </div>
                <div class="row g-3 bpa-unit-participant-chart-panels">
                    <div id="pieChartSection" class="col-xl-4 d-flex">
                        <div class="content-card chart-card">
                            <div class="card-header-custom">
                                <div>
                                    <h5 id="pieChartTitle">Taburan Program Peserta</h5>
                                    <span id="pieChartDescription">Peratus dan jumlah penyertaan bagi setiap program.</span>
                                </div>
                            </div>
                            <div class="pie-wrapper">
                                <canvas id="pieChart"></canvas>
                                <div class="pie-center">
                                    <div id="pieTotal" class="pie-center-number">0</div>
                                    <div id="pieCenterLabel" class="pie-center-label">Penyertaan Program</div>
                                </div>
                            </div>
                            <div id="pieLegend" class="chart-legend"></div>
                        </div>
                    </div>
                    <div id="barChartSection" class="col-xl-8 d-flex">
                        <div class="content-card chart-card">
                            <div class="card-header-custom">
                                <div>
                                    <h5 id="barChartTitle">Bilangan Peserta Mengikut Program</h5>
                                    <span id="barChartDescription">Pilih program untuk melihat pecahan mengikut tahun.</span>
                                </div>
                                <button type="button" id="programChartBackButton"
                                    class="bpa-upp-program-chart-back-button"
                                    aria-label="Kembali ke semua program" hidden>
                                    <i class="bi bi-arrow-left" aria-hidden="true"></i>
                                    Kembali
                                </button>
                            </div>
                            <div class="chart-wrapper">
                                <canvas id="barChart"></canvas>
                                <div id="barChartNoData" class="bpa-unit-participant-no-data"
                                    role="status" hidden>
                                    Tiada penyertaan program
                                </div>
                            </div>
                            <div id="barLegend" class="chart-legend"></div>
                        </div>
                    </div>
                </div>
                <div id="dashboardLegendSection" class="row g-3 mt-3 bpa-unit-dashboard-legend-section">
                    <div class="col-12">
                        <div class="stat-card dashboard-legend-card" aria-label="Legenda carta program">
                            <div class="stat-card-header">
                                <div>
                                    <div id="dashboardLegendTitle" class="stat-label">PROGRAM</div>
                                </div>
                            </div>
                            <div id="dashboardLegendList" class="dashboard-legend-list" role="list"
                                aria-label="Program dan jumlah peserta"></div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    } else if (!dashboardContainer) {
        const progressHeading = [...root.querySelectorAll("h1, h2, h3, h4, h5, h6")]
            .find(heading => heading.textContent.trim().startsWith("Progress SKU"));
        const progressCard = progressHeading?.closest(".card");
        if (!progressCard) {
            throw new Error(`Bahagian Progress SKU ${unit} tidak ditemui.`);
        }
        dashboardContainer = progressCard.closest(".container") || root;
    }

    if (participantLegendCard) {
        const incomingLegendCard = section.querySelector(
            "#dashboardLegendSection .dashboard-legend-card"
        );
        if (!incomingLegendCard) {
            throw new Error("Kad legenda carta peserta unit tidak ditemui.");
        }
        incomingLegendCard.replaceWith(participantLegendCard);
    }

    participantChartCards.forEach(({ sectionId, card }) => {
        card.querySelectorAll(".bpa-upp-chart-panel-header").forEach(header => {
            header.classList.remove("bpa-upp-chart-panel-header", "visually-hidden");
        });
        section.querySelector(`#${sectionId} > .content-card.chart-card`)
            ?.replaceWith(card);
    });
    participantChartCanvases.forEach(canvas => {
        const replacementCanvas = section.querySelector(`#${canvas.id}`);
        if (replacementCanvas) replacementCanvas.replaceWith(canvas);
    });
    if (participantChartCards.length) {
        const barWrapper = section.querySelector("#barChartSection .chart-wrapper");
        if (barWrapper && !barWrapper.querySelector("#barChartNoData")) {
            const noData = document.createElement("div");
            noData.id = "barChartNoData";
            noData.className = "bpa-unit-participant-no-data";
            noData.setAttribute("role", "status");
            noData.hidden = true;
            noData.textContent = "Tiada penyertaan program";
            barWrapper.append(noData);
        }
    }

    try {
        if (!dashboardContainer) {
            throw new Error(`Kandungan papan pemuka ${unit} tidak ditemui.`);
        }
        const toolbar = dashboardContainer.querySelector(":scope > .bpa-unit-dashboard-toolbar");
        const navigation = toolbar?.querySelector(".bpa-unit-dashboard-actions");
        if (!toolbar || !navigation) {
            throw new Error(`Bar kawalan papan pemuka ${unit} tidak ditemui.`);
        }

        bpaDashboardActivePage = "peserta";
        const chartTools = section.querySelector(".bpa-upp-participant-chart-tools");
        section.querySelectorAll(
            "#pieChartSection .card-header-custom, #barChartSection .card-header-custom"
        ).forEach(header => {
            header.classList.add("bpa-upp-chart-panel-header", "visually-hidden");
        });
        [
            section.querySelector("#programChartBackButton"),
            section.querySelector("#barChartSection .bpa-unit-chart-count-badge")
        ].forEach(control => {
            if (control) chartTools?.append(control);
        });

        const programPage = document.createElement("section");
        programPage.className = "bpa-unit-dashboard-page bpa-unit-dashboard-page--program";
        programPage.dataset.bpaUnitDashboardPage = "program";
        programPage.setAttribute("aria-label", `Ringkasan program ${unit}`);

        const participantPage = document.createElement("section");
        participantPage.className = "bpa-unit-dashboard-page bpa-unit-dashboard-page--participants";
        participantPage.dataset.bpaUnitDashboardPage = "peserta";
        participantPage.setAttribute("aria-label", `Carta peserta program ${unit}`);
        participantPage.hidden = true;
        participantPage.append(section);
        if (unit === "ULK") {
            participantPage.append(createUlkAdditionalParticipantChartGrid());
        } else if (unit === "UAK") {
            participantPage.append(createUakAdditionalParticipantChartGrid());
        } else if (unit === "UPA") {
            participantPage.append(createUpaAdditionalParticipantChartGrid());
        }
        dashboardContainer.dataset.dashboardUnit = unit;

        [...dashboardContainer.children].forEach(child => {
            if (child !== toolbar && child !== programPage && child !== participantPage) {
                programPage.append(child);
            }
        });
        dashboardContainer.append(programPage, participantPage);
        if (typeof window.initializeUnitDashboardParticipantCharts !== "function") {
            throw new Error("Carta peserta unit tidak dapat dimulakan.");
        }
        const participantYears = await window.initializeUnitDashboardParticipantCharts(
            section,
            unit,
            year,
            bpaDashboardActivePage === "peserta" ? year : "",
            animateUnitTransition
        );
        const chartsContent = section.querySelector(".bpa-unit-participant-content");
        const pieCanvas = section.querySelector("#pieChart");
        const barCanvas = section.querySelector("#barChart");
        const barNoData = section.querySelector("#barChartNoData");
        const legendSection = section.querySelector("#dashboardLegendSection");
        if (!chartsContent || !pieCanvas || !barCanvas || !barNoData || !legendSection) {
            throw new Error("Keadaan data carta peserta unit tidak lengkap.");
        }
        chartsContent.hidden = false;
        pieCanvas.hidden = false;
        barCanvas.hidden = !participantYears.hasParticipantData;
        barNoData.hidden = participantYears.hasParticipantData;
        legendSection.hidden = !participantYears.hasParticipantData;
        section.setAttribute("aria-label", `Analisis peserta program ${unit}`);
        const yearSelect = dashboardContainer.querySelector("#bpa-unit-dashboard-year");
        if (yearSelect) {
            yearSelect.dataset.participantYears = JSON.stringify(
                participantYears.availableYears
            );
            bpaParticipantDashboardYear = participantYears.selectedYear;
        }
        setBpaUnitDashboardPage(
            dashboardContainer,
            bpaDashboardActivePage,
            false,
            !animateUnitTransition
        );
        if (unit === "ULK") {
            window.renderUlkParticipantCharts?.();
        }
        if (unit === "UAK") {
            window.renderUakParticipantCharts?.();
        }
        if (unit === "UPA") {
            window.renderUpaParticipantCharts?.();
        }
        if (animateUnitTransition && participantYears.hasParticipantData) {
            await new Promise(resolve => window.requestAnimationFrame(resolve));
            if (typeof window.updateUnitDashboardParticipantYear !== "function") {
                throw new Error("Peralihan carta peserta unit tidak dapat dimulakan.");
            }
            window.updateUnitDashboardParticipantYear(unit, participantYears.selectedYear);
        }
        if (!animateUnitTransition && animateEntry) {
            animateBpaDashboardParticipantCards(dashboardContainer, {
                includeDashboardCards: true
            });
        }
        window.animateDashboardLegendContent?.(true);
    } catch (error) {
        console.error(`Unit participant charts error (${unit}):`, error);
        const alert = document.createElement("div");
        alert.className = "alert alert-danger mb-0";
        alert.setAttribute("role", "alert");
        alert.textContent = error.message || "Carta peserta unit gagal dimuatkan.";
        if (section.parentElement) {
            section.replaceWith(alert);
        } else {
            root.append(alert);
        }
    }
}

let bpaDashboardYearController = null;
let uppDashboardContentController = null;

function updateBpaDashboardUnitChart(root, incoming) {
    const canvas = root.querySelector("#unitChart");
    const chart = canvas && window.Chart?.getChart(canvas);
    const incomingCanvas = incoming.querySelector("#unitChart");
    if (!chart || !incomingCanvas) return;

    const labels = JSON.parse(incomingCanvas.dataset.chartLabels || "null");
    const values = JSON.parse(incomingCanvas.dataset.chartValues || "null");
    const colors = JSON.parse(incomingCanvas.dataset.chartColors || "null");
    if (
        !Array.isArray(labels) ||
        !Array.isArray(values) ||
        !Array.isArray(colors) ||
        labels.length !== values.length ||
        colors.length !== values.length ||
        !values.every(Number.isFinite)
    ) {
        throw new Error("Data carta unit dashboard tidak sah.");
    }

    chart.options.animation = {
        ...chart.options.animation,
        duration: 1100,
        animateRotate: true,
        animateScale: false
    };
    chart.data.labels = labels;
    chart.data.datasets[0].data = values;
    chart.data.datasets[0].backgroundColor = colors;
    chart.update();
}

function animateBpaDashboardStatusChart(root, incoming) {
    const canvas = root.querySelector("#statusChart");
    const chart = canvas && window.Chart?.getChart(canvas);
    const incomingCanvas = incoming.querySelector("#statusChart");
    if (!chart || !incomingCanvas) return;

    const values = JSON.parse(incomingCanvas.dataset.chartValues || "null");
    if (
        !Array.isArray(values) ||
        values.length !== chart.data.datasets[0]?.data?.length ||
        !values.every(Number.isFinite)
    ) {
        throw new Error("Data carta status dashboard tidak sah.");
    }

    chart.options.animation = {
        ...chart.options.animation,
        duration: 1300,
        easing: "easeOutCubic"
    };
    const stepSize = Math.max(...values) >= 2 ? 2 : 1;
    if (chart.options.scales?.y?.ticks) {
        chart.options.scales.y.ticks.stepSize = stepSize;
    }
    chart.data.datasets[0].data = values;
    chart.update();
}

function syncUppDashboardYearControls(root, year, updateParticipantCharts = false) {
    if (root.dataset.dashboardUnit !== "UPP") return;

    const selectedYear = String(year || "semua");
    const programYearSelect = root.querySelector(
        ".bpa-upp-program-year-control #bpa-unit-dashboard-year"
    );
    if (programYearSelect && programYearSelect.value !== selectedYear) {
        programYearSelect.value = selectedYear;
    }
    if (programYearSelect) refreshBpaUnitDashboardYearSelect(programYearSelect);

    const participantYearSelect = root.querySelector("#participantYearSelect");
    if (participantYearSelect) {
        const participantYear = selectedYear === "semua" ? "" : selectedYear;
        if (
            participantYear &&
            ![...participantYearSelect.options].some(option => option.value === participantYear)
        ) {
            participantYearSelect.add(new Option(participantYear, participantYear));
        }

        const changed = participantYearSelect.value !== participantYear;
        if (changed) {
            participantYearSelect.value = participantYear;
            if (updateParticipantCharts) {
                participantYearSelect.dispatchEvent(new CustomEvent("change", {
                    bubbles: true,
                    detail: { source: "program" }
                }));
            }
        }
    }

    bpaDashboardProgramYear = selectedYear;
    bpaParticipantDashboardYear = selectedYear;
}

async function updateUppDashboardContentYear(root, year) {
    const dashboard = root.querySelector("#uppProgramDashboard");
    const yearSelect = root.querySelector("#bpa-unit-dashboard-year");
    const subtitle = root.querySelector(".bpa-upp-program-toolbar .small-muted");
    if (!dashboard || !yearSelect || !subtitle) {
        throw new Error("Kandungan program dashboard UPP tidak ditemui.");
    }

    uppDashboardContentController?.abort();
    const controller = new AbortController();
    uppDashboardContentController = controller;
    dashboard.setAttribute("aria-busy", "true");
    root.querySelector("[data-upp-dashboard-year-error]")?.remove();

    try {
        const url = window.appUrl(
            `/api/bpa/upp/dashboard-content?tahun=${encodeURIComponent(year)}`
        );
        const response = await fetch(url, {
            signal: controller.signal,
            headers: { "X-Requested-With": "XMLHttpRequest" }
        });
        if (!response.ok) {
            throw new Error(`Ringkasan program UPP gagal dimuatkan (HTTP ${response.status}).`);
        }

        const result = await response.json();
        const selectedYearLabel = String(result.year);
        const selectedYear = selectedYearLabel === "semua"
            ? "semua"
            : Number(selectedYearLabel);
        if (
            !result.success ||
            typeof result.html !== "string" ||
            (selectedYear !== "semua" &&
                (!Number.isInteger(selectedYear) || selectedYear <= 0))
        ) {
            throw new Error(result.error || "Respons ringkasan program UPP tidak sah.");
        }

        const incoming = document.createElement("div");
        incoming.innerHTML = result.html;
        const content = incoming.querySelector(
            '.bpa-unit-program-dashboard-content[data-dashboard-unit="UPP"]'
        );
        if (!content) {
            throw new Error("Kandungan tahun baharu dashboard UPP tidak ditemui.");
        }
        if (controller.signal.aborted || !root.isConnected || root.dataset.dashboardUnit !== "UPP") {
            return;
        }

        const numberSelector = ".card-kpi .kpi-number, .card-kpi .kpi-sub-number";
        const previousNumbers = [...dashboard.querySelectorAll(numberSelector)]
            .map(element => element.textContent);
        dashboard.replaceChildren(content);
        animateBpaDashboardYearSections(dashboard);
        subtitle.textContent = `Ringkasan program + progress SKU UPP (${selectedYearLabel === "semua" ? "Semua" : selectedYear})`;
        animateBpaDashboardKpiNumbers(
            dashboard,
            numberSelector,
            undefined,
            previousNumbers,
            { smoothMissingValues: true }
        );

        const availableYears = Array.isArray(result.availableYears)
            ? result.availableYears
                .map(Number)
                .filter(value => Number.isInteger(value) && value > 0)
            : [];
        if (selectedYear !== "semua" && !availableYears.includes(selectedYear)) availableYears.push(selectedYear);
        availableYears.sort((a, b) => b - a);

        const currentOptions = [...yearSelect.options].map(option => option.value);
        const nextValues = ["semua", ...availableYears.map(String)];
        if (JSON.stringify(currentOptions) !== JSON.stringify(nextValues)) {
            yearSelect.replaceChildren(new Option("Semua", "semua"), ...availableYears.map(availableYear => {
                const option = document.createElement("option");
                option.value = String(availableYear);
                option.textContent = String(availableYear);
                return option;
            }));
        }
        yearSelect.value = String(selectedYear);
        yearSelect.dataset.currentYear = String(selectedYearLabel);
        yearSelect.dataset.availableYears = JSON.stringify(availableYears);
        root.dataset.uppProgramDataYear = String(selectedYear);

        const currentUrl = new URL(window.location.href);
        currentUrl.searchParams.set("tahun", String(selectedYear));
        window.history.replaceState(window.history.state, "", currentUrl.href);
    } catch (error) {
        if (error.name === "AbortError") return;
        console.error("UPP dashboard year update error:", error);
        const alert = document.createElement("div");
        alert.className = "alert alert-danger py-2";
        alert.setAttribute("role", "alert");
        alert.dataset.uppDashboardYearError = "";
        alert.textContent = error.message || "Ringkasan program UPP gagal dimuatkan.";
        root.querySelector(".bpa-upp-dashboard-page-switcher-toolbar")?.after(alert);
    } finally {
        if (uppDashboardContentController === controller) {
            uppDashboardContentController = null;
            dashboard.removeAttribute("aria-busy");
        }
    }
}

function updateBpaUnitDashboardYearInPlace(
    root,
    incoming,
    unit,
    year,
    previousNumbers,
    signal
) {
    const incomingProgramContent = incoming.querySelector(
        ".bpa-unit-program-dashboard-content"
    );
    const programContent = root.querySelector(
        ".bpa-unit-dashboard-page--program .bpa-unit-program-dashboard-content"
    );
    const transfer = programContent?.bpaDashboardSummaryTransfer;
    const summaryElements = getBpaUnitDashboardSummaryElements(incomingProgramContent);
    if (!programContent || !transfer || !summaryElements) {
        throw new Error("Ringkasan tahun papan pemuka unit tidak lengkap.");
    }

    const incomingElements = [
        ...summaryElements.kpiRows,
        summaryElements.progressCard,
        summaryElements.programCardsRow
    ];
    if (incomingElements.length !== transfer.elements.length) {
        throw new Error("Struktur ringkasan tahun papan pemuka unit tidak sepadan.");
    }

    transfer.elements.forEach((entry, index) => {
        const replacement = incomingElements[index].cloneNode(true);
        entry.element.replaceWith(replacement);
        entry.element = replacement;
    });
    ["data-dashboard-unit", "data-dashboard-year"].forEach(attribute => {
        if (incomingProgramContent.hasAttribute(attribute)) {
            programContent.setAttribute(
                attribute,
                incomingProgramContent.getAttribute(attribute)
            );
        } else {
            programContent.removeAttribute(attribute);
        }
    });

    if (signal.aborted || !root.isConnected) return;
    window.updateUnitDashboardParticipantYear(unit, String(year));
    animateBpaDashboardKpiNumbers(
        root,
        undefined,
        undefined,
        previousNumbers,
        { smoothMissingValues: true }
    );
    animateBpaDashboardYearSections(root);
    bpaDashboardProgramYear = String(year);
    bpaParticipantDashboardYear = String(year);
    [...(bpaDashboardCache?.keys() || [])].forEach(key => {
        if (String(key).startsWith(`${unit}:`)) {
            bpaDashboardCache.delete(key);
        }
    });

    const url = new URL(window.location.href);
    if (year === "semua") url.searchParams.set("tahun", "semua");
    else url.searchParams.delete("tahun");
    window.history.replaceState(window.history.state, "", url.href);
}

async function updateBpaDashboardYear(year) {
    const root = pageContent?.querySelector(".bpa-shell-page");
    if (!root) return;

    const unit = root.dataset.dashboardUnit
        || new URL(window.location.href).searchParams.get("unit")
        || "BPA";
    if (unit === "UPP") {
        await updateUppDashboardContentYear(root, year);
        return;
    }
    const target = unit === "BPA"
        ? window.appUrl(`/bpa/dashboard?unit=BPA&tahun=${encodeURIComponent(year)}`)
        : window.appUrl(`/bpa/dashboard?unit=${encodeURIComponent(unit)}&tahun=${encodeURIComponent(year)}`);
    const numberSelector =
        ".card-kpi .kpi-number, .kpi-row .kpi-number, .kpi-sub-number, " +
        ".summary-number, .pie-center-number";
    const previousNumbers = [...root.querySelectorAll(numberSelector)]
        .map(element => element.textContent);

    bpaDashboardYearController?.abort();
    const controller = new AbortController();
    bpaDashboardYearController = controller;
    root.setAttribute("aria-busy", "true");

    try {
        resetCustomSelects(root);
        const response = await fetch(target, {
            signal: controller.signal,
            headers: {
                "X-Requested-With": "XMLHttpRequest",
                "X-BPA-DASHBOARD-UNIT": unit
            }
        });
        if (!response.ok) {
            throw new Error(`Dashboard tahun ${year} gagal dimuatkan (HTTP ${response.status}).`);
        }

        const parsedPage = new DOMParser().parseFromString(await response.text(), "text/html");
        const incoming = parsedPage.querySelector("main.main-content .bpa-shell-page");
        if (!incoming) {
            throw new Error("Kandungan dashboard tahun baharu tidak ditemui.");
        }
        if (controller.signal.aborted) return;

        if (
            unit !== "BPA" &&
            unit !== "UPP" &&
            bpaParticipantChartUnits.has(unit) &&
            bpaDashboardActivePage === "peserta"
        ) {
            updateBpaUnitDashboardYearInPlace(
                root,
                incoming,
                unit,
                year,
                previousNumbers,
                controller.signal
            );
            return;
        }

        let updatedBpaSkuDashboard = null;
        if (unit === "BPA") {
            const currentSkuDashboard = root.querySelector(".sku-dashboard");
            const incomingSkuDashboard = incoming.querySelector(".sku-dashboard");
            if (currentSkuDashboard && incomingSkuDashboard) {
                updatedBpaSkuDashboard = incomingSkuDashboard.cloneNode(true);
                currentSkuDashboard.replaceWith(updatedBpaSkuDashboard);
                animateBpaProgramListElement(
                    updatedBpaSkuDashboard,
                    "bpa-dashboard-content-enter"
                );
            }
        }

        if (unit === "BPA") {
            const incomingNumbers = [...incoming.querySelectorAll(numberSelector)];
            root.querySelectorAll(numberSelector).forEach((element, index) => {
                if (incomingNumbers[index]) {
                    element.textContent = incomingNumbers[index].textContent;
                }
            });
            const numberAnimation = animateBpaDashboardKpiNumbers(
                root,
                numberSelector,
                undefined,
                previousNumbers
            );
            await new Promise(resolve => window.requestAnimationFrame(resolve));
            if (controller.signal.aborted || !root.isConnected) return;
            animateBpaDashboardStatusChart(root, incoming);
            updateBpaDashboardUnitChart(root, incoming);
            await numberAnimation;
        }
        if (controller.signal.aborted || !root.isConnected) return;

        const preservedChartCanvases = unit === "BPA"
            ? new Map(["unitChart", "statusChart"]
                .map(id => [id, root.querySelector(`#${id}`)])
                .filter(([, canvas]) => canvas))
            : new Map();
        root.querySelectorAll("canvas").forEach(canvas => {
            if (unit === "BPA" && ["unitChart", "statusChart"].includes(canvas.id)) return;
            const chart = window.Chart?.getChart(canvas);
            if (chart) chart.destroy();
        });
        const scrollTop = pageContent?.scrollTop || 0;
        const replacement = document.createDocumentFragment();
        Array.from(incoming.childNodes).forEach(node => {
            replacement.append(node.cloneNode(true));
        });
        preservedChartCanvases.forEach((canvas, id) => {
            replacement.querySelector(`#${id}`)?.replaceWith(canvas);
        });
        if (updatedBpaSkuDashboard) {
            replacement.querySelector(".sku-dashboard")?.replaceWith(updatedBpaSkuDashboard);
        }
        root.replaceChildren(replacement);
        root.dataset.dashboardUnit = unit;
        root.dataset.dashboardInitialUnit = unit;

        parsedPage.querySelectorAll("script:not([src])").forEach(script => {
            new Function(script.textContent)();
        });

        const url = new URL(window.location.href);
        url.searchParams.delete("tahun");
        if (unit !== "BPA") {
            url.searchParams.set("unit", unit);
        } else {
            url.searchParams.delete("unit");
        }
        window.history.replaceState(window.history.state, "", url.href);

        if (pageContent) pageContent.scrollTop = scrollTop;
        [...(bpaDashboardCache?.keys() || [])].forEach(key => {
            if (String(key).startsWith(`${unit}:`)) {
                bpaDashboardCache.delete(key);
            }
        });
        initializeCustomSelects();
        if (unit !== "BPA" && unit !== "UPP") {
            await initializeBpaUnitParticipantCharts(root, unit, String(year));
            setBpaUnitDashboardYearOptions(root, "peserta");
        }
        if (unit !== "BPA") {
            animateBpaDashboardKpiNumbers(
                root,
                numberSelector,
                undefined,
                previousNumbers,
                { smoothMissingValues: true }
            );
            if (unit !== "UPP") animateBpaDashboardYearSections(root);
        }
    } catch (error) {
        if (error.name !== "AbortError") {
            console.error("Dashboard year update error:", error);
            showBpaDashboardError(root, error);
        }
    } finally {
        if (bpaDashboardYearController === controller) {
            bpaDashboardYearController = null;
            root.removeAttribute("aria-busy");
        }
    }
}

window.updateBpaDashboardYear = updateBpaDashboardYear;

async function loadBpaDashboard(unit, year) {
    const cacheKey = `${unit}:${year}`;
    const cached = bpaDashboardCache.get(cacheKey);
    if (cached) return cached;

    const url = unit === "UPP"
        ? window.appUrl("/upp-dashboard")
        : unit === "BPA"
        ? window.appUrl(`/bpa/dashboard?unit=BPA&tahun=${encodeURIComponent(year)}`)
        : window.appUrl(`/bpa/dashboard?unit=${encodeURIComponent(unit)}&tahun=${encodeURIComponent(year)}`);
    const response = await fetch(url, {
        headers: { "X-BPA-DASHBOARD-UNIT": unit }
    });
    if (!response.ok) {
        throw new Error(`Papan pemuka ${unit} tidak dapat dimuatkan (HTTP ${response.status}).`);
    }

    const parsedPage = new DOMParser().parseFromString(await response.text(), "text/html");
    const dashboard = unit === "UPP"
        ? parsedPage.querySelector("main.main-content .dashboard-page")
        : parsedPage.querySelector("main.main-content .bpa-shell-page");
    if (!dashboard) {
        throw new Error(`Kandungan papan pemuka ${unit} tiada dalam respons.`);
    }

    const result = {
        markup: dashboard.innerHTML,
        styles: [...parsedPage.querySelectorAll("head style[data-bpa-page-style]")]
            .map(style => style.cloneNode(true)),
        scripts: [...parsedPage.querySelectorAll("script[data-bpa-page-script]")]
            .filter(script => !script.src)
            .map(script => script.cloneNode(true))
    };
    bpaDashboardCache.set(cacheKey, result);
    return result;
}

async function loadBpaUppDashboardContent(year) {
    const url = window.appUrl(
        `/api/bpa/upp/dashboard-content?tahun=${encodeURIComponent(year)}`
    );
    const response = await fetch(url);
    if (!response.ok) {
        throw new Error(`Kandungan program dashboard UPP gagal dimuatkan (HTTP ${response.status}).`);
    }

    const content = await response.json();
    if (!content.success || typeof content.html !== "string") {
        throw new Error(content.error || "Kandungan program dashboard UPP tidak sah.");
    }
    return content;
}

function ensureUppDashboardData(root, mode) {
    const fullDataReady = root.dataset.uppDashboardDataReady === "true";
    const requestedModeReady = mode === "participants"
        ? root.dataset.uppParticipantDataReady === "true" || fullDataReady
        : fullDataReady;
    if (requestedModeReady) {
        window.setDashboardMode?.(mode, true);
        return Promise.resolve(true);
    }
    if (root.uppDashboardDataPromise) return root.uppDashboardDataPromise;

    const promise = (async () => {
        root.setAttribute("aria-busy", "true");
        root.querySelector("[data-upp-chart-load-error]")?.remove();

        try {
            if (typeof window.initializeDashboard !== "function") {
                throw new Error("Dashboard peserta UPP tidak dapat dimulakan.");
            }
            const resetToDefault =
                root.dataset.uppParticipantDataReady !== "true" &&
                root.dataset.uppDashboardDataReady !== "true";
            const participantOnly =
                mode === "participants" &&
                root.dataset.uppDashboardDataReady !== "true";
            window.__bpaUppDataProfile = {};
            const loaded = await window.initializeDashboard(
                true,
                resetToDefault,
                true,
                { initialMode: mode, participantOnly }
            );
            if (!loaded) return false;
            window.setDashboardMode?.(mode, true);
            return true;
        } catch (error) {
            console.error("UPP dashboard data error:", error);
            const alert = document.createElement("div");
            alert.className = "alert alert-danger mb-3";
            alert.setAttribute("role", "alert");
            alert.dataset.uppChartLoadError = "";
            alert.textContent = error.message || "Carta dashboard UPP gagal dimuatkan.";
            root.querySelector("#chartsSection")?.before(alert);
            return false;
        } finally {
            root.removeAttribute("aria-busy");
        }
    })();
    root.uppDashboardDataPromise = promise;
    const clearPromise = () => {
        if (root.uppDashboardDataPromise === promise) {
            root.uppDashboardDataPromise = null;
        }
    };
    promise.then(clearPromise, clearPromise);
    return promise;
}

function ensureUppProgramContent(root) {
    const dashboard = root.querySelector("#uppProgramDashboard");
    const yearSelect = root.querySelector("#bpa-unit-dashboard-year");
    const subtitle = root.querySelector(".bpa-upp-program-toolbar .small-muted");
    if (!dashboard || !yearSelect || !subtitle) {
        console.error("UPP program content controls are missing.");
        return Promise.resolve(false);
    }
    const year = yearSelect.value || String(new Date().getFullYear());
    if (root.dataset.uppProgramDataYear === year) return Promise.resolve(true);
    if (root.uppProgramContentPromise) return root.uppProgramContentPromise;

    const promise = (async () => {
        root.querySelectorAll("[data-upp-program-load-error]").forEach(alert => {
            alert.remove();
        });
        dashboard.setAttribute("aria-busy", "true");
        yearSelect.disabled = true;
        dashboard.innerHTML = `
            <div class="dashboard-loading-state" role="status" aria-live="polite">
                <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
                Memuatkan ringkasan program UPP...
            </div>
        `;
        try {
            const content = await loadBpaUppDashboardContent(year);
            const selectedYearLabel = String(content.year);
            const selectedYear = selectedYearLabel === "semua"
                ? "semua"
                : Number(selectedYearLabel);
            if (
                !content.success ||
                typeof content.html !== "string" ||
                (selectedYear !== "semua" &&
                    (!Number.isInteger(selectedYear) || selectedYear <= 0))
            ) {
                throw new Error(content.error || "Kandungan program dashboard UPP tidak sah.");
            }
            if (!root.isConnected || root.dataset.dashboardUnit !== "UPP") {
                return false;
            }

            const incoming = document.createElement("div");
            incoming.innerHTML = content.html;
            const programContent = incoming.querySelector(
                '.bpa-unit-program-dashboard-content[data-dashboard-unit="UPP"]'
            );
            if (!programContent) {
                throw new Error("Kandungan program dashboard UPP tidak ditemui.");
            }
            const numberSelector = ".card-kpi .kpi-number, .card-kpi .kpi-sub-number";
            const previousNumbers = [...dashboard.querySelectorAll(numberSelector)]
                .map(element => element.textContent);
            dashboard.replaceChildren(programContent);
            if (bpaDashboardActivePage === "peserta") {
                setBpaUnitDashboardSummaryPlacement(root, "peserta");
            }
            subtitle.textContent = `Ringkasan program + progress SKU UPP (${selectedYearLabel === "semua" ? "Semua" : selectedYear})`;

            const availableYears = Array.isArray(content.availableYears)
                ? content.availableYears
                    .map(Number)
                    .filter(value => Number.isInteger(value) && value > 0)
                : [];
            if (selectedYear !== "semua" && !availableYears.includes(selectedYear)) availableYears.push(selectedYear);
            availableYears.sort((a, b) => b - a);
            yearSelect.replaceChildren(new Option("Semua", "semua"), ...availableYears.map(availableYear => {
                const option = document.createElement("option");
                option.value = String(availableYear);
                option.textContent = String(availableYear);
                return option;
            }));
            yearSelect.value = String(selectedYear);
            yearSelect.dataset.currentYear = String(selectedYearLabel);
            yearSelect.dataset.availableYears = JSON.stringify(availableYears);
            root.dataset.uppProgramDataYear = String(selectedYear);
            animateBpaDashboardKpiNumbers(
                dashboard,
                numberSelector,
                undefined,
                previousNumbers,
                { smoothMissingValues: true }
            );
            return true;
        } catch (error) {
            console.error("UPP program content error:", error);
            const alert = document.createElement("div");
            alert.className = "alert alert-danger mb-0";
            alert.setAttribute("role", "alert");
            alert.dataset.uppProgramLoadError = "";
            alert.textContent = error.message || "Ringkasan program UPP gagal dimuatkan.";
            dashboard.replaceChildren(alert.cloneNode(true));
            root.querySelector('[data-bpa-unit-dashboard-page="peserta"]:not([hidden])')
                ?.append(alert);
            return false;
        } finally {
            dashboard.removeAttribute("aria-busy");
            yearSelect.disabled = false;
        }
    })();
    root.uppProgramContentPromise = promise;
    const clearPromise = () => {
        if (root.uppProgramContentPromise === promise) {
            root.uppProgramContentPromise = null;
        }
    };
    promise.then(clearPromise, clearPromise);
    return promise;
}

function animateBpaDashboardKpiNumbers(
    root,
    selector = ".card-kpi .kpi-number, .kpi-row .kpi-number, .kpi-sub-number, " +
        ".summary-number, .pie-center-number",
    durationOverride,
    startValues,
    { smoothMissingValues = false, includeUnitChartNumbers = false } = {}
) {
    const duration = Number.isFinite(durationOverride)
        ? durationOverride
        : window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 450 : 800;
    const animations = [];
    root.querySelectorAll(selector).forEach((element, index) => {
        if (!includeUnitChartNumbers && element.closest(".bpa-unit-participant-charts")) return;

        bpaKpiNumberAnimationStates.get(element)?.cancel();
        const target = element.textContent;
        const start = startValues?.[index];
        const numericPattern = /^([^0-9-]*)(-?\d[\d,]*(?:\.\d+)?)([^0-9]*)$/;
        const targetParts = target.trim().match(numericPattern);
        const startParts = typeof start === "string"
            ? start.trim().match(numericPattern)
            : null;
        const targetValue = targetParts
            ? Number(targetParts[2].replace(/,/g, ""))
            : NaN;
        const startValue = startParts
            ? Number(startParts[2].replace(/,/g, ""))
            : NaN;

        const hasStartValue = startParts && Number.isFinite(startValue);
        const startAnimation = updateValue => {
            animations.push(new Promise(resolve => {
                const ariaLabel = element.getAttribute("aria-label");
                let frameId = null;
                let settled = false;
                let animationState;
                const finish = () => {
                    if (frameId !== null) {
                        window.cancelAnimationFrame(frameId);
                        frameId = null;
                    }
                    if (bpaKpiNumberAnimationStates.get(element) === animationState) {
                        bpaKpiNumberAnimationStates.delete(element);
                        if (ariaLabel === null) {
                            element.removeAttribute("aria-label");
                        } else {
                            element.setAttribute("aria-label", ariaLabel);
                        }
                    }
                    if (!settled) {
                        settled = true;
                        resolve();
                    }
                };
                animationState = { cancel: finish };
                bpaKpiNumberAnimationStates.set(element, animationState);
                element.setAttribute("aria-label", target);

                const startedAt = performance.now();
                const animate = now => {
                    frameId = null;
                    if (bpaKpiNumberAnimationStates.get(element) !== animationState) {
                        finish();
                        return;
                    }
                    if (updateValue(now, startedAt)) {
                        finish();
                    } else {
                        frameId = window.requestAnimationFrame(animate);
                    }
                };
                frameId = window.requestAnimationFrame(animate);
            }));
        };

        if (
            targetParts &&
            Number.isFinite(targetValue) &&
            (hasStartValue || smoothMissingValues)
        ) {
            const animationStartValue = hasStartValue ? startValue : 0;
            if (animationStartValue === targetValue) {
                element.textContent = target;
                return;
            }

            const decimalPlaces = (targetParts[2].split(".")[1] || "").length;
            const useGrouping = targetParts[2].includes(",") || startParts?.[2].includes(",") === true;
            const formatValue = value => {
                const [integer, fraction] = value.toFixed(decimalPlaces).split(".");
                const formattedInteger = useGrouping
                    ? integer.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
                    : integer;
                return `${targetParts[1]}${formattedInteger}` +
                    `${fraction === undefined ? "" : `.${fraction}`}${targetParts[3]}`;
            };
            element.textContent = formatValue(animationStartValue);
            startAnimation((now, startedAt) => {
                const progress = Math.min((now - startedAt) / duration, 1);
                const easedProgress = progress * progress * (3 - 2 * progress);
                const value = animationStartValue +
                    (targetValue - animationStartValue) * easedProgress;
                element.textContent = progress < 1 ? formatValue(value) : target;
                return progress >= 1;
            });
            return;
        }

        if (smoothMissingValues) {
            element.textContent = target;
            return;
        }

        const digitCount = (target.match(/\d/g) || []).length;
        if (!digitCount) return;

        startAnimation((now, startedAt) => {
            const progress = Math.min((now - startedAt) / duration, 1);
            let digitIndex = 0;
            element.textContent = target.replace(/\d/g, digit => {
                const lockAt = .55 + ((digitIndex + 1) / digitCount) * .4;
                digitIndex += 1;
                if (progress >= lockAt) return digit;

                const randomDigit = Math.floor(Math.random() * 9);
                return String(randomDigit >= Number(digit) ? randomDigit + 1 : randomDigit);
            });
            return progress >= 1;
        });
    });
    return Promise.all(animations);
}

function animateBpaDashboardCards(root) {
    const container = root.querySelector(":scope > .container, :scope > .container-fluid");
    if (!container) return;

    animateDashboardEntryElements(
        container.querySelectorAll(".card, .stat-card")
    );
}

function getBpaUnitProgramDashboardCards(root) {
    const dashboard = root.querySelector(".bpa-unit-program-dashboard-content");
    if (!dashboard) return [];

    return [
        ...dashboard.querySelectorAll(
            ":scope > .card.shadow-sm.border-0.mb-3, " +
            ":scope > .row.g-3:not(.mb-3) > [class*=\"col-\"] > .card"
        )
    ];
}

function animateBpaDashboardYearSections(root) {
    const sections = getBpaDashboardYearSections(root);

    sections.forEach((section, index) => {
        animateBpaProgramListElement(section, "bpa-dashboard-content-enter", index * 45);
    });
}

function getBpaDashboardYearSections(root) {
    return [...root.querySelectorAll(".bpa-unit-card-header")]
        .filter(header => {
            const title = header.querySelector("h5")?.textContent.trim() || "";
            return title.startsWith("Progress SKU")
                || title.startsWith("10 Program Terkini")
                || title === "Program Akan Datang";
        })
        .map(header => header.closest(".card"))
        .filter(Boolean);
}

function animateDashboardEntryElements(elements, { paused = false } = {}) {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const orderedElements = [...new Set(elements)]
        .filter(element => element?.getClientRects().length > 0)
        .sort((first, second) => {
            const firstRect = first.getBoundingClientRect();
            const secondRect = second.getBoundingClientRect();
            const rowDifference = firstRect.top - secondRect.top;
            return Math.abs(rowDifference) > 1
                ? rowDifference
                : firstRect.left - secondRect.left;
        });

    return orderedElements.map((element, index) => {
        const isChartCard = element.matches(".chart-card, .bpa-unit-combined-chart-card");
        const useReducedMotion = reducedMotion && !isChartCard;
        const animation = element.animate(
            [
                { opacity: 0, transform: "translateY(12px)" },
                { opacity: 1, transform: "translateY(0)" }
            ],
            {
                duration: useReducedMotion ? 180 : 350,
                delay: element.matches(".bpa-unit-combined-chart-card")
                    ? 0
                    : index * 40,
                easing: "cubic-bezier(.2, .75, .25, 1)",
                fill: "both"
            }
        );
        if (paused) animation.pause();
        animation.addEventListener("finish", () => animation.cancel(), { once: true });
        return animation;
    });
}

function animateBpaDashboardParticipantCards(
    root,
    { includeDashboardCards = false, paused = false } = {}
) {
    const participantPage = root.querySelector(
        '[data-bpa-unit-dashboard-page="peserta"]'
    );
    if (!participantPage) return [];

    return animateDashboardEntryElements(
        participantPage.querySelectorAll(includeDashboardCards
            ? ".bpa-unit-combined-chart-card, .card, .chart-card, .dashboard-legend-card"
            : ".bpa-unit-combined-chart-card, .chart-card, .dashboard-legend-card"),
        { paused }
    );
}

function animateUppDashboardEntry(root) {
    const programDashboard = root.querySelector("#uppProgramDashboard");
    if (!programDashboard) return;

    const programCards = [
        ...programDashboard.querySelectorAll(".card-kpi"),
        ...programDashboard.querySelectorAll(
            ".bpa-unit-program-dashboard-content > .card.shadow-sm.border-0.mb-3, " +
            ".bpa-unit-program-dashboard-content > .row.g-3:not(.mb-3) > [class*=\"col-\"] > .card"
        )
    ];
    animateDashboardEntryElements(programCards);
}

function animateUppPieChart(root) {
    const canvas = root.querySelector("#pieChart");
    const chart = canvas && window.Chart?.getChart(canvas);
    if (!chart || !canvas.isConnected) {
        return;
    }

    chart.reset();
    chart.update();
}

function animateBpaDashboardTitle(root) {
    const container = root.querySelector(":scope > .container, :scope > .container-fluid");
    const titleCard = container?.querySelector(":scope > .d-flex.justify-content-between.align-items-center.mb-3");
    const titleText =
        root.querySelector(".bpa-upp-dashboard-title-copy") ||
        titleCard?.firstElementChild;
    if (!titleText) return;

    titleText.classList.remove("bpa-dashboard-title-enter");
    void titleText.offsetWidth;
    titleText.classList.add("bpa-dashboard-title-enter");
    titleText.addEventListener("animationend", () => {
        titleText.classList.remove("bpa-dashboard-title-enter");
    }, { once: true });
}

function animateBpaUppParticipantToolbarControls(root) {
    const controls = getBpaUppParticipantToolbarControls(root);

    controls.forEach((control, index) => {
        animateBpaProgramListElement(
            control,
            "bpa-dashboard-toolbar-control-enter",
            index * 35,
            { immediate: true }
        );
    });
}

function getBpaUppParticipantToolbarControls(root) {
    return [
        root.querySelector(
            ".bpa-upp-participant-chart-tools .bpa-upp-unit-action"
        )
    ].filter(control => control?.getClientRects().length > 0);
}

function animateBpaDashboardEntry(
    root,
    {
        includeDashboard = true,
        includeSelector = true,
        includeDashboardCards = true,
        kpiStartValues,
        smoothMissingKpiValues = false,
        paused = false
    } = {}
) {
    if (!root?.classList.contains("bpa-dashboard-content")) return [];

    const toolbar = root.parentElement?.querySelector(":scope > .bpa-dashboard-selector");
    const visibleElements = elements =>
        [...elements].filter(element => element.getClientRects().length > 0);
    const targets = [];

    if (includeSelector && toolbar?.matches(".bpa-dashboard-selector")) {
        targets.push(...visibleElements(toolbar.querySelectorAll(".bpa-dashboard-card")));
    }

    if (includeDashboard) {
        const container = root.querySelector(":scope > .container, :scope > .container-fluid");
        const dashboardToolbar = container?.querySelector(
            ":scope > .bpa-admin-toolbar, " +
            ":scope > .bpa-unit-dashboard-toolbar, " +
            ":scope > .d-flex.justify-content-between.align-items-center.mb-3"
        );
        if (dashboardToolbar) targets.push(dashboardToolbar);
        if (includeDashboardCards) {
            targets.push(...visibleElements(root.querySelectorAll(
                ".kpi-row .kpi-card, .row.g-3.mb-3 .card-kpi"
            )));
            targets.push(...visibleElements(root.querySelectorAll(
                ".bpa-admin-chart-grid .bpa-admin-chart-card, " +
                ".row.g-4.mb-4 > [class*=\"col-\"] > .card"
            )));
            targets.push(...visibleElements(getBpaDashboardYearSections(root)));

            const skuDashboard = container?.querySelector(":scope > .sku-dashboard");
            if (skuDashboard?.getClientRects().length > 0) targets.push(skuDashboard);
        }
    }

    if (!targets.length) targets.push(root);

    if (includeDashboard) {
        animateBpaDashboardKpiNumbers(
            root,
            undefined,
            undefined,
            kpiStartValues,
            { smoothMissingValues: smoothMissingKpiValues }
        );
    }

    return animateDashboardEntryElements(targets, { paused });
}

function animatePageEntry(root) {
    if (!root) return;

    const legacyEntryClasses = [
        "bpa-dashboard-title-enter",
        "bpa-dashboard-content-enter",
        "bpa-dashboard-sku-enter",
        "bpa-dashboard-toolbar-control-enter",
        "bpa-upp-dashboard-enter",
        "bpa-upp-chart-area-enter",
        "bpa-upp-mode-title-enter",
        "bpa-upp-mode-control-enter",
        "budget-table-enter",
        "program-report-enter",
        "sku-table-enter"
    ];
    const legacyEntrySelector = legacyEntryClasses.map(className => `.${className}`).join(", ");
    const legacyEntryElements = [
        ...(root.matches(legacyEntrySelector) ? [root] : []),
        ...root.querySelectorAll(legacyEntrySelector)
    ];
    legacyEntryElements.forEach(element => element.classList.remove(...legacyEntryClasses));
    document.body.classList.remove("app-sidebar-page-navigation");

    const visible = element => element.getClientRects().length > 0;
    const surfaceSelector = [
        ".content-card",
        ".card",
        ".dataset-card",
        ".stat-card",
        ".kpi-card",
        ".chart-card",
        ".bpa-unit-combined-chart-card",
        ".table-card",
        ".table-wrapper"
    ].join(", ");
    const targetSelector = [
        ".bpa-dashboard-selector > .bpa-dashboard-card",
        "[data-recipient-participant-view]",
        ".recipient-participant-title",
        ".budget-page-header",
        ".bpa-admin-toolbar",
        ".bpa-unit-dashboard-toolbar",
        ".bpa-upp-dashboard-title",
        ".dataset-toolbar",
        ".d-flex.justify-content-between.align-items-center.mb-3",
        ".budget-filter-heading",
        ".sku-filter-heading",
        ".program-filter-heading",
        "h1, h2, h3, h4",
        surfaceSelector
    ].join(", ");
    const candidates = [...root.querySelectorAll(targetSelector)].filter(visible);
    const candidateSet = new Set(candidates);
    const targets = candidates.filter(element => {
        let ancestor = element.parentElement;
        while (ancestor && ancestor !== root) {
            if (candidateSet.has(ancestor)) return false;
            ancestor = ancestor.parentElement;
        }
        return true;
    });

    if (!targets.length) {
        targets.push(...[...root.children].filter(visible));
    }

    targets.sort((first, second) => {
        if (first === second) return 0;
        return first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
    });

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    targets.forEach((element, index) => {
        const animation = element.animate(
            [
                { opacity: 0, transform: "translateY(12px)" },
                { opacity: 1, transform: "translateY(0)" }
            ],
            {
                duration: reducedMotion ? 180 : 350,
                delay: element.matches(".bpa-unit-combined-chart-card") ? 0 : index * 35,
                easing: "cubic-bezier(.2, .75, .25, 1)",
                fill: "both"
            }
        );
        animation.addEventListener("finish", () => animation.cancel(), { once: true });
    });
}

async function selectBpaDashboard(unit, toolbar, root, { resetYear = false } = {}) {
    const card = bpaDashboardCards.find(item => item.id === unit);
    if (!card || !toolbar.isConnected || !root.isConnected) return;
    const previousUnit = root.dataset.dashboardUnit || "BPA";
    if (previousUnit === unit) return;
    const switchProfile = {
        from: previousUnit,
        to: unit,
        startedAt: performance.now(),
        stages: {}
    };
    const profileMark = name => {
        switchProfile.stages[name] = Math.round(
            (performance.now() - switchProfile.startedAt) * 10
        ) / 10;
        window.__bpaUnitSwitchProfile = switchProfile;
    };
    profileMark("start");
    const previousDashboardPage = bpaDashboardActivePage;
    bpaDashboardActivePage = unit === "BPA" ? "program" : "peserta";
    uppDashboardContentController?.abort();
    const kpiNumberSelector =
        ".card-kpi .kpi-number, .kpi-row .kpi-number, .kpi-sub-number, " +
        ".summary-number, .pie-center-number";
    const unitProgramKpiNumberSelector =
        ".bpa-unit-program-dashboard-content .card-kpi .kpi-number, " +
        ".bpa-unit-program-dashboard-content .card-kpi .kpi-sub-number";
    const hasMatchingKpiLayout =
        previousUnit !== "BPA" &&
        previousUnit !== "UPP" &&
        unit !== "BPA" &&
        unit !== "UPP";
    const previousKpiNumbers = hasMatchingKpiLayout
        ? [...root.querySelectorAll(kpiNumberSelector)].map(element => element.textContent)
        : undefined;
    const isUppToUnitTransition =
        previousUnit === "UPP" &&
        unit !== "BPA" &&
        unit !== "UPP";
    const isUnitToUnitTransition =
        previousUnit !== unit &&
        previousUnit !== "BPA" &&
        unit !== "BPA";
    const previousChartNumbers =
        isUnitToUnitTransition && unit === "UPP"
            ? [...root.querySelectorAll(
                ".bpa-unit-combined-chart-card .bpa-unit-chart-count-badge:not(#uppRecipientCountBadge), " +
                ".bpa-unit-combined-chart-card #pieTotal"
            )].map(element => element.textContent)
            : undefined;
    const hasMatchingProgramKpiLayout =
        previousUnit !== "BPA" &&
        unit !== "BPA" &&
        (previousUnit !== "UPP" || bpaDashboardActivePage === "program") &&
        (unit !== "UPP" || isUnitToUnitTransition);
    const previousProgramKpiNumbers = hasMatchingProgramKpiLayout
        ? [...root.querySelectorAll(unitProgramKpiNumberSelector)]
            .map(element => element.textContent)
        : undefined;
    const requestedYear = resetYear
        ? String(new Date().getFullYear())
        : bpaDashboardActivePage === "program"
            ? bpaDashboardProgramYear || String(new Date().getFullYear())
            : bpaParticipantDashboardYear ||
                new URL(window.location.href).searchParams.get("tahun")
                || String(new Date().getFullYear());
    const isNonUppUnitTransition =
        previousUnit !== unit && previousUnit !== "UPP" && unit !== "UPP";
    const isBpaUnitEntryTransition = previousUnit !== "BPA" && unit === "BPA";
    const isBpaToUnitEntryTransition =
        previousUnit === "BPA" &&
        unit !== "BPA" &&
        unit !== "UPP";
    const animateIncomingChartNumbers =
        unit === "UPP" &&
        isUnitToUnitTransition &&
        previousUnit !== "UPP" &&
        bpaDashboardActivePage === "peserta";
    toolbar.classList.toggle("bpa-dashboard-selector--instant-unit-switch", isUnitToUnitTransition);

    toolbar.querySelectorAll("[data-bpa-dashboard-unit]").forEach(button => {
        button.disabled = true;
    });

    try {
        if (
            bpaParticipantChartUnits.has(unit) &&
            typeof window.preloadUnitDashboardParticipantRows !== "function"
        ) {
            throw new Error("Data peserta unit tidak dapat dimuatkan.");
        }
        const loadUppProgramContent = unit === "UPP";
        const participantRowsPromise = bpaParticipantChartUnits.has(unit)
            ? window.preloadUnitDashboardParticipantRows(unit)
            : Promise.resolve();
        const [result, uppContent] = await Promise.all([
            loadBpaDashboard(unit, requestedYear),
            loadUppProgramContent
                ? loadBpaUppDashboardContent(requestedYear)
                : Promise.resolve(null),
            participantRowsPromise
        ]);
        profileMark("required_loads_complete");
        const participantLegendCard =
            previousUnit === "UPP" &&
            isUnitToUnitTransition &&
            bpaDashboardActivePage === "peserta"
                ? root.querySelector("#uppDashboardLegendSection .dashboard-legend-card")
                : null;
        const participantChartSection =
            isUnitToUnitTransition &&
            previousUnit !== "UPP" &&
            unit !== "UPP" &&
            bpaDashboardActivePage === "peserta"
                ? root.querySelector(".bpa-unit-dashboard-page--participants .bpa-unit-participant-charts")
                : null;
        participantChartSection?.remove();
        if (previousUnit === "UPP" && isUnitToUnitTransition) {
            const recipientCountBadge = root.querySelector("#uppRecipientCountBadge");
            const recipientBadgeHeader = root.querySelector(
                "#uppRecipientChartsSection .col-xl-8 .card-header-custom"
            );
            if (recipientCountBadge && recipientBadgeHeader) {
                recipientBadgeHeader.append(recipientCountBadge);
            }
            const chartTools = root.querySelector(
                "#chartsSection .bpa-upp-participant-chart-tools"
            );
            const barChartHeader = root.querySelector(
                "#barChartSection .card-header-custom"
            );
            if (chartTools && barChartHeader) {
                chartTools.querySelector(
                    ".bpa-unit-chart-count-badge:not(#uppRecipientCountBadge)"
                )?.removeAttribute("hidden");
                chartTools.querySelectorAll(
                    ".bpa-unit-chart-count-badge:not(#uppRecipientCountBadge), #programChartBackButton"
                ).forEach(control => barChartHeader.append(control));
            }
        }
        const participantChartCards =
            previousUnit === "UPP" &&
            isUnitToUnitTransition &&
            bpaDashboardActivePage === "peserta"
                ? ["pieChartSection", "barChartSection"]
                    .map(sectionId => ({
                        sectionId,
                        card: root.querySelector(
                            `#${sectionId} > .content-card.chart-card`
                        )
                    }))
                    .filter(entry => entry.card)
                : [];
        participantChartCards.forEach(({ card }) => card.remove());
        const participantChartCanvases =
            bpaDashboardActivePage === "peserta" &&
            isUnitToUnitTransition &&
            (previousUnit === "UPP" || unit === "UPP")
                ? [...root.querySelectorAll(
                    ".bpa-unit-dashboard-page--participants #pieChart, " +
                    ".bpa-unit-dashboard-page--participants #barChart"
                )]
                : [];
        const preservedParticipantCountBadge =
            unit === "UPP" && isUnitToUnitTransition
                ? root.querySelector(
                    ".bpa-unit-participant-charts " +
                    ".bpa-unit-chart-count-badge:not(#uppRecipientCountBadge)"
                )
                : null;
        if (participantChartCards.length === 2) {
            participantChartCanvases.length = 0;
        } else if (previousUnit === "UPP") {
            participantChartCanvases.push(
                ...root.querySelectorAll("#chartsSection #pieChart, #chartsSection #barChart")
            );
        }
        participantChartCanvases.forEach(canvas => canvas.remove());
        if (previousUnit === "UPP" && isUnitToUnitTransition) {
            const additionalChartGrid = root.querySelector(
                ".bpa-upp-additional-chart-grid"
            );
            if (additionalChartGrid) {
                bpaUppAdditionalChartGridCache = additionalChartGrid;
                additionalChartGrid.remove();
            }
        }
        if (unit === "BPA") clearBpaUppAdditionalChartGridCache();

        Object.values(window.Chart?.instances || {}).forEach(chart => {
            const canvas = chart?.canvas;
            if (!canvas) return;
            if (
                root.contains(canvas) ||
                canvas.id === "unitChart" ||
                canvas.id === "statusChart"
            ) {
                chart.destroy();
            }
        });

        removeBpaPageStyles();
        result.styles.forEach(style => document.head.append(style.cloneNode(true)));
        root.innerHTML = result.markup;
        profileMark("root_replaced");
        if (unit === "UPP") {
            participantChartCanvases.forEach(canvas => {
                const replacementCanvas = root.querySelector(`#${canvas.id}`);
                if (replacementCanvas) {
                    canvas.hidden = false;
                    replacementCanvas.replaceWith(canvas);
                }
            });
        }
        resetCustomSelects(root);
        root.dataset.dashboardUnit = unit;
        if (
            unit === "UPP" &&
            isUnitToUnitTransition &&
            bpaDashboardActivePage === "peserta"
        ) {
            root.dataset.suppressChartHeaderTransition = "true";
        }
        if (unit !== "UPP") {
            delete root.dataset.uppDashboardInitialized;
            delete root.dataset.uppParticipantDataReady;
            delete root.dataset.uppDashboardDataReady;
            delete root.dataset.uppProgramDataYear;
        }
        root.classList.toggle("dashboard-page", unit === "UPP");
        root.classList.remove("bpa-upp-dashboard-no-preload");
        root.classList.toggle("bpa-upp-dashboard-preloading", unit === "UPP");
        root.classList.toggle("bpa-dashboard-content", unit !== "UPP");
        if (unit === "UPP") {
            root.classList.remove("dashboard-data-pending");
            root.querySelector("#statsSection")?.setAttribute("hidden", "");
            root.querySelector("#chartsSection")?.setAttribute("hidden", "");
        }
        const dashboardTitle = `Dashboard ${unit}`;
        const pageTitle = document.getElementById("pageTitle");
        if (pageTitle) {
            if (previousUnit !== unit) {
                window.typeHeaderTitle(pageTitle, dashboardTitle.toUpperCase());
            }
        }
        document.title = dashboardTitle;
        initializeCustomSelects();
        if (isBpaUnitEntryTransition) {
            animateBpaDashboardEntry(root, {
                includeSelector: false,
                kpiStartValues: previousKpiNumbers,
                smoothMissingKpiValues: true
            });
        } else if (!isBpaToUnitEntryTransition) {
            if (isUppToUnitTransition && previousProgramKpiNumbers) {
                animateBpaDashboardKpiNumbers(
                    root,
                    unitProgramKpiNumberSelector,
                    undefined,
                    previousProgramKpiNumbers,
                    { smoothMissingValues: true }
                );
                animateBpaDashboardKpiNumbers(
                    root,
                    ".kpi-row .kpi-number, .summary-number, .pie-center-number",
                    undefined,
                    undefined,
                    { smoothMissingValues: true }
                );
            } else if (previousUnit !== unit && unit !== "UPP") {
                animateBpaDashboardKpiNumbers(
                    root,
                    kpiNumberSelector,
                    undefined,
                    previousKpiNumbers,
                    { smoothMissingValues: true }
                );
            } else if (!isUnitToUnitTransition || unit !== "UPP") {
                animateBpaDashboardKpiNumbers(root);
            }
            if (unit !== "UPP" && previousUnit !== unit) {
                animateBpaDashboardTitle(root);
            }
            if (previousUnit !== unit && unit !== "UPP" && !isUnitToUnitTransition) {
                animateBpaDashboardCards(root);
            }
        }
        if (unit === "UPP") {
            if (animateIncomingChartNumbers) {
                window.bpaDashboardUnitEntryNumberTransition = true;
            }
            if (typeof window.initializeDashboard !== "function") {
                throw new Error("Dashboard BAPIM tidak dapat dimulakan.");
            }
            const existingModeTitle = document.getElementById("dashboardDataTitle");
            const picControl = root.querySelector(".pic-control");
            const title = document.createElement("header");
            title.className = "bpa-upp-dashboard-title";
            const titleCopy = document.createElement("div");
            titleCopy.className = "bpa-upp-dashboard-title-copy";
            const heading = document.createElement("h4");
            heading.textContent = "Dashboard UPP";
            const subtitle = document.createElement("p");
            subtitle.textContent = "Ringkasan penerima bantuan dan peserta program.";
            titleCopy.append(heading, subtitle);
            title.append(titleCopy);
            if (existingModeTitle) existingModeTitle.remove();

            const unitAction = document.createElement("div");
            unitAction.className = "bpa-admin-action bpa-upp-unit-action";
            unitAction.setAttribute("aria-label", "Tapis carta mengikut unit");
            const unitIcon = document.createElement("span");
            unitIcon.className = "bpa-admin-action-icon";
            unitIcon.setAttribute("aria-hidden", "true");
            unitIcon.innerHTML = '<i class="bi bi-diagram-3" aria-hidden="true"></i>';
            const unitSelect = document.createElement("select");
            unitSelect.id = "participantUnitSelect";
            unitSelect.className = "form-select";
            unitSelect.dataset.emptyLabel = "Unit";
            unitSelect.setAttribute("aria-label", "Tapis carta mengikut unit");
            [["", "Semua"], ["__NO_UNIT__", "Tiada"]].forEach(([value, label]) => {
                const option = document.createElement("option");
                option.value = value;
                option.textContent = label;
                unitSelect.appendChild(option);
            });
            unitAction.append(unitIcon, unitSelect);

            const yearAction = document.createElement("div");
            yearAction.className = "bpa-admin-action bpa-upp-year-action";
            yearAction.setAttribute("aria-label", "Tapis carta mengikut tahun");
            const yearIcon = document.createElement("span");
            yearIcon.className = "bpa-admin-action-icon";
            yearIcon.setAttribute("aria-hidden", "true");
            yearIcon.innerHTML = '<i class="bi bi-calendar3" aria-hidden="true"></i>';
            const yearSelect = document.createElement("select");
            yearSelect.id = "participantYearSelect";
            yearSelect.className = "form-select";
            yearSelect.dataset.emptyLabel = "Tahun";
            yearSelect.setAttribute("aria-label", "Tapis carta mengikut tahun");
            const allYearsOption = document.createElement("option");
            allYearsOption.value = "";
            allYearsOption.textContent = "Semua";
            yearSelect.appendChild(allYearsOption);
            const currentYearOption = document.createElement("option");
            currentYearOption.value = String(new Date().getFullYear());
            currentYearOption.textContent = currentYearOption.value;
            yearSelect.appendChild(currentYearOption);
            yearSelect.value = currentYearOption.value;
            yearAction.append(yearIcon, yearSelect);

            const isParticipantsMode = Boolean(root.querySelector(
                '.stat-card.is-selected[data-dashboard-mode="participants"]'
            ));
            unitAction.style.display = isParticipantsMode ? "" : "none";
            yearAction.style.display = isParticipantsMode ? "" : "none";

            const actions = document.createElement("div");
            actions.className = "bpa-upp-dashboard-actions";
            actions.append(unitAction, yearAction);

            if (picControl) {
                const action = document.createElement("div");
                action.className = "bpa-upp-pic-action";
                action.setAttribute("role", "group");
                action.setAttribute("aria-label", "Tapis carta penerima");
                const picAction = document.createElement("div");
                picAction.className = "bpa-admin-action bpa-upp-recipient-filter-action bpa-upp-recipient-pic-action";
                picAction.setAttribute("aria-label", "Tapis mengikut PIC");
                const picSelect = picControl.querySelector("select");
                if (picSelect) {
                    picSelect.dataset.emptyLabel = "PIC";
                    const picButton = picControl.querySelector(".custom-select-button");
                    if (picButton && picSelect.value === "") {
                        picButton.textContent = "PIC";
                    }
                }
                const icon = document.createElement("span");
                icon.className = "bpa-admin-action-icon";
                icon.setAttribute("aria-hidden", "true");
                icon.innerHTML = '<i class="bi bi-person-badge" aria-hidden="true"></i>';
                const label = document.createElement("span");
                label.className = "bpa-upp-pic-label";
                label.textContent = "PIC";
                picAction.append(icon, label, picControl);

                const categoryAction = document.createElement("div");
                categoryAction.className = "bpa-admin-action bpa-upp-recipient-filter-action bpa-upp-recipient-category-action";
                categoryAction.setAttribute("aria-label", "Papar penerima mengikut kategori");
                const categoryIcon = document.createElement("span");
                categoryIcon.className = "bpa-admin-action-icon";
                categoryIcon.setAttribute("aria-hidden", "true");
                categoryIcon.innerHTML = '<i class="bi bi-briefcase" aria-hidden="true"></i>';
                const categorySelect = document.createElement("select");
                categorySelect.id = "uppRecipientChartCategorySelect";
                categorySelect.className = "form-select";
                categorySelect.setAttribute("aria-label", "Papar carta penerima mengikut");
                categorySelect.addEventListener("change", () => {
                    window.updateUppRecipientDashboardCharts?.(true);
                });
                [
                    ["status", "Status"],
                    ["pekerjaan", "Status Pekerjaan"]
                ].forEach(([value, optionLabel]) => {
                    const option = document.createElement("option");
                    option.value = value;
                    option.textContent = optionLabel;
                    categorySelect.appendChild(option);
                });
                categoryAction.append(categoryIcon, categorySelect);
                action.append(picAction, categoryAction);
                action.style.display = isParticipantsMode ? "none" : "";
                actions.append(action);
            }
            title.append(actions);

            root.querySelector(".dashboard-filter-card")?.remove();
            root.prepend(title);
            if (previousUnit !== unit) {
                animateBpaDashboardTitle(root);
            }
            const uppProgramDashboard = root.querySelector("#uppProgramDashboard");
            if (!uppProgramDashboard) {
                throw new Error("Kandungan program dashboard UPP tidak ditemui.");
            }

            const programToolbar = document.createElement("div");
            programToolbar.className = "bpa-upp-program-toolbar bpa-unit-dashboard-toolbar";
            const programTitle = document.createElement("div");
            const programHeading = document.createElement("h4");
            programHeading.textContent = "Dashboard UPP";
            const programSubtitle = document.createElement("div");
            programSubtitle.className = "small-muted";
            const initialProgramYear = String(uppContent?.year || requestedYear);
            programSubtitle.textContent =
                `Ringkasan program + progress SKU UPP (${
                    initialProgramYear === "semua" ? "Semua" : initialProgramYear
                })`;
            programTitle.append(programHeading, programSubtitle);

            const programTools = document.createElement("div");
            programTools.className = "bpa-unit-dashboard-tools";
            const yearForm = document.createElement("form");
            yearForm.className = "bpa-unit-dashboard-year-form bpa-upp-year-action";
            const yearLabel = document.createElement("label");
            yearLabel.className = "visually-hidden";
            yearLabel.htmlFor = "bpa-unit-dashboard-year";
            yearLabel.textContent = "Tahun ringkasan program dan SKU UPP";
            const programYearIcon = document.createElement("span");
            programYearIcon.className = "bpa-admin-action-icon";
            programYearIcon.setAttribute("aria-hidden", "true");
            programYearIcon.innerHTML = '<i class="bi bi-calendar3" aria-hidden="true"></i>';
            const programYearSelect = document.createElement("select");
            programYearSelect.id = "bpa-unit-dashboard-year";
            programYearSelect.name = "tahun";
            programYearSelect.className = "form-select bpa-admin-year-select";
            programYearSelect.setAttribute("aria-label", yearLabel.textContent);
            const availableYears = Array.isArray(uppContent?.availableYears)
                ? uppContent.availableYears.map(Number).filter(Number.isFinite)
                : [];
            if (initialProgramYear !== "semua" && !availableYears.includes(Number(initialProgramYear))) {
                availableYears.push(Number(initialProgramYear));
            }
            const programAllYearsOption = new Option(
                "Semua",
                "semua",
                false,
                initialProgramYear === "semua"
            );
            programYearSelect.appendChild(programAllYearsOption);
            availableYears.sort((a, b) => b - a).forEach(year => {
                const option = document.createElement("option");
                option.value = String(year);
                option.textContent = String(year);
                option.selected = initialProgramYear !== "semua" &&
                    year === Number(initialProgramYear);
                programYearSelect.appendChild(option);
            });
            programYearSelect.dataset.currentYear = initialProgramYear;
            programYearSelect.dataset.availableYears = JSON.stringify(availableYears);
            yearForm.append(yearLabel, programYearIcon, programYearSelect);

            programTools.append(yearForm);
            programToolbar.append(programTitle, programTools);

            root.querySelector("#chartsSection")?.after(programToolbar);
            initializeCustomSelects();
            if (uppContent) {
                root.dataset.uppProgramDataYear = String(uppContent.year);
            }
            uppProgramDashboard.innerHTML = uppContent?.html
                || '<div class="dashboard-loading-state" role="status">Paparan Program dimuatkan apabila dipilih.</div>';
            initializeBpaUppDashboardPages(root);
            const additionalChartGrid = root.querySelector(
                ".bpa-upp-additional-chart-grid"
            );
            if (additionalChartGrid && bpaUppAdditionalChartGridCache) {
                additionalChartGrid.replaceWith(bpaUppAdditionalChartGridCache);
                bpaUppAdditionalChartGridCache = null;
            }
            if (preservedParticipantCountBadge) {
                const participantChartTools = root.querySelector(
                    ".bpa-unit-dashboard-page--participants " +
                    ".bpa-upp-participant-chart-tools"
                );
                const incomingBadge = participantChartTools?.querySelector(
                    ".bpa-unit-chart-count-badge:not(#uppRecipientCountBadge)"
                );
                if (incomingBadge && incomingBadge !== preservedParticipantCountBadge) {
                    incomingBadge.remove();
                }
                if (participantChartTools) {
                    preservedParticipantCountBadge.removeAttribute("hidden");
                    participantChartTools.append(preservedParticipantCountBadge);
                }
            }
            if (
                uppProgramDashboard.querySelector(
                    ".bpa-unit-program-dashboard-content"
                )?.getClientRects().length
            ) {
                animateBpaDashboardKpiNumbers(
                    uppProgramDashboard,
                    unitProgramKpiNumberSelector,
                    undefined,
                    previousProgramKpiNumbers,
                    { smoothMissingValues: true }
                );
            }
            root.querySelector("#chartsSection")?.removeAttribute("hidden");
            if (!isUnitToUnitTransition) animateUppDashboardEntry(root);
            if (bpaDashboardActivePage === "peserta") {
                const animateParticipantCardsOnEntry = () => {
                    if (isUnitToUnitTransition) return;
                    animateBpaDashboardParticipantCards(root, {
                        includeDashboardCards: true
                    });
                };
                if (pageContent?.classList.contains("is-visible")) {
                    animateParticipantCardsOnEntry();
                }
                profileMark("upp_data_init_start");
                const completeUppDataEntry = dataLoaded => {
                    if (dataLoaded) {
                        syncUppDashboardYearControls(root, requestedYear, true);
                        if (!pageContent?.classList.contains("is-visible")) {
                            animateParticipantCardsOnEntry();
                        }
                        window.animateDashboardLegendContent?.(true);
                    }
                    if (dataLoaded && animateIncomingChartNumbers) {
                        animateBpaDashboardKpiNumbers(
                            root,
                            ".bpa-unit-chart-count-badge:not(#uppRecipientCountBadge), #pieTotal",
                            undefined,
                            previousChartNumbers,
                            {
                                smoothMissingValues: true,
                                includeUnitChartNumbers: true
                            }
                        );
                        if (previousProgramKpiNumbers) {
                            animateBpaDashboardKpiNumbers(
                                root,
                                unitProgramKpiNumberSelector,
                                undefined,
                                previousProgramKpiNumbers,
                                { smoothMissingValues: true }
                            );
                        }
                    }
                    profileMark("upp_data_init_complete");
                    if (animateIncomingChartNumbers) {
                        delete window.bpaDashboardUnitEntryNumberTransition;
                    }
                };
                const uppDataPromise = ensureUppDashboardData(root, "participants");
                if (isUnitToUnitTransition) {
                    uppDataPromise.then(completeUppDataEntry);
                } else {
                    try {
                        completeUppDataEntry(await uppDataPromise);
                    } catch (error) {
                        completeUppDataEntry(false);
                        throw error;
                    }
                }
            }
            if (previousUnit !== unit) {
                animateBpaUppParticipantToolbarControls(root);
            }
            root.classList.remove("bpa-upp-dashboard-preloading");
            if (document.body.classList.contains("app-page-loading")) {
                pageContent?.classList.add("is-ready", "is-visible");
                document.body.classList.remove("app-page-loading");
            }
            if (previousUnit === unit) {
                animateBpaUnitDashboardPageEntry(
                    root,
                    bpaDashboardActivePage,
                    { includeSwitcher: true, includePage: false }
                );
            }
        }
        if (result.scripts.length) executeBpaInlineScripts(result.scripts);
        if (unit !== "BPA" && unit !== "UPP") {
            await initializeBpaUnitParticipantCharts(root, unit, requestedYear, {
                participantChartSection,
                participantChartCards,
                participantChartCanvases,
                participantLegendCard,
                animateEntry: !isBpaToUnitEntryTransition,
                animateUnitTransition:
                    isUnitToUnitTransition && bpaDashboardActivePage === "peserta"
            });
            if (isBpaToUnitEntryTransition) {
                animateBpaDashboardParticipantCards(root, {
                    includeDashboardCards: true
                });
                animateBpaDashboardEntry(root, {
                    includeSelector: false,
                    includeDashboardCards: false,
                    kpiStartValues: previousKpiNumbers,
                    smoothMissingKpiValues: true
                });
            }
        }
        if (unit !== "UPP") {
            refreshBpaDashboardCharts(root, { animate: true });
        }
        const skuProgressHeading = [...root.querySelectorAll("h1, h2, h3, h4, h5, h6")]
            .find(heading => heading.textContent.includes("Progress SKU"));
        if (
            !isUnitToUnitTransition &&
            !isNonUppUnitTransition &&
            !isUppToUnitTransition &&
            previousUnit !== "BPA" &&
            unit !== "BPA"
        ) {
            skuProgressHeading?.closest(".card")?.classList.add("bpa-dashboard-sku-enter");
        }
        const url = new URL(window.location.href);
        if (unit === "BPA") {
            url.searchParams.delete("unit");
        } else {
            url.searchParams.set("unit", unit);
        }
        url.searchParams.delete("tahun");
        toolbar.querySelectorAll("[data-bpa-dashboard-unit]").forEach(button => {
            button.setAttribute("aria-pressed", String(button.dataset.bpaDashboardUnit === unit));
        });
        window.history.replaceState({}, "", url.href);
    } catch (error) {
        bpaDashboardActivePage = previousDashboardPage;
        throw error;
    } finally {
        profileMark("complete");
        if (animateIncomingChartNumbers) {
            delete window.bpaDashboardUnitEntryNumberTransition;
        }
        toolbar.querySelectorAll("[data-bpa-dashboard-unit]").forEach(button => {
            button.disabled = false;
        });
        toolbar.classList.remove("bpa-dashboard-selector--instant-unit-switch");
        delete root.dataset.suppressChartHeaderTransition;
    }
}

function addBpaFormAction(parsedPage, actionUrl) {
    parsedPage.querySelectorAll("form").forEach(form => {
        form.action = actionUrl;
    });
}

function resolveBpaPageLinks(container, baseUrl) {
    container.querySelectorAll("a[href]").forEach(link => {
        link.href = new URL(link.getAttribute("href"), baseUrl).href;
    });
}

function isBpaProgramModalPath(pathname) {
    return /^\/bpa\/(?:upp|uak|upu|upa|ulk)\/program_(?:view|edit)$/.test(pathname);
}

function isBpaUnitProgramAddPath(pathname) {
    return /^\/bpa\/(?:upp|uak|upu|upa|ulk)\/program_add(?:\.php)?$/.test(pathname);
}

function getBpaUnitProgramModalMode(pathname) {
    return pathname.match(/^\/bpa\/(?:upp|uak|upu|upa|ulk)\/program_(add|edit|view)(?:\.php)?$/)?.[1] || "";
}

function isBpaProgramListPath(pathname) {
    return /^\/bpa\/(?:upp|uak|upu|upa|ulk)\/program_list$/.test(pathname);
}

function closeBpaAddModal() {
    const modal = bpaAddModal;
    if (!modal) return Promise.resolve();

    bpaAddModal = null;
    const { dialog, previousStyles, trigger } = modal;
    const finishClosing = () => {
        if (dialog.open) dialog.close();
        dialog.remove();
        removeBpaPageStyles();
        previousStyles.forEach(style => document.head.append(style));
        updateActiveNavigation(appPathname(window.location.pathname));
        trigger?.focus({ preventScroll: true });
    };

    if (!dialog.open) {
        finishClosing();
        return Promise.resolve();
    }

    dialog.classList.add("is-closing");
    return new Promise(resolve => {
        let finished = false;
        const complete = () => {
            if (finished) return;
            finished = true;
            clearTimeout(timeout);
            dialog.removeEventListener("animationend", onAnimationEnd);
            finishClosing();
            resolve();
        };
        const onAnimationEnd = event => {
            if (event.target === dialog && event.animationName === "bpa-create-dialog-exit") {
                complete();
            }
        };
        const timeout = setTimeout(complete, 250);
        dialog.addEventListener("animationend", onAnimationEnd);
    });
}

function moveBpaModalFooter(dialog) {
    const footerSelector = ".bpa-budget-modal-footer, .bpa-sku-modal-footer";
    const body = dialog.querySelector(".bpa-create-dialog__body");
    const footer = body?.querySelector(footerSelector) || dialog.querySelector(footerSelector);
    if (!footer) return;

    dialog.querySelectorAll(footerSelector).forEach(existingFooter => {
        if (existingFooter !== footer) existingFooter.remove();
    });
    if (footer.parentElement !== dialog) dialog.append(footer);
}

function prepareBpaSkuModal(dialog) {
    const body = dialog.querySelector(".bpa-create-dialog__body");
    const page = body?.querySelector(".bpa-sku-add-page");
    const layout = page?.querySelector(".bpa-sku-modal-layout");
    const formWindow = layout?.querySelector(".bpa-sku-form-window");
    const exampleWindow = layout?.querySelector(".bpa-sku-example-window");
    const footer = dialog.querySelector(".bpa-sku-modal-footer");
    const header = dialog.querySelector(".bpa-create-dialog__header");
    if (!body || !page || !layout || !formWindow || !footer || !header) return;

    let headerActions = header.querySelector(".bpa-create-dialog__header-actions");
    if (!headerActions) {
        const closeButton = header.querySelector(".bpa-create-dialog__close");
        if (!closeButton) return;

        headerActions = document.createElement("div");
        headerActions.className = "bpa-create-dialog__header-actions";
        closeButton.replaceWith(headerActions);
        if (exampleWindow) {
            const exampleToggle = document.createElement("button");
            exampleToggle.type = "button";
            exampleToggle.className = "bpa-sku-example-toggle";
            exampleToggle.setAttribute("aria-label", "Tunjukkan contoh");
            exampleToggle.setAttribute("aria-expanded", "false");
            exampleToggle.setAttribute("aria-controls", "bpa-sku-example-window");
            exampleToggle.innerHTML = '<i class="bi bi-lightbulb" aria-hidden="true"></i>';
            headerActions.append(exampleToggle);
        }
        headerActions.append(closeButton);
    }
    if (exampleWindow) exampleWindow.id = "bpa-sku-example-window";

    const content = [...formWindow.childNodes];
    body.replaceChildren(...content);
    body.classList.add("bpa-sku-form-body");
    formWindow.replaceChildren(header, body, footer);
    dialog.replaceChildren(formWindow);
    if (exampleWindow) dialog.append(exampleWindow);
    dialog.classList.add(
        "bpa-create-dialog--sku-split",
        "bpa-create-dialog--sku-example-collapsed"
    );
    const exampleToggle = dialog.querySelector(".bpa-sku-example-toggle");
    if (exampleToggle) {
        exampleToggle.setAttribute("aria-label", "Tunjukkan contoh");
        exampleToggle.setAttribute("aria-expanded", "false");
        exampleToggle.innerHTML = '<i class="bi bi-lightbulb" aria-hidden="true"></i>';
    }
}

function prepareBpaSkuEditModal(dialog) {
    const body = dialog.querySelector(".bpa-create-dialog__body");
    const page = body?.querySelector(".bpa-sku-edit-page");
    const formWindow = page?.querySelector(".bpa-sku-edit-form-window");
    const form = formWindow?.querySelector("form");
    const footer = dialog.querySelector(".bpa-sku-modal-footer");
    if (!body || !page || !formWindow || !form || !footer) return;

    form.id = "bpa-sku-edit-form";
    form.classList.add("bpa-sku-add-form");
    formWindow.querySelectorAll(".bpa-sku-modal-footer").forEach(existing => existing.remove());
    body.classList.add("bpa-sku-edit-body");
    dialog.classList.add("bpa-create-dialog--sku-edit");
    dialog.append(footer);
}

function formatUnitProgramDate(value) {
    return value ? formatProgramDateKey(value) : "Pilih tarikh";
}

function positionUnitProgramDateMenu(picker) {
    const menu = unitProgramDatePickerMenus.get(picker);
    const button = picker.querySelector(".unit-program-date-button");
    const dialog = picker.closest("dialog");
    if (!menu || !button || !dialog) return;

    const buttonRect = button.getBoundingClientRect();
    const dialogRect = dialog.getBoundingClientRect();
    const menuWidth = menu.offsetWidth;
    const menuHeight = menu.offsetHeight;
    const left = Math.max(8, Math.min(
        buttonRect.left,
        window.innerWidth - menuWidth - 8
    ));
    const spaceBelow = window.innerHeight - buttonRect.bottom - 8;
    const spaceAbove = buttonRect.top - 8;
    const desiredTop = spaceBelow >= menuHeight || spaceBelow >= spaceAbove
        ? buttonRect.bottom + 8
        : buttonRect.top - menuHeight - 8;
    const top = Math.max(8, Math.min(
        desiredTop,
        window.innerHeight - menuHeight - 8
    ));

    menu.style.left = `${left - dialogRect.left - dialog.clientLeft}px`;
    menu.style.top = `${top - dialogRect.top - dialog.clientTop}px`;
}

function updateUnitProgramDateButtons(picker) {
    const form = picker.closest("form");
    const start = form?.querySelector('[name="tarikh_mula"]')?.value || "";
    const end = form?.querySelector('[name="tarikh_tamat"]')?.value || "";
    const rangeButton = form?.querySelector("[data-unit-program-date-range]");
    if (!rangeButton) return;
    const label = start || end
        ? `${start ? formatUnitProgramDate(start) : "Pilih tarikh mula"} - ${
            end ? formatUnitProgramDate(end) : "Pilih tarikh tamat"
        }`
        : "Pilih julat tarikh";
    rangeButton.querySelector("[data-date-label]").textContent = label;
}

function initializeUnitProgramDatePicker(form) {
    const startInput = form.querySelector('[name="tarikh_mula"][type="date"]');
    const endInput = form.querySelector('[name="tarikh_tamat"][type="date"]');
    if (!startInput || !endInput || startInput.dataset.unitProgramDateReady === "true") return;
    const dialog = form.closest("dialog");
    if (!dialog) return;
    dialog.querySelectorAll(":scope > .unit-program-date-menu").forEach(menu => menu.remove());
    dialog.classList.remove("unit-program-date-open");

    const picker = document.createElement("div");
    picker.className = "unit-program-date-picker";
    picker.dataset.unitProgramDatePicker = "";
    const menu = document.createElement("div");
    menu.className = "program-date-range-menu unit-program-date-menu";
    menu.innerHTML = `
        <div class="audit-calendar-header">
            <button type="button" class="audit-calendar-nav" data-program-month-offset="-1" aria-label="Bulan sebelumnya">‹</button>
            <strong data-program-calendar-month></strong>
            <button type="button" class="audit-calendar-nav" data-program-month-offset="1" aria-label="Bulan seterusnya">›</button>
        </div>
        <div class="audit-calendar-weekdays" aria-hidden="true">
            <span>Isn</span><span>Sel</span><span>Rab</span><span>Kha</span><span>Jum</span><span>Sab</span><span>Aha</span>
        </div>
        <div class="program-date-range-days" data-program-calendar-days></div>
        <div class="program-date-range-footer">
            <span data-program-date-preview></span>
            <button type="button" class="program-date-clear" data-unit-program-date-clear>Kosongkan</button>
            <button type="button" class="program-date-apply" data-program-date-apply data-unit-program-date-apply>Pilih</button>
        </div>
    `;

    const rangeButton = document.createElement("button");
    rangeButton.type = "button";
    rangeButton.className = "unit-program-date-button";
    rangeButton.dataset.unitProgramDateRange = "";
    rangeButton.setAttribute("aria-label", "Pilih tarikh mula dan tarikh tamat");
    rangeButton.setAttribute("aria-haspopup", "dialog");
    rangeButton.setAttribute("aria-expanded", "false");
    rangeButton.innerHTML = '<i class="bi bi-calendar3" aria-hidden="true"></i><span data-date-label></span>';

    for (const input of [startInput, endInput]) {
        input.classList.add("unit-program-date-value");
        input.dataset.unitProgramDateReady = "true";
        input.tabIndex = -1;
        input.setAttribute("aria-hidden", "true");
    }

    const startColumn = startInput.closest(".col-md-3") || startInput.parentElement;
    const endColumn = endInput.closest(".col-md-3") || endInput.parentElement;
    if (!startColumn || !endColumn) return;

    startColumn.classList.add("unit-program-date-anchor");
    const dateLabel = startColumn.querySelector(".form-label");
    if (dateLabel) dateLabel.textContent = "Tarikh Mula - Tarikh Tamat";
    endInput.remove();
    startColumn.append(picker);
    picker.append(startInput, endInput, rangeButton);
    dialog.append(menu);
    unitProgramDatePickerMenus.set(picker, menu);
    unitProgramDateMenuPickers.set(menu, picker);
    if (endColumn !== startColumn) endColumn.remove();

    const modalBody = dialog.querySelector(".bpa-create-dialog__body");
    if (modalBody && modalBody.dataset.unitProgramDateScrollReady !== "true") {
        modalBody.dataset.unitProgramDateScrollReady = "true";
        modalBody.addEventListener("scroll", () => {
            dialog.querySelectorAll(".unit-program-date-menu.show").forEach(openMenu => {
                const owner = unitProgramDateMenuPickers.get(openMenu);
                if (owner) positionUnitProgramDateMenu(owner);
            });
        }, { passive: true });
    }

    const initialStart = startInput.value;
    const initialEnd = endInput.value;
    const month = parseProgramDateKey(initialStart) || parseProgramDateKey(initialEnd) || new Date();
    month.setDate(1);
    programDateRangeStates.set(picker, {
        month,
        draftStart: initialStart,
        draftEnd: initialEnd
    });
    updateUnitProgramDateButtons(picker);
}

function closeUnitProgramDatePicker(picker) {
    const menu = unitProgramDatePickerMenus.get(picker);
    menu?.classList.remove("show");
    menu?.removeAttribute("style");
    picker.closest("dialog")?.classList.remove("unit-program-date-open");
    picker.closest("form")?.querySelectorAll(".unit-program-date-button")
        .forEach(button => button.setAttribute("aria-expanded", "false"));
}

document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const dateButton = event.target.closest(".unit-program-date-button");
    const dateMenu = event.target.closest(".unit-program-date-menu");
    const picker = event.target.closest("[data-unit-program-date-picker]") ||
        unitProgramDateMenuPickers.get(dateMenu) ||
        (dateButton ? dateButton.closest("form")?.querySelector("[data-unit-program-date-picker]") : null);
    if (!picker) {
        document.querySelectorAll(".unit-program-date-menu.show").forEach(menu => {
            const owner = unitProgramDateMenuPickers.get(menu);
            if (owner) closeUnitProgramDatePicker(owner);
        });
        return;
    }

    const state = programDateRangeStates.get(picker);
    const menu = unitProgramDatePickerMenus.get(picker);
    if (!state || !menu) return;

    if (dateButton) {
        event.preventDefault();
        const opening = !menu.classList.contains("show");
        document.querySelectorAll(".unit-program-date-menu.show").forEach(openMenu => {
            const owner = unitProgramDateMenuPickers.get(openMenu);
            if (owner) closeUnitProgramDatePicker(owner);
        });
        if (opening) {
            const form = picker.closest("form");
            state.draftStart = form?.querySelector('[name="tarikh_mula"]')?.value || "";
            state.draftEnd = form?.querySelector('[name="tarikh_tamat"]')?.value || "";
            state.month = parseProgramDateKey(state.draftStart) || parseProgramDateKey(state.draftEnd) || new Date();
            state.month.setDate(1);
            menu.classList.add("show");
            picker.closest("dialog")?.classList.add("unit-program-date-open");
            picker.closest("form")?.querySelectorAll(".unit-program-date-button")
                .forEach(button => button.setAttribute("aria-expanded", "true"));
            renderProgramDateRange(picker);
            positionUnitProgramDateMenu(picker);
        }
        return;
    }

    const monthButton = event.target.closest("[data-program-month-offset]");
    if (monthButton) {
        state.month.setMonth(state.month.getMonth() + Number(monthButton.dataset.programMonthOffset));
        renderProgramDateRange(picker);
        return;
    }

    const dayButton = event.target.closest("[data-program-calendar-date]");
    if (dayButton) {
        const selectedDate = dayButton.dataset.programCalendarDate;
        if (!state.draftStart || state.draftEnd) {
            state.draftStart = selectedDate;
            state.draftEnd = "";
        } else if (selectedDate < state.draftStart) {
            state.draftEnd = state.draftStart;
            state.draftStart = selectedDate;
        } else {
            state.draftEnd = selectedDate;
        }
        renderProgramDateRange(picker);
        return;
    }

    if (event.target.closest("[data-unit-program-date-apply]")) {
        if (!state.draftStart || !state.draftEnd) return;
        const form = picker.closest("form");
        if (!form) return;
        form.querySelector('[name="tarikh_mula"]').value = state.draftStart;
        form.querySelector('[name="tarikh_tamat"]').value = state.draftEnd;
        updateUnitProgramDateButtons(picker);
        closeUnitProgramDatePicker(picker);
        return;
    }

    if (event.target.closest("[data-unit-program-date-clear]")) {
        const form = picker.closest("form");
        if (!form) return;
        form.querySelector('[name="tarikh_mula"]').value = "";
        form.querySelector('[name="tarikh_tamat"]').value = "";
        state.draftStart = "";
        state.draftEnd = "";
        updateUnitProgramDateButtons(picker);
        closeUnitProgramDatePicker(picker);
    }
});

function prepareBpaUnitProgramModal(dialog, mode) {
    const body = dialog.querySelector(".bpa-create-dialog__body");
    const container = body?.querySelector(".container");
    const form = container?.querySelector("form");
    const modalHeader = dialog.querySelector(".bpa-create-dialog__header");
    if (!body || !container || !modalHeader) return;

    const heading = container.querySelector("h4")?.parentElement;
    const subtitle = heading?.querySelector("small")?.textContent?.trim();
    if (subtitle) {
        let modalSubtitle = modalHeader.querySelector(".bpa-create-dialog__subtitle");
        if (!modalSubtitle) {
            modalSubtitle = document.createElement("p");
            modalSubtitle.className = "bpa-create-dialog__subtitle";
            modalHeader.querySelector(".bpa-create-dialog__heading")?.append(modalSubtitle);
        }
        modalSubtitle.textContent = subtitle;
    }

    const alerts = [...container.querySelectorAll(":scope > .alert")];
    if (mode === "view") {
        const cardBody = container.querySelector(".card .card-body");
        if (!cardBody) return;
        const title = cardBody.querySelector("h5");
        const participantHeading = cardBody.querySelector("[data-program-participants-heading]");
        const participantList = cardBody.querySelector("[data-program-participants]");
        let status = "";
        let year = "";
        let siriBatch = "";
        let currentSection = "";
        const programFields = [];
        const financialFields = [];
        const notesFields = [];
        const additionalSections = new Map();
        const normalizeLabel = label => label
            .replace(/[:：]/g, "")
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]/g, "");
        const getFieldLabel = field => field.querySelector(".label, .k");
        const getFieldValue = (field, label) => [...field.childNodes]
            .filter(node => node !== label)
            .map(node => node.textContent)
            .join(" ")
            .trim();
        const addAdditionalField = field => {
            field.classList.add("unit-program-detail-field");
            const section = currentSection || "Maklumat Tambahan";
            if (!additionalSections.has(section)) additionalSections.set(section, []);
            additionalSections.get(section).push(field);
        };
        const classifyField = field => {
            const label = getFieldLabel(field);
            if (!label) {
                addAdditionalField(field);
                return;
            }

            const fieldName = normalizeLabel(label.textContent);
            const value = getFieldValue(field, label);
            if (["sku", "linksku"].includes(fieldName)) {
                field.remove();
                return;
            }
            if (fieldName === "status") {
                status = status || value;
                field.remove();
                return;
            }
            if (fieldName === "tahun") {
                year = year || value;
                field.remove();
                return;
            }
            if (
                fieldName === "siribatch"
                || fieldName === "sirbatch"
                || fieldName.includes("siribatch")
                || fieldName.includes("sirbatch")
            ) {
                siriBatch = siriBatch || value;
                field.remove();
                return;
            }
            if (fieldName === "catatan") {
                field.classList.add("unit-program-detail-field");
                notesFields.push(field);
                field.remove();
                return;
            }

            field.classList.add("unit-program-detail-field");
            if ([
                "nkjkb",
                "tarikhtempoh",
                "tarikhkontrakasal",
                "tempat",
                "tempatpengajian",
                "kerjasamakonsultan",
                "bilpeserta",
                "bilanganpeserta"
            ].includes(fieldName)) {
                programFields.push(field);
            } else if (
                fieldName.startsWith("peruntukan")
                || fieldName.startsWith("perbelanjaan")
                || fieldName.startsWith("danawakalah")
                || fieldName.startsWith("bakibelanja")
            ) {
                financialFields.push(field);
            } else {
                addAdditionalField(field);
            }
            field.remove();
        };

        for (const child of [...cardBody.children]) {
            if (child === title || child === participantHeading || child === participantList) continue;
            if (child.matches("h6")) {
                currentSection = child.textContent.trim();
                continue;
            }
            if (child.matches("hr")) continue;

            for (const badge of [...child.querySelectorAll(".badge")]) {
                if (badge.classList.contains("bg-dark")) {
                    status = status || badge.textContent.trim();
                    badge.remove();
                } else if (badge.classList.contains("bg-secondary")) {
                    year = year || badge.textContent.trim().replace(/^Tahun\s*/i, "");
                    badge.remove();
                }
            }

            if (child.matches(".row")) {
                for (const field of [...child.children]) classifyField(field);
            } else if (child.textContent.trim()) {
                classifyField(child);
            }
            child.remove();
        }

        const metadata = document.createElement("div");
        metadata.className = "bpa-unit-program-detail-meta";
        const statusColor = {
            draft: "secondary",
            aktif: "primary",
            selesai: "success",
            batal: "danger"
        }[status.trim().toLowerCase()] || "secondary";
        if (status) {
            const statusBadge = document.createElement("span");
            statusBadge.className = `status-badge bg-${statusColor}`;
            statusBadge.textContent = status;
            metadata.append(statusBadge);
        }
        if (year) {
            const yearBadge = document.createElement("span");
            yearBadge.className = "badge bpa-unit-program-detail-year-badge";
            yearBadge.textContent = `Tahun ${year}`;
            metadata.append(yearBadge);
        }
        if (
            siriBatch
            && !["-", "N/A", "TIADA", "TIDAK DINYATAKAN"].includes(
                siriBatch.trim().toUpperCase()
            )
        ) {
            const siriBatchBadge = document.createElement("span");
            siriBatchBadge.className = "badge bpa-unit-program-detail-siri-batch-badge";
            siriBatchBadge.textContent = `Siri/Batch ${siriBatch}`;
            metadata.append(siriBatchBadge);
        }

        const createSection = (heading, iconName) => {
            const section = document.createElement("section");
            section.className = "bpa-unit-program-detail-section";
            const sectionHeading = document.createElement("h6");
            sectionHeading.className = "bpa-unit-program-detail-section-title";
            const icon = document.createElement("span");
            icon.className = "bpa-unit-program-detail-section-icon";
            icon.setAttribute("aria-hidden", "true");
            icon.innerHTML = `<i class="bi ${iconName}"></i>`;
            const headingText = document.createElement("span");
            headingText.textContent = heading;
            sectionHeading.append(icon, headingText);
            section.append(sectionHeading);
            return section;
        };
        const createFieldGrid = fields => {
            const grid = document.createElement("div");
            grid.className = "unit-program-detail-grid";
            grid.append(...fields);
            return grid;
        };

        cardBody.replaceChildren();
        const hero = document.createElement("div");
        hero.className = "bpa-unit-program-detail-hero";
        if (status) hero.classList.add(`bpa-unit-program-detail-hero--${statusColor}`);
        if (title) hero.append(title);
        if (status || year) hero.append(metadata);
        cardBody.append(hero);

        if (programFields.length) {
            const section = createSection("Maklumat Program", "bi-card-text");
            section.append(createFieldGrid(programFields));
            cardBody.append(section);
        }
        if (financialFields.length) {
            const section = createSection("Maklumat Kewangan", "bi-cash-stack");
            section.append(createFieldGrid(financialFields));
            cardBody.append(section);
        }
        if (additionalSections.size) {
            const section = createSection("Maklumat Tambahan", "bi-info-circle");
            for (const [heading, fields] of additionalSections) {
                if (heading !== "Maklumat Tambahan") {
                    const sectionTitle = document.createElement("h6");
                    sectionTitle.className = "bpa-unit-program-detail-subheading";
                    sectionTitle.textContent = heading;
                    section.append(sectionTitle);
                }
                section.append(createFieldGrid(fields));
            }
            cardBody.append(section);
        }
        if (notesFields.length) {
            const section = createSection("Catatan", "bi-chat-left-text");
            section.append(createFieldGrid(notesFields));
            cardBody.append(section);
        }
        if (participantList) {
            const section = createSection("Senarai Peserta", "bi-people");
            section.append(participantList);
            cardBody.append(section);
        }

        cardBody.classList.add("bpa-unit-program-details-content");
        body.replaceChildren(...alerts, cardBody);
        dialog.querySelector(".bpa-unit-program-modal-footer")?.remove();
        dialog.classList.add("bpa-create-dialog--unit-program-details");
        return;
    }

    if (!form) return;
    const submitButton = form.querySelector('button[type="submit"], input[type="submit"], button:not([type])');
    const actionRow = submitButton?.closest(".col-12");
    actionRow?.remove();

    const formSections = [
        { key: "program", title: "Maklumat Program", icon: "bi-card-text", fields: [] },
        { key: "implementation", title: "Pelaksanaan Program", icon: "bi-calendar2-week", fields: [] },
        { key: "participants", title: "Maklumat Peserta", icon: "bi-people", fields: [] },
        { key: "finance", title: "Maklumat Kewangan", icon: "bi-cash-stack", fields: [] },
        {
            key: "status",
            title: "Catatan",
            icon: "bi-chat-left-text",
            fields: []
        },
        { key: "additional", title: "Maklumat Tambahan", icon: "bi-info-circle", fields: [] }
    ];
    const sectionsByKey = new Map(formSections.map(section => [section.key, section]));
    const normalizeFieldName = value => value.toLowerCase().replace(/[^a-z0-9]/g, "");
    const classifyFormField = (field, control) => {
        const name = normalizeFieldName(control?.name || "");
        const label = normalizeFieldName(
            field.querySelector(".form-label, label")?.textContent?.trim() || ""
        );
        if (name === "tahun" || name === "namaprogram" || name === "nkjkb") return "program";
        if (name === "status") return "program";
        if (name === "catatan") return "status";
        if (
            name.includes("peruntukan")
            || name.includes("perbelanjaan")
            || name.includes("danawakalah")
            || name.includes("bakibelanja")
            || label.includes("peruntukan")
            || label.includes("perbelanjaan")
            || label.includes("wakalah")
            || label.includes("bakibelanja")
        ) return "finance";
        if (
            name.includes("peserta")
            || name.includes("kuota")
            || name.includes("sektor")
            || name.includes("siribatch")
            || name === "tahap"
            || name.includes("jumlahsediaada")
            || label.includes("peserta")
            || label.includes("kuota")
            || label.includes("sektor")
            || label.includes("batch")
            || label === "tahap"
        ) return "participants";
        if (
            name.startsWith("tarikh")
            || name.includes("tempoh")
            || name === "tempat"
            || name === "tempatpengajian"
            || name.includes("kerjasama")
            || label.includes("tarikh")
            || label.includes("tempoh")
            || label.includes("tempat")
            || label.includes("kerjasama")
        ) return "implementation";
        return "additional";
    };
    const hiddenFormElements = [];
    for (const child of [...form.children]) {
        const controls = [...child.querySelectorAll("input, select, textarea")];
        const hasVisibleControl = controls.some(control => control.type !== "hidden");
        if (hasVisibleControl) {
            child.classList.add("bpa-unit-program-form-field");
            if (child.querySelector("textarea")) child.classList.add("bpa-unit-program-form-field--wide");
            if (child.querySelector('[name="catatan"]')) {
                child.classList.add("bpa-unit-program-form-field--full");
            }
            if (child.querySelector('[name="nama_program"], [name="sektor_perniagaan_peserta"]')) {
                child.classList.add("bpa-unit-program-form-field--wide");
            }
            sectionsByKey.get(classifyFormField(child, controls.find(control => control.type !== "hidden"))).fields.push(child);
            child.remove();
            continue;
        }

        if (controls.length || child.matches('input[type="hidden"]')) {
            hiddenFormElements.push(child);
        } else if (
            child.matches("hr, p, .w-100")
            || (child.matches('[class*="col-"]') && child.querySelector("h1, h2, h3, h4, h5, h6"))
        ) {
            child.remove();
        } else if (child.textContent.trim()) {
            sectionsByKey.get("additional").fields.push(child);
            child.remove();
        }
    }

    const sectionElements = formSections
        .filter(section => section.fields.length)
        .map(section => {
            const sectionElement = document.createElement("section");
            sectionElement.className = "bpa-unit-program-form-section";
            const heading = document.createElement("h6");
            heading.className = "bpa-unit-program-form-section-title";
            const icon = document.createElement("span");
            icon.className = "bpa-unit-program-form-section-icon";
            icon.setAttribute("aria-hidden", "true");
            icon.innerHTML = `<i class="bi ${section.icon}"></i>`;
            const title = document.createElement("span");
            title.textContent = section.title;
            heading.append(icon, title);
            const grid = document.createElement("div");
            grid.className = "bpa-unit-program-form-grid";
            grid.append(...section.fields);
            sectionElement.append(heading, grid);
            return sectionElement;
        });

    form.id = `bpa-unit-program-${mode}-form`;
    form.classList.remove("row", "g-3");
    form.classList.add("bpa-unit-program-add-form", "bpa-unit-program-form");
    form.replaceChildren(...hiddenFormElements, ...sectionElements);
    const footer = document.createElement("footer");
    footer.className = "bpa-unit-program-modal-footer";
    const saveButton = document.createElement("button");
    saveButton.type = "submit";
    saveButton.setAttribute("form", form.id);
    saveButton.className = "budget-list-action budget-list-action--primary bpa-budget-save-button";
    saveButton.innerHTML = mode === "add"
        ? '<span class="budget-list-action-icon"><i class="bi bi-plus-lg" aria-hidden="true"></i></span><span>Tambah</span>'
        : '<span class="budget-list-action-icon"><i class="bi bi-check2" aria-hidden="true"></i></span><span>Simpan</span>';
    footer.append(saveButton);

    body.replaceChildren(...alerts, form);
    dialog.querySelector(".bpa-unit-program-modal-footer")?.remove();
    dialog.append(footer);
    dialog.classList.add(`bpa-create-dialog--unit-program-${mode}`);
    initializeUnitProgramDatePicker(form);
}

function prepareBpaAgensiModal(dialog) {
    const body = dialog.querySelector(".bpa-create-dialog__body");
    const form = body?.querySelector(".bpa-agensi-form-page form");
    if (!form) return;

    const sections = [
        { title: "Maklumat Agensi", icon: "bi-card-text", fields: [] },
        { title: "Maklumat Kontrak", icon: "bi-file-earmark-text", fields: [] },
        { title: "Perlanjutan Kontrak", icon: "bi-arrow-repeat", fields: [] },
        { title: "Maklumat Tambahan", icon: "bi-info-circle", fields: [] }
    ];
    const sectionsByTitle = new Map(sections.map(section => [section.title, section]));
    let currentSection = sections[0];
    const hiddenFormElements = [];

    for (const child of [...form.children]) {
        const sectionHeading = child.querySelector(".bpa-agensi-form-section-title");
        if (sectionHeading) {
            currentSection = sectionsByTitle.get(sectionHeading.textContent.trim()) || currentSection;
            child.remove();
            continue;
        }

        const controls = [...child.querySelectorAll("input, select, textarea")];
        const control = controls.find(item => item.type !== "hidden");
        if (control && ["tahun", "unit_id"].includes(control.name)) {
            const hiddenControl = document.createElement("input");
            hiddenControl.type = "hidden";
            hiddenControl.name = control.name;
            hiddenControl.value = control.value;
            hiddenFormElements.push(hiddenControl);
            child.remove();
            continue;
        }

        if (control) {
            child.classList.add("bpa-agensi-form-field");
            if (child.classList.contains("col-12")) {
                child.classList.add("bpa-agensi-form-field--full");
            } else if (child.classList.contains("col-md-9")) {
                child.classList.add("bpa-agensi-form-field--three-quarter");
            } else if (child.classList.contains("col-md-6")) {
                child.classList.add("bpa-agensi-form-field--half");
            }
            if (control.name === "nama_program" || control.name === "nama_syarikat") {
                child.classList.add("bpa-agensi-form-field--wide");
            }
            currentSection.fields.push(child);
        } else if (controls.length || child.matches('input[type="hidden"]')) {
            hiddenFormElements.push(child);
        }
    }

    const sectionElements = sections
        .filter(section => section.fields.length)
        .map(section => {
            const sectionElement = document.createElement("section");
            sectionElement.className = "bpa-agensi-form-section";
            const heading = document.createElement("h3");
            heading.className = "bpa-agensi-form-section-title";
            const icon = document.createElement("span");
            icon.className = "bpa-agensi-form-section-icon";
            icon.setAttribute("aria-hidden", "true");
            icon.innerHTML = `<i class="bi ${section.icon}"></i>`;
            const title = document.createElement("span");
            title.textContent = section.title;
            heading.append(icon, title);
            const grid = document.createElement("div");
            grid.className = "bpa-agensi-form-grid";
            if (section.title === "Maklumat Tambahan") {
                grid.classList.add("bpa-agensi-form-grid--checkboxes");
            }
            grid.append(...section.fields);
            sectionElement.append(heading, grid);
            return sectionElement;
        });

    form.id = "bpa-agensi-form";
    form.classList.remove("row", "g-3");
    form.classList.add("bpa-agensi-modal-form");
    form.replaceChildren(...hiddenFormElements, ...sectionElements);
}

function getAgensiCompanyDropdownOptions(wrapper) {
    return [...wrapper.querySelectorAll("[data-agensi-company-option]")];
}

function closeAgensiCompanyDropdown(wrapper) {
    const input = wrapper.querySelector("[data-agensi-company-input]");
    const toggle = wrapper.querySelector(".bpa-agensi-company-toggle");
    wrapper.classList.remove("is-open");
    wrapper.dataset.activeIndex = "-1";
    input?.setAttribute("aria-expanded", "false");
    input?.removeAttribute("aria-activedescendant");
    toggle?.setAttribute("aria-expanded", "false");
    getAgensiCompanyDropdownOptions(wrapper).forEach(option => {
        option.classList.remove("active");
        option.setAttribute("aria-selected", "false");
    });
}

function filterAgensiCompanyDropdown(wrapper, query = "", showAll = false) {
    const input = wrapper.querySelector("[data-agensi-company-input]");
    const normalizedQuery = query.trim().toLocaleLowerCase();
    const visibleOptions = [];
    getAgensiCompanyDropdownOptions(wrapper).forEach(option => {
        const matches = showAll || !normalizedQuery ||
            option.dataset.value.toLocaleLowerCase().includes(normalizedQuery);
        option.style.display = matches ? "block" : "none";
        option.classList.remove("active");
        option.setAttribute("aria-selected", "false");
        if (matches) visibleOptions.push(option);
    });
    wrapper.dataset.activeIndex = "-1";
    input?.removeAttribute("aria-activedescendant");
    if (visibleOptions.length === 0) {
        closeAgensiCompanyDropdown(wrapper);
        return [];
    }

    wrapper.classList.add("is-open");
    input?.setAttribute("aria-expanded", "true");
    wrapper.querySelector(".bpa-agensi-company-toggle")
        ?.setAttribute("aria-expanded", "true");
    return visibleOptions;
}

function setActiveAgensiCompanyOption(wrapper, index) {
    const input = wrapper.querySelector("[data-agensi-company-input]");
    const visibleOptions = getAgensiCompanyDropdownOptions(wrapper)
        .filter(option => option.style.display !== "none");
    if (visibleOptions.length === 0) return;

    const activeIndex = (index + visibleOptions.length) % visibleOptions.length;
    const activeOption = visibleOptions[activeIndex];
    wrapper.dataset.activeIndex = String(activeIndex);
    input?.setAttribute("aria-activedescendant", activeOption.id);
    visibleOptions.forEach((option, optionIndex) => {
        const active = optionIndex === activeIndex;
        option.classList.toggle("active", active);
        option.setAttribute("aria-selected", String(active));
    });
    activeOption.scrollIntoView({ block: "nearest" });
}

function selectAgensiCompanyOption(wrapper, option) {
    const input = wrapper.querySelector("[data-agensi-company-input]");
    if (!input) return;
    input.value = option.dataset.value || option.textContent.trim();
    input.dispatchEvent(new Event("change", { bubbles: true }));
    closeAgensiCompanyDropdown(wrapper);
}

document.addEventListener("mousedown", event => {
    if (event.target instanceof Element && event.target.closest("[data-agensi-company-option]")) {
        event.preventDefault();
    }
});

document.addEventListener("focusin", event => {
    if (!(event.target instanceof Element)) return;
    const wrapper = event.target.closest("[data-agensi-company-combobox]");
    document.querySelectorAll("[data-agensi-company-combobox].is-open").forEach(openWrapper => {
        if (openWrapper !== wrapper) closeAgensiCompanyDropdown(openWrapper);
    });
    if (wrapper && event.target.matches("[data-agensi-company-input]")) {
        filterAgensiCompanyDropdown(wrapper, "", true);
    }
});

document.addEventListener("input", event => {
    if (!(event.target instanceof Element) || !event.target.matches("[data-agensi-company-input]")) return;
    const wrapper = event.target.closest("[data-agensi-company-combobox]");
    if (wrapper) filterAgensiCompanyDropdown(wrapper, event.target.value);
});

document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;
    const wrapper = event.target.closest("[data-agensi-company-combobox]");
    if (!wrapper) {
        document.querySelectorAll("[data-agensi-company-combobox].is-open")
            .forEach(closeAgensiCompanyDropdown);
        return;
    }

    const option = event.target.closest("[data-agensi-company-option]");
    if (option) {
        event.preventDefault();
        selectAgensiCompanyOption(wrapper, option);
        return;
    }

    const toggle = event.target.closest(".bpa-agensi-company-toggle");
    if (toggle && !toggle.disabled) {
        event.preventDefault();
        if (wrapper.classList.contains("is-open")) {
            closeAgensiCompanyDropdown(wrapper);
        } else {
            filterAgensiCompanyDropdown(wrapper, "", true);
            wrapper.querySelector("[data-agensi-company-input]")?.focus();
        }
        return;
    }

    if (event.target.matches("[data-agensi-company-input]") && !wrapper.classList.contains("is-open")) {
        filterAgensiCompanyDropdown(wrapper, "", true);
    }
});

document.addEventListener("keydown", event => {
    if (!(event.target instanceof Element) || !event.target.matches("[data-agensi-company-input]")) return;
    const wrapper = event.target.closest("[data-agensi-company-combobox]");
    if (!wrapper) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        if (!wrapper.classList.contains("is-open")) {
            filterAgensiCompanyDropdown(wrapper, "", true);
        }
        const currentIndex = Number(wrapper.dataset.activeIndex || "-1");
        const direction = event.key === "ArrowDown" ? 1 : -1;
        const nextIndex = currentIndex < 0
            ? direction > 0
                ? 0
                : getAgensiCompanyDropdownOptions(wrapper)
                    .filter(option => option.style.display !== "none").length - 1
            : currentIndex + direction;
        setActiveAgensiCompanyOption(wrapper, nextIndex);
    } else if (
        event.key === "Enter" &&
        wrapper.classList.contains("is-open") &&
        Number(wrapper.dataset.activeIndex || "-1") >= 0
    ) {
        event.preventDefault();
        const visibleOptions = getAgensiCompanyDropdownOptions(wrapper)
            .filter(option => option.style.display !== "none");
        const option = visibleOptions[Number(wrapper.dataset.activeIndex)];
        if (option) selectAgensiCompanyOption(wrapper, option);
    }
});

async function submitBpaAddForm(form) {
    const modal = bpaAddModal;
    if (!modal) return;

    const submitButton = form.querySelector('button[type="submit"], button:not([type]), input[type="submit"]') ||
        [...modal.dialog.querySelectorAll('button[type="submit"][form]')]
            .find(button => button.form === form);
    if (submitButton) submitButton.disabled = true;

    try {
        const response = await fetch(modal.url, {
            method: "POST",
            body: new FormData(form),
            headers: {
                "X-Requested-With": "XMLHttpRequest",
                "X-App-Modal": "true"
            }
        });

        if (response.headers.get("content-type")?.includes("application/json")) {
            const result = await response.json();
            if (!response.ok || !result.success) {
                throw new Error(result.message || `Borang tidak dapat disimpan (HTTP ${response.status}).`);
            }
            if (!modal.returnUrl) {
                throw new Error("Borang berjaya dihantar tetapi halaman senarai tidak dapat dikenal pasti.");
            }

            const returnUrl = modal.returnUrl;
            const submittedPath = appPathname(new URL(modal.url).pathname);
            const refreshUrl = new URL(returnUrl);
            const isBudgetForm = ["/bpa/admin/bajet_add", "/bpa/admin/bajet_edit"].includes(submittedPath);
            const isSkuForm = ["/bpa/admin/sku_add", "/bpa/admin/sku_edit"].includes(submittedPath);
            const isAgensiForm = ["/bpa/admin/agensi_add", "/bpa/admin/agensi_edit"].includes(submittedPath);
            await closeBpaAddModal();
            if (isBudgetForm || isSkuForm || isAgensiForm) {
                if (isAgensiForm && result.record) {
                    refreshUrl.searchParams.set("tahun", String(result.record.tahun));
                    refreshUrl.searchParams.set("unit_id", String(result.record.unit_id));
                }
                const listRefreshed = isSkuForm
                    ? await updateSkuFilterResults(refreshUrl, { updateAddress: true })
                    : isAgensiForm
                        ? await updateAgensiFilterResults(refreshUrl, { updateAddress: true })
                        : await updateBudgetFilterResults(refreshUrl, {
                            updateAddress: submittedPath === "/bpa/admin/bajet_add"
                        });
                if (!listRefreshed) {
                    showBpaAppAlert(
                        `${result.message || (isAgensiForm ? "Agensi berjaya disimpan." : isSkuForm ? "SKU berjaya dikemaskini." : "Bajet berjaya dikemaskini.")} Senarai gagal dikemas kini.`,
                        "danger"
                    );
                    return;
                }
                showBpaSaveConfirmation(
                    result.message ||
                    ({
                        "/bpa/admin/bajet_add": "Bajet berjaya ditambah.",
                        "/bpa/admin/bajet_edit": "Bajet berjaya dikemaskini.",
                        "/bpa/admin/sku_add": "SKU berjaya ditambah.",
                        "/bpa/admin/sku_edit": "SKU berjaya dikemaskini.",
                        "/bpa/admin/agensi_add": "Agensi berjaya ditambah.",
                        "/bpa/admin/agensi_edit": "Agensi berjaya dikemaskini."
                    }[submittedPath] || "Disimpan")
                );
                return;
            }

            try {
                await navigateTo(returnUrl, true);
            } catch (error) {
                console.error("BPA page refresh error after form submission:", error);
                window.location.assign(returnUrl);
            }
            showBpaSaveConfirmation(result.message || "Disimpan");
            return;
        }

        if (!response.ok) {
            throw new Error(`Borang tidak dapat disimpan (HTTP ${response.status}).`);
        }

        const parsedPage = new DOMParser().parseFromString(
            await response.text(),
            "text/html"
        );
        const main = parsedPage.querySelector("main.main-content");
        if (!main) {
            throw new Error("Respons borang tidak mengandungi kandungan yang dijangka.");
        }

        const submittedPath = appPathname(new URL(modal.url).pathname);
        const refreshAfterSuccess = submittedPath.endsWith("/program_edit") ||
            submittedPath.endsWith("/bajet_add");
        const successAlert = main.querySelector(".alert.alert-success");
        if (modal.returnUrl && refreshAfterSuccess && successAlert) {
            const successMessage = successAlert.textContent.trim() || "Disimpan";
            const returnUrl = modal.returnUrl;
            await closeBpaAddModal();
            try {
                await navigateTo(returnUrl, true);
            } catch (error) {
                console.error("BPA page refresh error after form submission:", error);
                window.location.assign(returnUrl);
            }
            showBpaSaveConfirmation(successMessage);
            return;
        }

        installBpaModalPageStyles(parsedPage, modal.previousStyles);
        const body = bpaAddModal.dialog.querySelector(".bpa-create-dialog__body");
        resolveBpaPageLinks(main, modal.url);
        body.innerHTML = main.innerHTML;
        moveBpaModalFooter(bpaAddModal.dialog);
        prepareBpaSkuModal(bpaAddModal.dialog);
        prepareBpaAgensiModal(bpaAddModal.dialog);
        const unitProgramMode = getBpaUnitProgramModalMode(submittedPath);
        if (unitProgramMode === "add" || unitProgramMode === "edit") {
            prepareBpaUnitProgramModal(bpaAddModal.dialog, unitProgramMode);
        }
        addBpaFormAction(bpaAddModal.dialog, bpaAddModal.url);
        await executeBpaPageScripts(parsedPage, modal.url);
        showBpaFormAlerts(bpaAddModal.dialog);
        body.scrollTop = 0;
        bpaAddModal.dialog.querySelector(".bpa-create-dialog__close").focus();
    } catch (error) {
        console.error("BPA form submission error:", error);
        showBpaAppAlert(error.message || "Borang tidak dapat disimpan.", "danger");
    } finally {
        if (submitButton?.isConnected) submitButton.disabled = false;
    }
}

async function openBpaAddModal(url, trigger) {
    const target = new URL(url, window.location.href);
    const response = await fetch(target.href, {
        headers: { "X-App-Modal": "true" }
    });
    if (!response.ok) {
        throw new Error(`Borang tidak dapat dimuat (HTTP ${response.status}).`);
    }

    const parsedPage = new DOMParser().parseFromString(
        await response.text(),
        "text/html"
    );
    const main = parsedPage.querySelector("main.main-content");
    if (!main) {
        throw new Error("Halaman borang tidak mengandungi kandungan yang dijangka.");
    }

    const titleByPath = {
        "/bpa/admin/user_add": "Tambah User",
        "/bpa/admin/bajet_add": "Tambah Bajet",
        "/bpa/admin/bajet_edit": "Edit Bajet",
        "/bpa/admin/sku_add": "Tambah SKU",
        "/bpa/admin/sku_edit": "Edit SKU",
        "/bpa/admin/agensi_add": "Tambah Agensi",
        "/bpa/admin/agensi_edit": "Edit Agensi",
        "/bpa/upp/program_add": "Tambah Program UPP",
        "/bpa/uak/program_add": "Tambah Program UAK",
        "/bpa/upu/program_add": "Tambah Program UPU",
        "/bpa/upa/program_add": "Tambah Program UPA",
        "/bpa/ulk/program_add": "Tambah Program ULK",
        "/bpa/upp/program_view": "Detail Program UPP",
        "/bpa/uak/program_view": "Detail Program UAK",
        "/bpa/upu/program_view": "Detail Program UPU",
        "/bpa/upa/program_view": "Detail Program UPA",
        "/bpa/ulk/program_view": "Detail Program ULK",
        "/bpa/upp/program_edit": "Edit Program UPP",
        "/bpa/uak/program_edit": "Edit Program UAK",
        "/bpa/upu/program_edit": "Edit Program UPU",
        "/bpa/upa/program_edit": "Edit Program UPA",
        "/bpa/ulk/program_edit": "Edit Program ULK"
    };
    const targetPathname = appPathname(target.pathname);
    const targetRoutePath = targetPathname.replace(/\.php$/, "");
    const isProgramModal = isBpaProgramModalPath(targetPathname);
    const unitProgramMode = getBpaUnitProgramModalMode(targetPathname);
    const isUnitProgramModal = Boolean(unitProgramMode);
    const title = titleByPath[targetRoutePath] || "Tambah";
    const subtitle = main.querySelector("[data-bpa-modal-subtitle]")?.dataset.bpaModalSubtitle || "";
    resolveBpaPageLinks(main, target.href);
    const dialog = document.createElement("dialog");
    dialog.className = `bpa-create-dialog${["/bpa/admin/sku_add", "/bpa/admin/sku_edit"].includes(targetPathname) ? " bpa-create-dialog--sku" : ""}${["/bpa/admin/agensi_add", "/bpa/admin/agensi_edit"].includes(targetPathname) ? " bpa-create-dialog--agensi bpa-create-dialog--structured" : ""}${targetPathname === "/bpa/admin/bajet_edit" ? " bpa-create-dialog--budget-edit" : ""}${isProgramModal ? " bpa-create-dialog--program" : ""}${isUnitProgramModal ? ` bpa-create-dialog--unit-program bpa-create-dialog--unit-program-${unitProgramMode}` : ""}`;
    dialog.setAttribute("aria-labelledby", "bpa-create-dialog-title");
    dialog.innerHTML = `
        <header class="bpa-create-dialog__header">
            <div class="bpa-create-dialog__heading">
                <h2 id="bpa-create-dialog-title"></h2>
                ${subtitle ? '<p class="bpa-create-dialog__subtitle"></p>' : ""}
            </div>
            <button type="button" class="bpa-create-dialog__close" aria-label="Tutup borang">&times;</button>
        </header>
        <div class="bpa-create-dialog__body"></div>
    `;
    dialog.querySelector("#bpa-create-dialog-title").textContent = title;
    if (subtitle) dialog.querySelector(".bpa-create-dialog__subtitle").textContent = subtitle;
    dialog.querySelector(".bpa-create-dialog__body").innerHTML = main.innerHTML;
    moveBpaModalFooter(dialog);
    prepareBpaSkuModal(dialog);
    prepareBpaSkuEditModal(dialog);
    prepareBpaAgensiModal(dialog);
    if (isUnitProgramModal) prepareBpaUnitProgramModal(dialog, unitProgramMode);
    addBpaFormAction(dialog, target.href);

    bpaAddModal = {
        dialog,
        url: target.href,
        trigger,
        returnUrl: isProgramModal || isUnitProgramModal || ["/bpa/admin/bajet_add", "/bpa/admin/bajet_edit", "/bpa/admin/sku_add", "/bpa/admin/sku_edit", "/bpa/admin/agensi_add", "/bpa/admin/agensi_edit"].includes(targetPathname)
            ? window.location.href
            : null,
        previousStyles: [...document.querySelectorAll("style[data-bpa-page-style]")]
            .map(style => style.cloneNode(true))
    };

    dialog.addEventListener("cancel", event => {
        event.preventDefault();
        closeBpaAddModal();
    });
    dialog.addEventListener("keydown", event => {
        if (event.key === "Escape") {
            const companyDropdown = event.target instanceof Element
                ? event.target.closest("[data-agensi-company-combobox]")
                : null;
            if (companyDropdown?.classList.contains("is-open")) {
                event.preventDefault();
                event.stopPropagation();
                closeAgensiCompanyDropdown(companyDropdown);
                return;
            }
            event.preventDefault();
            closeBpaAddModal();
        }
    }, true);
    dialog.addEventListener("click", async event => {
        if (event.target === dialog) {
            closeBpaAddModal();
            return;
        }

        const skuExampleToggle = event.target.closest(".bpa-sku-example-toggle, .bpa-sku-example-close");
        if (skuExampleToggle) {
            const isCollapsed = dialog.classList.toggle("bpa-create-dialog--sku-example-collapsed");
            const toggle = dialog.querySelector(".bpa-sku-example-toggle");
            toggle.setAttribute("aria-expanded", String(!isCollapsed));
            toggle.setAttribute(
                "aria-label",
                isCollapsed ? "Tunjukkan contoh" : "Sembunyikan contoh"
            );
            toggle.innerHTML = `<i class="bi ${isCollapsed ? "bi-lightbulb" : "bi-lightbulb-fill"}" aria-hidden="true"></i>`;
            return;
        }

        if (event.target.closest(".bpa-create-dialog__close")) {
            closeBpaAddModal();
            return;
        }

        const link = event.target.closest("a[href]");
        if (!link) return;

        event.preventDefault();
        const href = link.href;
        const target = new URL(href, window.location.href);
        const targetPathname = appPathname(target.pathname);
        if (isBpaProgramModalPath(targetPathname)) {
            const trigger = bpaAddModal?.trigger;
            await closeBpaAddModal();
            openBpaAddModal(href, trigger).catch(error => {
                console.error("Program modal navigation error:", error);
                window.alert(error.message || "Halaman program tidak dapat dimuat.");
            });
            return;
        }
        if (isBpaProgramListPath(targetPathname)) {
            const returnUrl = bpaAddModal?.returnUrl;
            await closeBpaAddModal();
            if (returnUrl) {
                navigateTo(returnUrl, true).catch(error => {
                    console.error("Program list navigation error:", error);
                    window.location.assign(returnUrl);
                });
            }
            return;
        }
        await closeBpaAddModal();
        navigateTo(href).catch(error => {
            console.error("Page navigation error:", error);
        });
    });
    dialog.addEventListener("submit", event => {
        const form = event.target;
        if (!(form instanceof HTMLFormElement)) return;
        event.preventDefault();
        submitBpaAddForm(form);
    });

    document.body.append(dialog);
    installBpaModalPageStyles(parsedPage, bpaAddModal.previousStyles);
    try {
        await executeBpaPageScripts(parsedPage, target.href);
        dialog.showModal();
        showBpaFormAlerts(dialog);
        document.querySelectorAll("#sidebar .nav-item").forEach(item => {
            item.classList.toggle("active", item.href === target.href);
        });
        const firstField = dialog.querySelector(".bpa-create-dialog__body input:not([type='hidden']), .bpa-create-dialog__body select, .bpa-create-dialog__body textarea");
        (firstField || dialog.querySelector(".bpa-create-dialog__close")).focus();
    } catch (error) {
        await closeBpaAddModal();
        throw error;
    }
}

function updateHistory(target, replace) {
    if (replace) {
        window.history.replaceState({}, "", target.href);
    } else {
        window.history.pushState({}, "", target.href);
    }
}

function resetPageContentScroll() {
    if (!pageContent) return;
    cancelAppScrollAnimation(pageContent);
    pageContent.scrollTop = 0;
}

async function notifyPageLoaded() {
    pageLoadTasks = [];
    document.dispatchEvent(new Event("app:page-loaded"));
    showBpaPageAlerts();
    initializeCustomSelects();

    if (typeof window.initHeader === "function") {
        await window.initHeader();
    }
    await waitForPageLoadTasks(pageLoadTasks);
    await initializeBpaDashboardSwitcher();
    initializeBpaProgramListSwitcher();
}

async function navigateTo(url, replace = false) {
    const target = new URL(url, window.location.origin);
    if (
        window.APP_BASE_PATH &&
        target.origin === window.location.origin &&
        target.pathname !== window.APP_BASE_PATH &&
        !target.pathname.startsWith(`${window.APP_BASE_PATH}/`)
    ) {
        target.pathname = window.appUrl(target.pathname);
    }
    let targetPathname = appPathname(target.pathname);
    if (targetPathname === "/penerima-peserta") {
        target.pathname = window.appUrl("/penerima-bantuan");
        targetPathname = "/penerima-bantuan";
    } else if (targetPathname === "/bpa/admin/dashboard_admin") {
        target.pathname = window.appUrl("/bpa/dashboard");
        targetPathname = "/bpa/dashboard";
    } else {
        const unitDashboard = targetPathname.match(/^\/bpa\/(uak|upu|upa|ulk)\/dashboard$/i);
        if (unitDashboard) {
            target.pathname = window.appUrl("/bpa/dashboard");
            target.searchParams.set("unit", unitDashboard[1].toUpperCase());
            targetPathname = "/bpa/dashboard";
        } else {
            const unitProgramList = targetPathname.match(/^\/bpa\/(upp|uak|upu|upa|ulk)\/program_list$/i);
            if (unitProgramList) {
                target.pathname = window.appUrl("/bpa/laporan/program_list");
                target.searchParams.set("unit", unitProgramList[1].toUpperCase());
                targetPathname = "/bpa/laporan/program_list";
            }
        }
    }
    const supported =
        targetPathname === "/" ||
        targetPathname === "/set-data" ||
        /^\/set-data\/\d+$/.test(targetPathname) ||
        targetPathname === "/muat-naik" ||
        targetPathname === "/penerima-peserta" ||
        targetPathname === "/peserta-program" ||
        targetPathname === "/penerima-bantuan" ||
        targetPathname === "/aktiviti-pengguna" ||
        targetPathname === "/akaun-pengguna" ||
        targetPathname === "/pengurusan-pengguna";
    const navigableBpaPages = [
        "/bpa/dashboard",
        "/bpa/admin/bajet_list",
        "/bpa/admin/sku_list",
        "/bpa/admin/agensi_list",
        "/bpa/admin/user_list",
        "/bpa/admin/user_edit",
        "/bpa/laporan/program_list"
    ];
    const isBpaPage = navigableBpaPages.some(path =>
        targetPathname === path || targetPathname === `${path}.php`
    );

    if (target.origin !== window.location.origin) {
        window.location.assign(target.href);
        return;
    }
    if (targetPathname.startsWith("/bpa/") && !isBpaPage) {
        const dashboardUrl = typeof window.appUrl === "function"
            ? window.appUrl("/bpa/dashboard")
            : "/bpa/dashboard";
        window.location.assign(dashboardUrl);
        return;
    }
    if (!supported && !isBpaPage) {
        window.location.assign(target.href);
        return;
    }

    const requestedDashboardUnit = target.searchParams.get("unit");
    const userDashboardUnit = String(window.appCurrentUser?.unit ?? "")
        .trim()
        .toUpperCase();
    const availableDashboardUnits = ["BPA", "UPP", "UAK", "UPU", "UPA", "ULK"]
        .filter(unit => window.appCurrentUser?.permissions?.[`bpaDashboard${unit}`]?.access === true);
    const defaultDashboardUnit = availableDashboardUnits.includes(userDashboardUnit)
        ? userDashboardUnit
        : availableDashboardUnits[0] || "BPA";
    const targetDashboardUnit = (requestedDashboardUnit || defaultDashboardUnit).toUpperCase();
    const displayedDashboardRoot = displayedPagePath === "/bpa/dashboard"
        ? pageContent?.querySelector(".bpa-shell-page")
        : null;
    const displayedDashboardUnit = displayedDashboardRoot
        ? (displayedDashboardRoot.dataset.dashboardUnit ||
            new URL(window.location.href).searchParams.get("unit") ||
            "BPA").toUpperCase()
        : null;
    const dashboardUnitChanged =
        targetPathname === "/bpa/dashboard" &&
        displayedDashboardUnit !== null &&
        displayedDashboardUnit !== targetDashboardUnit;
    const pageChanged = displayedPagePath !== targetPathname || dashboardUnitChanged;
    const isSidebarPage = [...document.querySelectorAll("#sidebar a")].some(link =>
        appPathname(new URL(link.href, window.location.href).pathname) === targetPathname
    );
    const hasPageEntryTransition =
        isSidebarPage ||
        targetPathname === "/muat-naik" ||
        targetPathname === "/set-data" ||
        targetPathname.startsWith("/set-data/") ||
        targetPathname === "/pengurusan-pengguna" ||
        targetPathname === "/aktiviti-pengguna" ||
        targetPathname === "/akaun-pengguna";
    const suppressPageEntryAnimations = isSidebarPage && pageChanged;
    const animateBpaDashboardOnEntry =
        targetPathname === "/bpa/dashboard" &&
        targetDashboardUnit === "BPA";
    const animateUnitDashboardOnEntry =
        targetPathname === "/bpa/dashboard" &&
        targetDashboardUnit !== "BPA" &&
        pageChanged;
    const shouldAnimatePageEntry =
        hasPageEntryTransition &&
        !animateBpaDashboardOnEntry &&
        !animateUnitDashboardOnEntry;
    let pageEntryHidden = false;
    let pageEntryAnimations = [];

    if (leaveConfirmationPending) return;

    const hasUnsavedChanges = typeof window.hasUnsavedTableChanges === "function" &&
        window.hasUnsavedTableChanges();
    const isSaving = typeof window.isSavingTableChanges === "function" &&
        window.isSavingTableChanges();
    if (hasUnsavedChanges || isSaving) {
        if (!await confirmLeavingWithUnsavedChanges()) return;
        if (typeof window.resetTableState === "function") window.resetTableState();
    }

    if (
        targetPathname === "/bpa/dashboard" &&
        displayedPagePath === "/bpa/dashboard" &&
        !dashboardUnitChanged &&
        !target.searchParams.has("tahun")
    ) {
        animatePageEntry(pageContent);
        return;
    }

    if (targetPathname !== "/bpa/dashboard") {
        clearBpaUppAdditionalChartGridCache();
        bpaDashboardCache?.clear();
    } else if (!target.searchParams.has("tahun")) {
        bpaDashboardCache?.clear();
    }

    initialPageTasks = [];
    pageLoadTasks = [];
    if (suppressPageEntryAnimations) {
        document.body.classList.add("app-sidebar-page-navigation");
    }

    try {
        let parsedPage = null;
        if (targetPathname === "/" && dashboardNode) {
            await replacePageContent(() => {
                if (displayedPagePath === "/bpa/dashboard") {
                    destroyBpaDashboardCharts(pageContent);
                }
                removeBpaPageStyles();
                pageContent.replaceChildren(dashboardNode);
                if (pageChanged) resetPageContentScroll();
            });
            if (pageChanged) resetPageContentScroll();
            displayedPagePath = targetPathname;
            updateHistory(target, replace);
            updateActiveNavigation(targetPathname);
            await notifyPageLoaded();
            await finishPageLoading();
            return;
        }

        const cacheKey = target.pathname + target.search;
        let markup = isBpaPage ? null : pageCache.get(cacheKey);

        if (!markup) {
            const response = await fetch(
                target.pathname + target.search,
                isBpaPage ? {
                    headers: {
                        "X-App-Navigation": "true"
                    }
                } : {
                    headers: {
                        "X-App-Fragment": "true"
                    }
                }
            );

            if (!response.ok) {
                throw new Error(`Page HTTP ${response.status}`);
            }

            const fragment = await response.text();
            parsedPage = new DOMParser().parseFromString(
                fragment,
                "text/html"
            );
            const main = parsedPage.querySelector("main.main-content");

            if (!main) {
                if (isBpaPage) {
                    console.warn(
                        "BPA page returned without BAPIM shell content; falling back to full navigation.",
                        target.href
                    );
                    window.location.assign(target.href);
                    return;
                }
                throw new Error("Page fragment is missing main content.");
            }

            markup = main.innerHTML;
            if (!isBpaPage) pageCache.set(cacheKey, markup);
        }

        if (
            (animateBpaDashboardOnEntry || animateUnitDashboardOnEntry || shouldAnimatePageEntry) &&
            pageContent
        ) {
            pageContent.style.visibility = "hidden";
            pageEntryHidden = true;
        }

        await replacePageContent(() => {
            if (isBpaPage && parsedPage) {
                installBpaPageStyles(parsedPage);
            } else if (!isBpaPage) {
                removeBpaPageStyles();
            }
            if (displayedPagePath === "/bpa/dashboard") {
                destroyBpaDashboardCharts(pageContent);
            }
            pageContent.innerHTML = markup;
            if (pageChanged) resetPageContentScroll();
        });
        if (pageChanged) resetPageContentScroll();
        displayedPagePath = targetPathname;
        if (isBpaPage && parsedPage) {
            await executeBpaPageScripts(parsedPage, target.href);
        }
        updateHistory(target, replace);
        updateActiveNavigation(targetPathname);
        if (animateBpaDashboardOnEntry) {
            initializeBpaDashboardSwitcher();
            document.body.classList.remove("app-sidebar-page-navigation");
            const root = pageContent?.querySelector(".bpa-dashboard-content");
            if (!root) {
                throw new Error("Kandungan papan pemuka BPA tiada selepas pemuatan halaman.");
            }
            animateBpaDashboardEntry(root);
            pageContent.style.removeProperty("visibility");
            pageEntryHidden = false;
        }
        await notifyPageLoaded();
        if (animateUnitDashboardOnEntry) {
            await nextFrame();
            await nextFrame();
            if (targetDashboardUnit !== "UPP") {
                const root = pageContent?.querySelector(".bpa-shell-page");
                if (!root) {
                    throw new Error("Kandungan papan pemuka unit tiada selepas pemuatan halaman.");
                }
                pageEntryAnimations.push(...animateBpaDashboardParticipantCards(root, {
                    includeDashboardCards: true,
                    paused: true
                }));
                pageEntryAnimations.push(...animateBpaDashboardEntry(root, {
                    includeSelector: false,
                    includeDashboardCards: false,
                    paused: true
                }));
            }
            pageContent?.style.removeProperty("visibility");
            pageEntryHidden = false;
        }
        if (shouldAnimatePageEntry) {
            animatePageEntry(pageContent);
            pageContent.style.removeProperty("visibility");
            pageEntryHidden = false;
        }
        await finishPageLoading();
        if (pageEntryAnimations.length) {
            document.body.classList.remove("app-sidebar-page-navigation");
            await nextFrame();
            pageEntryAnimations.forEach(animation => animation.play());
        }
    } catch (error) {
        await finishPageLoading();
        throw error;
    } finally {
        if (pageEntryHidden) {
            pageContent?.style.removeProperty("visibility");
        }
        document.body.classList.remove("app-sidebar-page-navigation");
    }
}

document.addEventListener("click", event => {
    const dashboardCard = event.target instanceof Element
        ? event.target.closest("[data-bpa-dashboard-unit]")
        : null;
    if (dashboardCard) {
        const toolbar = dashboardCard.closest(".bpa-dashboard-selector");
        const root = toolbar?.nextElementSibling;
        if (toolbar && root?.classList.contains("bpa-shell-page")) {
            selectBpaDashboard(dashboardCard.dataset.bpaDashboardUnit, toolbar, root)
                .catch(error => {
                    console.error("BPA dashboard load error:", error);
                    showBpaDashboardError(root, error);
                });
        }
        return;
    }

    const programListCard = event.target instanceof Element
        ? event.target.closest("[data-bpa-program-list-unit]")
        : null;
    if (programListCard) {
        const selector = programListCard.closest(".bpa-program-list-selector");
        const root = selector?.nextElementSibling;
        if (selector && root?.classList.contains("bpa-shell-page")) {
            const parameters = new URLSearchParams(window.location.search);
            parameters.delete("unit");
            selectBpaProgramList(
                programListCard.dataset.bpaProgramListUnit,
                selector,
                root,
                parameters
            ).catch(error => {
                console.error("BPA program list load error:", error);
                showBpaDashboardError(root, error);
            });
        }
        return;
    }

    const link = event.target instanceof Element
        ? event.target.closest("a[href]")
        : null;
    if (
        !link ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        link.target ||
        link.hasAttribute("download")
    ) {
        return;
    }

    const target = new URL(link.href, window.location.href);
    const targetPathname = appPathname(target.pathname);
    const isBpaFormPage = [
        "/bpa/admin/user_add",
        "/bpa/admin/bajet_add",
        "/bpa/admin/bajet_edit",
        "/bpa/admin/sku_add",
        "/bpa/admin/sku_edit",
        "/bpa/admin/agensi_add",
        "/bpa/admin/agensi_edit"
    ].includes(targetPathname) || isBpaUnitProgramAddPath(targetPathname);
    if (
        (!isBpaFormPage && !isBpaProgramModalPath(targetPathname)) ||
        target.origin !== window.location.origin
    ) return;

    event.preventDefault();
    openBpaAddModal(target.href, link).catch(error => {
        console.error("BPA form open error:", error);
        window.alert(error.message || "Borang tidak dapat dimuat.");
    });
});

document.addEventListener("submit", event => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (!form.matches("[data-program-filter-form], [data-unit-program-filter-form]")) return;
    const root = form.closest(".bpa-shell-page");
    const selector = root?.previousElementSibling;
    if (!selector?.classList.contains("bpa-program-list-selector")) return;

    event.preventDefault();
    const unit = selector.dataset.activeUnit || "BPA";
    const method = (form.method || "GET").toUpperCase();
    const parameters = method === "GET"
        ? new URLSearchParams(new FormData(form))
        : new URLSearchParams(window.location.search);
    parameters.delete("unit");
    const body = method === "GET" ? undefined : new FormData(form);
    const controller = new AbortController();
    programFilterController?.abort();
    programFilterController = controller;
    selectBpaProgramList(unit, selector, root, parameters, {
        method,
        body,
        preserveLayout: true,
        signal: controller.signal
    }).catch(error => {
        if (error?.name === "AbortError") return;
        console.error("BPA program list filter error:", error);
        showBpaDashboardError(root, error);
    }).finally(() => {
        if (programFilterController === controller) {
            programFilterController = null;
        }
    });
});

document.addEventListener("click", event => {
    const link = event.target.closest("#sidebar a, a[data-app-navigation]");

    if (
        !link ||
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
    ) {
        return;
    }

    event.preventDefault();
    navigateTo(link.href).catch(error => {
        console.error("Page navigation error:", error);
    });
});

let skuFilterTimer = null;
let skuFilterController = null;
let restoringSkuFilterControls = false;
let agensiFilterTimer = null;
let agensiFilterController = null;
let restoringAgensiFilterControls = false;

async function updateSkuFilterResults(target, { updateAddress = true, replaceHistory = false } = {}) {
    const form = document.querySelector("[data-sku-filter-form]");
    const page = form?.closest('[data-bpa-list-page="sku"]');
    const table = page?.querySelector(".sku-table-card");
    if (!form || !page || !table) {
        throw new Error("SKU filter results could not be found.");
    }
    const scrollContainer = document.querySelector("#page-content") || page;

    skuFilterController?.abort();
    const controller = new AbortController();
    skuFilterController = controller;
    table.setAttribute("aria-busy", "true");

    try {
        const response = await fetch(`${target.pathname}${target.search}`, {
            signal: controller.signal,
            headers: { "X-Requested-With": "XMLHttpRequest" }
        });
        if (!response.ok) {
            throw new Error(`SKU filter request failed with status ${response.status}.`);
        }

        const markup = await response.text();
        const documentFromResponse = new DOMParser().parseFromString(markup, "text/html");
        const updatedPage = documentFromResponse.querySelector('[data-bpa-list-page="sku"]');
        const updatedForm = updatedPage?.querySelector("[data-sku-filter-form]");
        const updatedTable = updatedPage?.querySelector(".sku-table-card");
        const updatedTitle = updatedPage?.querySelector("[data-sku-year-title]");
        if (!updatedForm || !updatedTable || !updatedTitle) {
            throw new Error("SKU filter response did not contain updated results.");
        }
        if (controller.signal.aborted) return false;

        const scrollTop = scrollContainer.scrollTop;
        page.querySelector("[data-sku-year-title]")?.replaceWith(updatedTitle.cloneNode(true));
        page.querySelector("[data-sku-filter-error]")?.remove();
        const currentSearch = form.querySelector("input[name='q']");
        const updatedSearch = updatedForm.querySelector("input[name='q']");
        if (currentSearch && updatedSearch) currentSearch.value = updatedSearch.value;

        restoringSkuFilterControls = true;
        try {
            form.querySelectorAll("select").forEach(select => {
                const updatedSelect = Array.from(updatedForm.querySelectorAll("select"))
                    .find(option => option.name === select.name);
                if (!updatedSelect) return;

                select.replaceChildren(
                    ...Array.from(updatedSelect.options, option => option.cloneNode(true))
                );
                select.value = updatedSelect.value;
                select.dispatchEvent(new Event("change", { bubbles: true }));
            });
        } finally {
            restoringSkuFilterControls = false;
        }

        updatedTable.classList.add("sku-table-enter");
        table.replaceWith(updatedTable);
        scrollContainer.scrollTop = scrollTop;
        window.requestAnimationFrame(() => {
            if (scrollContainer.isConnected) scrollContainer.scrollTop = scrollTop;
        });

        page.querySelectorAll("a[data-sku-export]").forEach(link => {
            const exportUrl = new URL(link.href, window.location.href);
            exportUrl.search = target.search;
            link.href = exportUrl.href;
        });

        if (updateAddress && target.href !== window.location.href) {
            updateHistory(target, replaceHistory);
        }
        return true;
    } catch (error) {
        if (error.name === "AbortError") return false;
        console.error("SKU filter error:", error);
        const status = document.createElement("div");
        status.className = "alert alert-danger py-2 mb-3";
        status.setAttribute("role", "alert");
        status.dataset.skuFilterError = "";
        status.textContent = "Penapis SKU gagal dimuatkan. Sila cuba lagi.";
        page.querySelector("[data-sku-filter-error]")?.remove();
        page.insertBefore(status, page.querySelector(".sku-table-card"));
        return false;
    } finally {
        if (skuFilterController === controller) {
            skuFilterController = null;
            page.querySelector(".sku-table-card")?.removeAttribute("aria-busy");
        }
    }
}

async function updateAgensiFilterResults(target, { updateAddress = true, replaceHistory = false } = {}) {
    const form = document.querySelector("[data-agensi-filter-form]");
    const page = form?.closest('[data-bpa-list-page="agensi"]');
    const table = page?.querySelector(".sku-table-card");
    if (!form || !page || !table) {
        throw new Error("Agensi filter results could not be found.");
    }

    agensiFilterController?.abort();
    const controller = new AbortController();
    agensiFilterController = controller;
    table.setAttribute("aria-busy", "true");

    try {
        const response = await fetch(`${target.pathname}${target.search}`, {
            signal: controller.signal,
            headers: { "X-Requested-With": "XMLHttpRequest" }
        });
        if (!response.ok) {
            throw new Error(`Agensi filter request failed with status ${response.status}.`);
        }

        const markup = await response.text();
        const documentFromResponse = new DOMParser().parseFromString(markup, "text/html");
        const updatedPage = documentFromResponse.querySelector('[data-bpa-list-page="agensi"]');
        const updatedForm = updatedPage?.querySelector("[data-agensi-filter-form]");
        const updatedTable = updatedPage?.querySelector(".sku-table-card");
        if (!updatedForm || !updatedTable) {
            throw new Error("Agensi filter response did not contain updated results.");
        }
        if (controller.signal.aborted) return false;

        const scrollContainer = document.querySelector("#page-content") || page;
        const scrollTop = scrollContainer.scrollTop;
        page.querySelector("[data-agensi-filter-error]")?.remove();

        const currentSearch = form.querySelector("input[name='q']");
        const updatedSearch = updatedForm.querySelector("input[name='q']");
        if (currentSearch && updatedSearch) currentSearch.value = updatedSearch.value;

        restoringAgensiFilterControls = true;
        try {
            form.querySelectorAll("select").forEach(select => {
                const updatedSelect = Array.from(updatedForm.querySelectorAll("select"))
                    .find(option => option.name === select.name);
                if (!updatedSelect) return;
                select.replaceChildren(
                    ...Array.from(updatedSelect.options, option => option.cloneNode(true))
                );
                select.value = updatedSelect.value;
                select.dispatchEvent(new Event("change", { bubbles: true }));
            });
        } finally {
            restoringAgensiFilterControls = false;
        }

        updatedTable.classList.add("sku-table-enter");
        table.replaceWith(updatedTable);
        scrollContainer.scrollTop = scrollTop;
        window.requestAnimationFrame(() => {
            if (scrollContainer.isConnected) scrollContainer.scrollTop = scrollTop;
        });

        if (updateAddress && target.href !== window.location.href) {
            updateHistory(target, replaceHistory);
        }
        return true;
    } catch (error) {
        if (error.name === "AbortError") return false;
        console.error("Agensi filter error:", error);
        const status = document.createElement("div");
        status.className = "alert alert-danger py-2 mb-3";
        status.setAttribute("role", "alert");
        status.dataset.agensiFilterError = "";
        status.textContent = "Penapis Agensi gagal dimuatkan. Sila cuba lagi.";
        page.querySelector("[data-agensi-filter-error]")?.remove();
        page.insertBefore(status, page.querySelector(".sku-table-card"));
        return false;
    } finally {
        if (agensiFilterController === controller) {
            agensiFilterController = null;
            page.querySelector(".sku-table-card")?.removeAttribute("aria-busy");
        }
    }
}

let budgetFilterTimer = null;
let budgetFilterController = null;
let restoringBudgetFilterControls = false;

async function updateBudgetFilterResults(target, { updateAddress = true, replaceHistory = false } = {}) {
    const form = document.querySelector("[data-budget-filter-form]");
    const page = form?.closest('[data-bpa-list-page="budget"]');
    const summary = page?.querySelector(".budget-summary-cards");
    const table = page?.querySelector(".budget-table-card");
    if (!form || !page || !summary || !table) {
        throw new Error("Budget filter results could not be found.");
    }

    budgetFilterController?.abort();
    const controller = new AbortController();
    budgetFilterController = controller;
    table.setAttribute("aria-busy", "true");

    try {
        const response = await fetch(`${target.pathname}${target.search}`, {
            signal: controller.signal,
            headers: { "X-Requested-With": "XMLHttpRequest" }
        });
        if (!response.ok) {
            throw new Error(`Budget filter request failed with status ${response.status}.`);
        }

        const markup = await response.text();
        const documentFromResponse = new DOMParser().parseFromString(markup, "text/html");
        const updatedPage = documentFromResponse.querySelector('[data-bpa-list-page="budget"]');
        const updatedForm = updatedPage?.querySelector("[data-budget-filter-form]");
        const updatedSummary = updatedPage?.querySelector(".budget-summary-cards");
        const updatedTable = updatedPage?.querySelector(".budget-table-card");
        const updatedTitle = updatedPage?.querySelector("[data-budget-year-title]");
        if (!updatedForm || !updatedSummary || !updatedTable || !updatedTitle) {
            throw new Error("Budget filter response did not contain updated results.");
        }
        if (controller.signal.aborted) return false;

        const scrollTop = page.scrollTop;
        page.querySelector("[data-budget-year-title]")?.replaceWith(updatedTitle.cloneNode(true));
        page.querySelector("[data-budget-filter-error]")?.remove();
        const currentSearch = form.querySelector("input[name='q']");
        const updatedSearch = updatedForm.querySelector("input[name='q']");
        if (currentSearch && updatedSearch) currentSearch.value = updatedSearch.value;

        restoringBudgetFilterControls = true;
        try {
            form.querySelectorAll("select").forEach(select => {
                const updatedSelect = Array.from(updatedForm.querySelectorAll("select"))
                    .find(option => option.name === select.name);
                if (!updatedSelect) return;

                select.replaceChildren(
                    ...Array.from(updatedSelect.options, option => option.cloneNode(true))
                );
                select.value = updatedSelect.value;
                select.dispatchEvent(new Event("change", { bubbles: true }));
            });
        } finally {
            restoringBudgetFilterControls = false;
        }

        summary.replaceWith(updatedSummary);
        animateBpaDashboardKpiNumbers(updatedSummary, ".summary-card .fs-5");
        updatedTable.classList.add("budget-table-enter");
        table.replaceWith(updatedTable);
        page.scrollTop = scrollTop;
        window.requestAnimationFrame(() => {
            if (page.isConnected) page.scrollTop = scrollTop;
        });
        if (updateAddress && target.href !== window.location.href) {
            updateHistory(target, replaceHistory);
        }
        return true;
    } catch (error) {
        if (error.name === "AbortError") return false;
        console.error("Budget filter error:", error);
        const status = document.createElement("div");
        status.className = "alert alert-danger py-2 mb-3";
        status.setAttribute("role", "alert");
        status.dataset.budgetFilterError = "";
        status.textContent = "Penapis bajet gagal dimuatkan. Sila cuba lagi.";
        page.querySelector("[data-budget-filter-error]")?.remove();
        page.insertBefore(status, page.querySelector(".budget-summary-cards"));
        return false;
    } finally {
        if (budgetFilterController === controller) {
            budgetFilterController = null;
            page.querySelector(".budget-table-card")?.removeAttribute("aria-busy");
        }
    }
}

function confirmBpaDelete({ titleText, messageText }) {
    return window.confirmBpaAction({
        titleText,
        messageText,
        confirmText: "Padam"
    });
}

async function deleteBudget(form) {
    if (!await confirmBpaDelete({
        titleText: "Padam bajet?",
        messageText: "Adakah anda pasti mahu memadam bajet ini? Tindakan ini tidak boleh dibuat asal."
    })) return;

    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    let deleted = false;

    try {
        const response = await fetch(form.action || window.location.href, {
            method: "POST",
            body: new FormData(form),
            headers: { "X-Requested-With": "XMLHttpRequest" }
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
            throw new Error(result.message || "Gagal padam bajet.");
        }
        deleted = true;

        const refreshUrl = new URL(window.location.href);
        const refreshed = await updateBudgetFilterResults(refreshUrl, {
            updateAddress: refreshUrl.href !== window.location.href
        });
        if (!refreshed) {
            throw new Error("Bajet berjaya dipadam, tetapi senarai gagal dikemas kini.");
        }
        showBpaAppAlert(result.message || "Bajet berjaya dipadam.", "success");
    } catch (error) {
        console.error("Budget delete error:", error);
        showBpaAppAlert(
            deleted
                ? "Bajet berjaya dipadam, tetapi senarai gagal dikemas kini."
                : error.message || "Gagal padam bajet.",
            "danger"
        );
    } finally {
        if (submitButton?.isConnected) submitButton.disabled = false;
    }
}

async function deleteSku(form) {
    if (!await confirmBpaDelete({
        titleText: "Padam SKU?",
        messageText: "Adakah anda pasti mahu memadam SKU ini? Tindakan ini tidak boleh dibuat asal."
    })) return;

    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    let deleted = false;

    try {
        const response = await fetch(form.action || window.location.href, {
            method: "POST",
            body: new FormData(form),
            headers: { "X-Requested-With": "XMLHttpRequest" }
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
            throw new Error(result.message || "Gagal padam SKU.");
        }
        deleted = true;

        const refreshed = await updateSkuFilterResults(new URL(window.location.href), {
            updateAddress: false
        });
        if (!refreshed) {
            throw new Error("SKU berjaya dipadam, tetapi senarai gagal dikemas kini.");
        }
        showBpaAppAlert(result.message || "SKU berjaya dipadam.", "success");
    } catch (error) {
        console.error("SKU delete error:", error);
        showBpaAppAlert(
            deleted
                ? "SKU berjaya dipadam, tetapi senarai gagal dikemas kini."
                : error.message || "Gagal padam SKU.",
            "danger"
        );
    } finally {
        if (submitButton?.isConnected) submitButton.disabled = false;
    }
}

async function deleteAgensi(form) {
    if (!await confirmBpaDelete({
        titleText: "Padam Agensi?",
        messageText: "Adakah anda pasti mahu memadam rekod Agensi ini? Tindakan ini tidak boleh dibuat asal."
    })) return;

    const submitButton = form.querySelector('button[type="submit"]');
    if (submitButton) submitButton.disabled = true;
    let deleted = false;

    try {
        const response = await fetch(form.action || window.location.href, {
            method: "POST",
            body: new FormData(form),
            headers: { "X-Requested-With": "XMLHttpRequest" }
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
            throw new Error(result.message || "Gagal padam Agensi.");
        }
        deleted = true;

        const refreshed = await updateAgensiFilterResults(new URL(window.location.href), {
            updateAddress: false
        });
        if (!refreshed) {
            throw new Error("Agensi berjaya dipadam, tetapi senarai gagal dikemas kini.");
        }
        showBpaAppAlert(result.message || "Agensi berjaya dipadam.", "success");
    } catch (error) {
        console.error("Agensi delete error:", error);
        showBpaAppAlert(
            deleted
                ? "Agensi berjaya dipadam, tetapi senarai gagal dikemas kini."
                : error.message || "Gagal padam Agensi.",
            "danger"
        );
    } finally {
        if (submitButton?.isConnected) submitButton.disabled = false;
    }
}

document.addEventListener("input", event => {
    const skuInput = event.target instanceof Element
        ? event.target.closest("[data-sku-filter-form] input[name='q']")
        : null;
    if (skuInput) {
        window.clearTimeout(skuFilterTimer);
        skuFilterTimer = window.setTimeout(() => {
            skuInput.form?.requestSubmit();
        }, 300);
        return;
    }

    const agensiInput = event.target instanceof Element
        ? event.target.closest("[data-agensi-filter-form] input[name='q']")
        : null;
    if (agensiInput) {
        window.clearTimeout(agensiFilterTimer);
        agensiFilterTimer = window.setTimeout(() => {
            agensiInput.form?.requestSubmit();
        }, 300);
        return;
    }

    const input = event.target instanceof Element
        ? event.target.closest("[data-budget-filter-form] input[name='q']")
        : null;
    if (!input) return;

    window.clearTimeout(budgetFilterTimer);
    budgetFilterTimer = window.setTimeout(() => {
        input.form?.requestSubmit();
    }, 300);
});

document.addEventListener("change", event => {
    const skuControl = event.target instanceof Element
        ? event.target.closest("[data-sku-filter-form] select")
        : null;
    if (skuControl) {
        if (restoringSkuFilterControls) return;
        window.clearTimeout(skuFilterTimer);
        skuControl.form?.requestSubmit();
        return;
    }

    const agensiControl = event.target instanceof Element
        ? event.target.closest("[data-agensi-filter-form] select")
        : null;
    if (agensiControl) {
        if (restoringAgensiFilterControls) return;
        window.clearTimeout(agensiFilterTimer);
        agensiControl.form?.requestSubmit();
        return;
    }

    if (restoringBudgetFilterControls) return;
    const control = event.target instanceof Element
        ? event.target.closest("[data-budget-filter-form] select")
        : null;
    if (!control) return;

    window.clearTimeout(budgetFilterTimer);
    control.form?.requestSubmit();
});

document.addEventListener("submit", event => {
    const form = event.target;
    if (form instanceof HTMLFormElement && form.matches("[data-sku-delete-form]")) {
        event.preventDefault();
        deleteSku(form);
        return;
    }

    if (form instanceof HTMLFormElement && form.matches("[data-agensi-delete-form]")) {
        event.preventDefault();
        deleteAgensi(form);
        return;
    }

    if (form instanceof HTMLFormElement && form.matches("[data-budget-delete-form]")) {
        event.preventDefault();
        deleteBudget(form);
        return;
    }

    if (form instanceof HTMLFormElement && form.matches("[data-sku-filter-form]")) {
        event.preventDefault();
        window.clearTimeout(skuFilterTimer);
        const target = new URL(form.action || window.location.href, window.location.href);
        target.search = new URLSearchParams(new FormData(form)).toString();
        updateSkuFilterResults(target).catch(error => {
            console.error("SKU filter error:", error);
        });
        return;
    }

    if (form instanceof HTMLFormElement && form.matches("[data-agensi-filter-form]")) {
        event.preventDefault();
        window.clearTimeout(agensiFilterTimer);
        const target = new URL(form.action || window.location.href, window.location.href);
        target.search = new URLSearchParams(new FormData(form)).toString();
        updateAgensiFilterResults(target).catch(error => {
            console.error("Agensi filter error:", error);
        });
        return;
    }

    if (!(form instanceof HTMLFormElement) || !form.matches("[data-budget-filter-form]")) return;

    event.preventDefault();
    window.clearTimeout(budgetFilterTimer);
    const target = new URL(form.action || window.location.href, window.location.href);
    target.search = new URLSearchParams(new FormData(form)).toString();
    updateBudgetFilterResults(target).catch(error => {
        console.error("Budget filter error:", error);
    });
});

window.addEventListener("popstate", () => {
    if (bpaAddModal) closeBpaAddModal();
    if (
        window.location.pathname.endsWith("/bpa/admin/agensi_list") &&
        document.querySelector("[data-agensi-filter-form]")
    ) {
        updateAgensiFilterResults(new URL(window.location.href), { updateAddress: false }).catch(error => {
            console.error("Agensi filter history error:", error);
        });
        return;
    }
    if (
        window.location.pathname.endsWith("/bpa/admin/sku_list") &&
        document.querySelector("[data-sku-filter-form]")
    ) {
        updateSkuFilterResults(new URL(window.location.href), { updateAddress: false }).catch(error => {
            console.error("SKU filter history error:", error);
        });
        return;
    }
    if (
        window.location.pathname.endsWith("/bpa/admin/bajet_list") &&
        document.querySelector("[data-budget-filter-form]")
    ) {
        updateBudgetFilterResults(new URL(window.location.href), { updateAddress: false }).catch(error => {
            console.error("Budget filter history error:", error);
        });
        return;
    }
    navigateTo(window.location.href, true).catch(error => {
        console.error("Page navigation error:", error);
    });
});

window.addEventListener("app:navigate", event => {
    if (event.detail?.url) {
        navigateTo(event.detail.url).catch(error => {
            console.error("Page navigation error:", error);
        });
    }
});

document.addEventListener("layout:ready", () => {
    layoutReady = true;
    revealInitialPage();
    showBpaPageAlerts();
    updateActiveNavigation(appPathname(window.location.pathname));
    initializeBpaDashboardSwitcher();
    initializeBpaProgramListSwitcher();
});

window.addEventListener("load", () => {
    documentLoaded = true;
    revealInitialPage();
    initializeBpaDashboardSwitcher();
    initializeBpaProgramListSwitcher();
});

beginPageLoading();
updateActiveNavigation(appPathname(window.location.pathname));

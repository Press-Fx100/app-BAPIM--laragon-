(function () {
    const transitionDuration = 220;

    function animateAuthPageTransition(element, direction = "exit") {
        if (!element || typeof element.animate !== "function") {
            return Promise.resolve();
        }

        const entering = direction === "enter";
        const animation = element.animate(
            entering
                ? [
                    { opacity: 0 },
                    { opacity: 1 }
                ]
                : [
                    { opacity: 1 },
                    { opacity: 0 }
                ],
            {
                duration: transitionDuration,
                easing: entering ? "ease-out" : "ease-in",
                fill: entering ? "both" : "forwards"
            }
        );

        return new Promise(resolve => {
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;
                window.clearTimeout(timeout);
                resolve();
            };
            const timeout = window.setTimeout(finish, transitionDuration + 100);
            animation.addEventListener("finish", finish, { once: true });
            animation.addEventListener("cancel", finish, { once: true });
        });
    }

    window.animateAuthPageTransition = animateAuthPageTransition;

    document.addEventListener("app:initial-page-ready", () => {
        try {
            if (sessionStorage.getItem("authTransition") !== "login") {
                return;
            }
            sessionStorage.removeItem("authTransition");
        } catch (error) {
            console.error("Could not read the login transition state:", error);
            return;
        }
        animateAuthPageTransition(
            document.querySelector(".app-wrapper"),
            "enter"
        );
        document.body.classList.remove("auth-login-transition");
    }, { once: true });
})();

const authTransitionStateKey = "authPageTransitionTarget";
const authCardAnimationDuration = 350;
const authAnimationEasing = "cubic-bezier(.25, .1, .25, 1)";
const authFormTransitionInDuration = 190;
const authFormTransitionOutDuration = 260;
const authFormTransitionStagger = 20;

function waitForAuthAnimation(animation) {
    if (animation.playState === "finished") {
        return Promise.resolve();
    }

    return new Promise(resolve => {
        animation.addEventListener("finish", resolve, { once: true });
        animation.addEventListener("cancel", resolve, { once: true });
    });
}

function getVisibleAuthPanelChildren(panel) {
    return Array.from(panel.children).filter(element =>
        !element.hidden && getComputedStyle(element).display !== "none"
    );
}

function animateAuthPanelContent(panel, entering) {
    const children = getVisibleAuthPanelChildren(panel);
    const orderedChildren = entering ? children : children.reverse();
    const duration = entering
        ? authFormTransitionInDuration
        : authFormTransitionOutDuration;
    const easing = entering ? "ease-out" : authAnimationEasing;

    return orderedChildren.map((element, index) => element.animate(
        entering
            ? [
                { opacity: 0, transform: "translateY(6px)" },
                { opacity: 1, transform: "translateY(0px)" }
            ]
            : [
                { opacity: 1, transform: "translateY(0px)" },
                { opacity: 0, transform: "translateY(-6px)" }
            ],
        {
            duration,
            delay: index * authFormTransitionStagger,
            easing,
            fill: "both"
        }
    ));
}

function getAuthCardGeometry(card) {
    const brand = card.querySelector(".login-brand-panel");
    const badge = card.querySelector(".login-brand-products");
    const stripe = card.querySelector(".login-brand-stripe");
    if (!brand || !badge || !stripe) {
        throw new Error("The authentication card is missing its brand decorations.");
    }

    const cardRect = card.getBoundingClientRect();
    const brandRect = brand.getBoundingClientRect();
    const circle = getComputedStyle(brand, "::after");
    return {
        height: cardRect.height,
        cardTop: cardRect.top,
        stripeTop: stripe.getBoundingClientRect().top,
        circleTop: brandRect.bottom - parseFloat(circle.bottom) - parseFloat(circle.height)
    };
}

function pinAuthBrandBadge(card) {
    const badge = card.querySelector(".login-brand-products");
    if (!badge) {
        throw new Error("The authentication card is missing its BPA badge.");
    }

    const bounds = badge.getBoundingClientRect();
    const pinnedBadge = badge.cloneNode(true);
    pinnedBadge.setAttribute("aria-hidden", "true");
    pinnedBadge.removeAttribute("id");
    Object.assign(pinnedBadge.style, {
        position: "fixed",
        top: `${bounds.top}px`,
        left: `${bounds.left}px`,
        width: `${bounds.width}px`,
        height: `${bounds.height}px`,
        boxSizing: "border-box",
        margin: "0",
        zIndex: "2",
        pointerEvents: "none"
    });

    // Keep the original in the flex layout while its visual copy stays still.
    badge.style.opacity = "0";
    badge.style.pointerEvents = "none";
    document.body.appendChild(pinnedBadge);
}

function animateAuthBrandDecorations(card, startingGeometry, targetGeometry, cardAnimation) {
    const brand = card.querySelector(".login-brand-panel");
    const stripe = card.querySelector(".login-brand-stripe");
    let stripeShift = 0;

    return new Promise(resolve => {
        const update = () => {
            const currentGeometry = getAuthCardGeometry(card);
            const heightChange = targetGeometry.height - startingGeometry.height;
            const progress = heightChange === 0
                ? 1
                : Math.max(0, Math.min(
                    1,
                    (currentGeometry.height - startingGeometry.height) / heightChange
                ));
            const naturalStripeTop = currentGeometry.stripeTop - stripeShift;

            const stripeTop = startingGeometry.stripeTop
                + (targetGeometry.stripeTop - startingGeometry.stripeTop) * progress;
            const circleTop = startingGeometry.circleTop
                + (targetGeometry.circleTop - startingGeometry.circleTop) * progress;
            stripeShift = stripeTop - naturalStripeTop;
            const circleShift = circleTop - currentGeometry.circleTop;

            stripe.style.transform = `translateY(${stripeShift}px)`;
            brand.style.setProperty("--auth-brand-circle-shift", `${circleShift}px`);

            if (cardAnimation.playState === "finished" || cardAnimation.playState === "idle") {
                resolve();
                return;
            }
            requestAnimationFrame(update);
        };
        requestAnimationFrame(update);
    });
}

async function measureTargetAuthCardGeometry(url) {
    const response = await fetch(url, {
        credentials: "same-origin",
        cache: "no-store"
    });
    if (!response.ok) {
        throw new Error(`Could not load the target authentication page (${response.status}).`);
    }

    const markup = await response.text();
    const targetDocument = new DOMParser().parseFromString(markup, "text/html");
    const targetPage = targetDocument.querySelector(
        ".login-page--unified, .create-account-page--unified"
    );
    const targetCard = targetDocument.querySelector(
        ".login-card--unified, .create-account-card--unified"
    );
    if (!targetPage || !targetCard) {
        throw new Error("The target authentication page is missing its card layout.");
    }

    const measurementPage = targetPage.cloneNode(false);
    const measurementCard = targetCard.cloneNode(true);
    const targetUrl = new URL(url, window.location.href);
    if (targetUrl.searchParams.get("status") === "pending") {
        const statusCard = measurementCard.querySelector("#loginStatusCard");
        const loginFormSection = measurementCard.querySelector("#loginFormSection");
        if (!statusCard || !loginFormSection) {
            throw new Error("The pending approval page is missing its status card.");
        }
        statusCard.className = "login-status-card login-status-card--pending";
        statusCard.hidden = false;
        loginFormSection.hidden = true;
        const accountSelection = measurementCard.querySelector("#accountSelection");
        if (accountSelection) {
            accountSelection.hidden = true;
        }
    }
    Object.assign(measurementPage.style, {
        position: "fixed",
        left: "-10000px",
        top: "0",
        width: "100vw",
        height: "100vh",
        minHeight: "100vh",
        visibility: "hidden",
        pointerEvents: "none"
    });
    measurementPage.appendChild(measurementCard);
    document.body.appendChild(measurementPage);

    try {
        const geometry = getAuthCardGeometry(measurementCard);
        if (!Number.isFinite(geometry.height) || geometry.height <= 0) {
            throw new Error("Could not determine the target authentication card height.");
        }
        return geometry;
    } finally {
        measurementPage.remove();
    }
}

async function animateAuthCardToUrl(targetUrl, card, panel) {
    if (targetUrl.origin !== window.location.origin) {
        throw new Error("Authentication transitions must stay on the same origin.");
    }

    const targetGeometry = await measureTargetAuthCardGeometry(targetUrl.href);
    const currentGeometry = getAuthCardGeometry(card);
    const sameAuthRoute = targetUrl.pathname === window.location.pathname;

    try {
        sessionStorage.setItem(
            authTransitionStateKey,
            `${targetUrl.pathname}${targetUrl.search}`
        );
    } catch (error) {
        console.error("Could not save the authentication transition state:", error);
    }

    const panelAnimations = animateAuthPanelContent(panel, false);
    if (sameAuthRoute) {
        await Promise.all(panelAnimations.map(waitForAuthAnimation));
        return;
    }

    if (targetGeometry.height < currentGeometry.height) {
        pinAuthBrandBadge(card);
    }

    card.style.minHeight = "0";
    card.style.height = `${currentGeometry.height}px`;
    const cardAnimation = card.animate(
        [
            { height: `${currentGeometry.height}px` },
            { height: `${targetGeometry.height}px` }
        ],
        {
            duration: authCardAnimationDuration,
            easing: authAnimationEasing,
            fill: "forwards"
        }
    );
    const brandAnimation = animateAuthBrandDecorations(
        card,
        currentGeometry,
        targetGeometry,
        cardAnimation
    );

    await Promise.all([
        waitForAuthAnimation(cardAnimation),
        ...panelAnimations.map(waitForAuthAnimation),
        brandAnimation
    ]);
}

async function runAuthCardTransition(link, card, panel) {
    const targetUrl = new URL(link.href, window.location.href);
    if (targetUrl.origin !== window.location.origin) {
        window.location.assign(link.href);
        return;
    }

    await animateAuthCardToUrl(targetUrl, card, panel);
    window.location.assign(link.href);
}

async function transitionAuthCardAndReplace(url) {
    const targetUrl = new URL(url, window.location.href);
    const card = document.querySelector(".login-card--unified, .create-account-card--unified");
    const panel = card?.querySelector(".login-form-panel, .create-account-form-panel");
    if (!card || !panel) {
        throw new Error("The authentication card is unavailable for this transition.");
    }

    await animateAuthCardToUrl(targetUrl, card, panel);
    window.location.replace(targetUrl.href);
}

window.transitionToPendingApproval = transitionAuthCardAndReplace;

window.transitionAuthPanelContent = async function (updateContent) {
    const panel = document.querySelector(".login-form-panel");
    if (!panel || typeof updateContent !== "function") {
        throw new Error("The login panel is unavailable for this transition.");
    }

    if (typeof panel.animate !== "function") {
        updateContent();
        return;
    }

    const exitAnimations = animateAuthPanelContent(panel, false);
    await Promise.all(exitAnimations.map(waitForAuthAnimation));
    exitAnimations.forEach(animation => animation.cancel());

    updateContent();

    const entryAnimations = animateAuthPanelContent(panel, true);
    await Promise.all(entryAnimations.map(waitForAuthAnimation));
    entryAnimations.forEach(animation => animation.cancel());
};

const isAuthFormTransitionEntering = document.documentElement.classList.contains(
    "auth-form-transition-enter"
);
if (isAuthFormTransitionEntering) {
    const card = document.querySelector(".login-card--unified, .create-account-card--unified");
    const panel = document.querySelector(".login-form-panel, .create-account-form-panel");
    if (card) {
        card.style.animation = "none";
    }
    const animateEntry = () => {
        requestAnimationFrame(() => {
            if (panel) {
                animateAuthPanelContent(panel, true);
            } else {
                console.error("The authentication form panel is missing during page entry.");
            }
            document.documentElement.classList.remove("auth-form-transition-enter");
        });
    };
    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", animateEntry, { once: true });
    } else {
        animateEntry();
    }
}

document.addEventListener("click", event => {
    if (!(event.target instanceof Element)) return;

    const link = event.target.closest(
        ".login-card .back-login a, .create-account-card .back-login a"
    );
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

    const card = link.closest(".login-card--unified, .create-account-card--unified");
    const panel = card?.querySelector(".login-form-panel, .create-account-form-panel");
    if (
        !card ||
        !panel ||
        typeof card.animate !== "function" ||
        typeof panel.animate !== "function"
    ) {
        return;
    }
    if (link.dataset.transitioning === "true") return;

    event.preventDefault();
    link.dataset.transitioning = "true";
    link.setAttribute("aria-disabled", "true");

    runAuthCardTransition(link, card, panel).catch(error => {
        console.error("Could not animate the authentication page transition:", error);
        window.location.assign(link.href);
    });
});

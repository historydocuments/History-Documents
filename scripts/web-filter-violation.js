const webFilterPageUrl = new URL("../Web Filter Violation.html", import.meta.url);

export function createWebFilterViolationOverlay() {
    const frame = document.createElement("iframe");
    frame.title = "Web Filter Violation";
    frame.setAttribute("aria-label", "Web Filter Violation");
    frame.tabIndex = 0;
    frame.hidden = true;
    frame.style.cssText = "position:fixed;inset:0;z-index:2147483647;width:100vw;height:100vh;border:0;background:#edf1f6";
    document.documentElement.append(frame);

    let enabled = false;
    let dismissed = false;
    let frameRequested = false;
    let frameLoaded = false;
    const dismissalWaiters = new Set();

    function syncVisibility() {
        frame.hidden = !enabled || dismissed;
        if (enabled && !frameRequested) {
            frameRequested = true;
            frame.src = webFilterPageUrl.href;
        }
        if (!frame.hidden && frameLoaded) frame.contentWindow.focus();
    }

    function dismiss() {
        dismissed = true;
        syncVisibility();
        dismissalWaiters.forEach((resolve) => resolve());
        dismissalWaiters.clear();
    }

    function handleDismiss(event) {
        if (event.origin !== window.location.origin ||
            event.source !== frame.contentWindow ||
            !event.data ||
            event.data.type !== "dismiss-web-filter-violation") return;
        dismiss();
    }

    function handleKeydown(event) {
        if (frame.hidden || event.key !== "=" || event.shiftKey || event.ctrlKey ||
            event.altKey || event.metaKey || event.repeat || event.isComposing) return;
        event.preventDefault();
        dismiss();
    }

    frame.addEventListener("load", () => {
        frameLoaded = true;
        frame.contentWindow.addEventListener("keydown", handleKeydown, true);
        syncVisibility();
    });
    window.addEventListener("message", handleDismiss);
    window.addEventListener("keydown", handleKeydown, true);

    return {
        setEnabled(value) {
            const nextEnabled = value === true;
            if (nextEnabled && !enabled) dismissed = false;
            enabled = nextEnabled;
            syncVisibility();
            if (!enabled || dismissed) {
                dismissalWaiters.forEach((resolve) => resolve());
                dismissalWaiters.clear();
            }
        },
        waitUntilDismissed() {
            if (!enabled || dismissed) return Promise.resolve();
            return new Promise((resolve) => dismissalWaiters.add(resolve));
        },
    };
}

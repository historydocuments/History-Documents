export function createWebFilterViolationOverlay() {
    const frame = document.createElement("iframe");
    frame.title = "Web Filter Violation";
    frame.setAttribute("aria-label", "Web Filter Violation");
    frame.tabIndex = 0;
    frame.hidden = true;
    frame.style.cssText = "position:fixed;inset:0;z-index:60000;width:100%;height:100%;border:0;background:#f4f6fb";
    document.body.append(frame);

    let enabled = false;
    let dismissed = false;
    let frameRequested = false;
    let frameLoaded = false;

    function syncVisibility() {
        frame.hidden = !enabled || dismissed;
        if (enabled && !frameRequested) {
            frameRequested = true;
            frame.src = new URL("../Web%20Filter%20Violation.html", import.meta.url).href;
        }
        if (!frame.hidden && frameLoaded) frame.contentWindow.focus();
    }

    function handleDismiss(event) {
        if (event.origin !== window.location.origin ||
            event.source !== frame.contentWindow ||
            !event.data ||
            event.data.type !== "dismiss-web-filter-violation") return;
        dismissed = true;
        syncVisibility();
    }

    function handleKeydown(event) {
        if (frame.hidden || event.key !== "=" || event.shiftKey || event.ctrlKey ||
            event.altKey || event.metaKey || event.repeat || event.isComposing) return;
        event.preventDefault();
        dismissed = true;
        syncVisibility();
    }

    frame.addEventListener("load", () => {
        frameLoaded = true;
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
        },
    };
}

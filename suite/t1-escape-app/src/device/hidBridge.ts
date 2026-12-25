import { resolveAfter } from '@trezor/utils';

/**
 * Port of the bridge Trezor Suite runs for HID devices only. The regular bridge on port 21328
 * cannot open the old Trezor One.
 */
export const HID_BRIDGE_PORT = 21329;

/** Makes Trezor Suite start the HID bridge. It never starts on its own. */
export const HID_BRIDGE_DEEPLINK = 'trezorsuite://hid-bridge';

/**
 * How long Trezor Suite gets to answer once the link was opened. It covers the browser asking
 * whether it may open the application and a cold start of Suite.
 */
const START_TIMEOUT_MS = 30_000;

const RETRY_INTERVAL_MS = 1_000;

/** The browser reads the link as soon as the frame is attached, so the frame can go soon after. */
const FRAME_LIFETIME_MS = 500;

/**
 * Opens the link in a hidden frame, as Suite Web does. In the page itself, a browser that knows
 * no application for the link could replace the page with an error.
 */
export const openHidBridgeDeeplink = () => {
    const frame = document.createElement('iframe');
    frame.src = HID_BRIDGE_DEEPLINK;
    frame.style.display = 'none';
    document.body.appendChild(frame);

    setTimeout(() => frame.remove(), FRAME_LIFETIME_MS);
};

export type InitHidBridgeParams<T> = {
    /** Asks the bridge for its version. */
    init: () => Promise<T>;
    openDeeplink: () => void;
};

/**
 * Connects to the HID bridge. A bridge that runs already is used as it is, so that a repeated
 * attempt does not make the browser ask about opening Trezor Suite again. Otherwise the link is
 * opened once and the bridge is asked until it answers or the time runs out.
 */
export const initHidBridge = async <T extends { success: boolean }>({
    init,
    openDeeplink,
}: InitHidBridgeParams<T>): Promise<T> => {
    let initialized = await init();
    if (initialized.success) return initialized;

    openDeeplink();

    const deadline = Date.now() + START_TIMEOUT_MS;
    while (!initialized.success && Date.now() < deadline) {
        await resolveAfter(RETRY_INTERVAL_MS);
        initialized = await init();
    }

    return initialized;
};

import { isDesktop } from '@trezor/env-utils';
import { useIsPastDeadline } from '@trezor/react-utils';

const DESKTOP_NO_DEVICE_ESHOP_BANNER_DELAY_MS = 60_000;

// People who install the desktop app mostly own a Trezor already, so give them time to connect it.
// Counted from the window start, so a remounted banner does not restart the delay.
export const useIsNoDeviceEshopBannerDelayOver = () => {
    const deadline = isDesktop()
        ? performance.timeOrigin + DESKTOP_NO_DEVICE_ESHOP_BANNER_DELAY_MS
        : undefined;
    const isPastDeadline = useIsPastDeadline(deadline, { pastDeadlineLeadMs: 0 });

    return deadline === undefined || isPastDeadline;
};

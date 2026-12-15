import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type ReadDevicePresenceSignals } from '@suite-common/geolocation';
import { buildDesktopDeviceSignals, getIntlTimeZone } from '@suite-common/regions';
import { isLinux } from '@trezor/env-utils';
import { scheduleAction } from '@trezor/utils';

const SYSTEM_LOCALE_TIMEOUT_MS = 2_000;

const LINUX_DEFAULT_REGION = 'US';

export type DesktopReadDevicePresenceSignalsDeps = DesktopApiDep<'getSystemLocale'>;

export const createDesktopReadDevicePresenceSignals =
    (deps: DesktopReadDevicePresenceSignalsDeps): ReadDevicePresenceSignals =>
    async previous => {
        const timeZone = getIntlTimeZone();
        const locale = await scheduleAction(() => deps.desktopApi.getSystemLocale(), {
            timeout: SYSTEM_LOCALE_TIMEOUT_MS,
        }).catch(() => undefined);

        if (!locale) {
            return {
                timeZone,
                primaryRegion: previous?.primaryRegion ?? null,
                secondaryRegions: previous?.secondaryRegions ?? [],
            };
        }

        return buildDesktopDeviceSignals({
            timeZone,
            locale,
            defaultRegion: isLinux() ? LINUX_DEFAULT_REGION : null,
        });
    };

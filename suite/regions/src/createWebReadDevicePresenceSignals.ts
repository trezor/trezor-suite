import { type ReadDevicePresenceSignals } from '@suite-common/geolocation';
import { buildWebDeviceSignals, getIntlTimeZone } from '@suite-common/regions';
import { getPlatformLanguages } from '@trezor/env-utils';

export const createWebReadDevicePresenceSignals = (): ReadDevicePresenceSignals => () =>
    Promise.resolve(
        buildWebDeviceSignals({ timeZone: getIntlTimeZone(), languages: getPlatformLanguages() }),
    );

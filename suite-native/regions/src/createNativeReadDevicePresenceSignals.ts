import { getCalendars, getLocales } from 'expo-localization';

import { type ReadDevicePresenceSignals } from '@suite-common/geolocation';
import { buildNativeDeviceSignals, getIntlTimeZone } from '@suite-common/regions';

export const createNativeReadDevicePresenceSignals = (): ReadDevicePresenceSignals => () =>
    Promise.resolve(
        buildNativeDeviceSignals({
            timeZone: getCalendars()[0]?.timeZone ?? getIntlTimeZone(),
            locales: getLocales(),
        }),
    );

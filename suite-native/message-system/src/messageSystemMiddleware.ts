import { selectIsPortfolioTrackerDevice, selectSelectedDevice } from '@suite-common/device';
import { type GeolocationRootState, selectCountryCode } from '@suite-common/geolocation';
import { createMessageSystemMiddleware } from '@suite-common/message-system';
import {
    type DiscoveryRootState,
    selectDeviceEnabledDiscoveryNetworkSymbols,
} from '@suite-native/discovery';

export const messageSystemMiddleware = createMessageSystemMiddleware({
    selectOptions: (state: DiscoveryRootState & GeolocationRootState) => ({
        device: selectIsPortfolioTrackerDevice(state) ? undefined : selectSelectedDevice(state),
        settings: {
            tor: false,
            enabledNetworks: selectDeviceEnabledDiscoveryNetworkSymbols(state),
        },
        countryCode: selectCountryCode(state),
    }),
});

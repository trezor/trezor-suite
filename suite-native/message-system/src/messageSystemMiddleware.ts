import { isAnyOf } from '@reduxjs/toolkit';

import {
    deviceActions,
    selectIsPortfolioTrackerDevice,
    selectSelectedDevice,
} from '@suite-common/device';
import {
    type GeolocationRootState,
    geolocationActions,
    selectCountryCode,
} from '@suite-common/geolocation';
import { createMessageSystemMiddleware } from '@suite-common/message-system';
import { changeNetworks } from '@suite-common/wallet-core';
import {
    type DiscoveryRootState,
    selectDeviceEnabledDiscoveryNetworkSymbols,
} from '@suite-native/discovery';

export const messageSystemMiddleware = createMessageSystemMiddleware({
    affectsContext: isAnyOf(
        deviceActions.selectDevice,
        deviceActions.connectDevice,
        changeNetworks,
        geolocationActions.setCountryCode,
    ),
    selectOptions: (state: DiscoveryRootState & GeolocationRootState) => ({
        device: selectIsPortfolioTrackerDevice(state) ? undefined : selectSelectedDevice(state),
        settings: {
            tor: false,
            enabledNetworks: selectDeviceEnabledDiscoveryNetworkSymbols(state),
        },
        countryCode: selectCountryCode(state),
    }),
});

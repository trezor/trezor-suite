import {
    Feature,
    initMessageSystemThunk,
    messageSystemInitialState,
} from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';

import { messageSystemMiddleware } from './messageSystemMiddleware';

jest.mock('@suite-native/discovery', () => ({
    selectDeviceEnabledDiscoveryNetworkSymbols: () => [],
}));

describe('messageSystemMiddleware', () => {
    it('sends context instead of evaluating an unsigned cache on init', () => {
        const { config } = mockMessageSystemStateWithFeatureFlags({
            [Feature.trading.restrictions.residenceWhitelistRequired]: true,
        });
        const dispatch = jest.fn();
        const getState = jest.fn().mockReturnValue({
            messageSystem: { ...messageSystemInitialState, config },
            device: { selectedDevice: undefined },
            geolocation: { countryCode: null },
            analytics: {},
        });

        messageSystemMiddleware({ dispatch, getState })(jest.fn())(
            initMessageSystemThunk.pending('requestId'),
        );

        const context = jest.fn();
        dispatch.mock.calls[0]![0](dispatch, getState, {
            services: { messageSystemConfig: { context } },
        });
        expect(context).toHaveBeenCalledWith(
            expect.objectContaining({
                device: undefined,
                settings: { tor: false, enabledNetworks: [] },
            }),
        );
    });
});

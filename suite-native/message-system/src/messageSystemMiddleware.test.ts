import {
    Feature,
    type InitMessageSystemThunkDeps,
    type MessageSystemRootState,
    createLocalMessageSystemService,
    initMessageSystemThunk,
    messageSystemActions,
    messageSystemInitialState,
} from '@suite-common/message-system';
import { mockMessageSystemStateWithFeatureFlags } from '@suite-common/message-system/mocks';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { messageSystemMiddleware } from './messageSystemMiddleware';

jest.mock('@suite-native/discovery', () => ({
    selectDeviceEnabledDiscoveryNetworkSymbols: () => [],
}));

describe('messageSystemMiddleware', () => {
    it('should compute valid messages from the persisted config on message system init', async () => {
        const { config } = mockMessageSystemStateWithFeatureFlags({
            [Feature.trading.restrictions.residenceWhitelistRequired]: true,
        });
        const action = config?.actions[0];
        if (!action) throw Error('Missing test message');
        action.conditions = [{ devices: [] }];

        const getState = () => ({
            messageSystem: { ...messageSystemInitialState, config, timestamp: Date.now() },
            device: { selectedDevice: undefined },
            geolocation: { countryCode: null },
        });
        const messageSystemService = createLocalMessageSystemService({ isMobile: true });
        const extra: InitMessageSystemThunkDeps = { services: { messageSystemService } };
        const { dispatch, actions } = createMockDispatch<
            MessageSystemRootState,
            InitMessageSystemThunkDeps
        >({ getState, extra });

        messageSystemMiddleware({ dispatch, getState })(jest.fn())(
            initMessageSystemThunk.pending('requestId'),
        );
        await dispatch(initMessageSystemThunk());
        messageSystemService.reset();

        expect(actions).toContainEqual(
            messageSystemActions.updateValidMessages(
                expect.objectContaining({
                    feature: [action.message.id],
                }),
            ),
        );
    });
});

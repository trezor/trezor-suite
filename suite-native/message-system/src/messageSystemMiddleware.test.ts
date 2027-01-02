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

let mockNetworks: string[] = [];

jest.mock('@suite-native/discovery', () => ({
    selectDeviceEnabledDiscoveryNetworkSymbols: () => mockNetworks,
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

it('updates network and device facts once per effective change', () => {
    const messageSystemService = createLocalMessageSystemService({ isMobile: true });
    const context = jest.spyOn(messageSystemService, 'setContext');
    let selectedDevice: object | undefined;
    const getState = () => ({
        messageSystem: messageSystemInitialState,
        device: { selectedDevice },
        geolocation: { countryCode: null },
    });
    const extra: InitMessageSystemThunkDeps = { services: { messageSystemService } };
    const { dispatch } = createMockDispatch<MessageSystemRootState, InitMessageSystemThunkDeps>({
        getState,
        extra,
    });
    const run = messageSystemMiddleware({ dispatch, getState })(jest.fn());
    run(initMessageSystemThunk.pending('requestId'));
    mockNetworks = ['test'];
    run({ type: 'toggleTestnets' });
    expect(context).toHaveBeenLastCalledWith(
        expect.objectContaining({ settings: { tor: false, enabledNetworks: ['test'] } }),
    );
    selectedDevice = {};
    run({ type: 'updateSelectedDevice' });
    selectedDevice = { label: 'test' };
    run({ type: 'updateSelectedDevice' });
    expect(context).toHaveBeenCalledTimes(3);
});

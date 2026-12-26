import { combineReducers, createReducer } from '@reduxjs/toolkit';

import { type SelectedAccountState, selectedAccountReducer } from '@suite/account';
import { type RouterState, routerReducer } from '@suite/router';
import { type DeviceReducerState } from '@suite-common/device';
import { type MessageSystemState, prepareMessageSystemReducer } from '@suite-common/message-system';
import { type NetworksState } from '@suite-common/networks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot, initPreloadedState, testMocks } from '@suite-common/test-utils';
import { type AccountsState, prepareAccountsReducer } from '@suite-common/wallet-core';
import { mockSetAccountAddMetadata } from '@suite-common/wallet-core/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import * as fixtures from './__fixtures__/coinjoinAccountActions';
import * as coinjoinAccountActions from './coinjoinAccountActions';
import * as coinjoinClientActions from './coinjoinClientActions';
import { coinjoinReducer } from './coinjoinReducer';
import { CoinjoinService } from './coinjoinService';
import { type CoinjoinState } from './coinjoinTypes';

jest.mock('./coinjoinService', () => {
    const mock = jest.requireActual('./__fixtures__/mockCoinjoinService');

    return mock.mockCoinjoinService();
});

const DEVICE = mockSuiteDevice({
    state: { staticSessionId: '1stTestnetAddress@device_id:0' },
    connected: true,
});

const networks = mockNetworksState([
    asNetworkSymbol('btc'),
    asNetworkSymbol('test'),
    asNetworkSymbol('regtest'),
]);

const rootReducer = combineReducers({
    networks: () => networks,
    messageSystem: prepareMessageSystemReducer({
        actionTypes: { storageLoad: mockActionType('storageLoad') },
    }),
    device: createReducer(
        { devices: [DEVICE], selectedDevice: DEVICE, buttonRequestsByPath: {}, lockCount: 0 },
        () => ({}),
    ),
    modal: () => ({}),
    router: routerReducer,
    wallet: combineReducers({
        coinjoin: coinjoinReducer,
        accounts: prepareAccountsReducer({
            actionTypes: { storageLoad: mockActionType('storageLoad') },
            actions: { setAccountAddMetadata: mockSetAccountAddMetadata() },
            reducers: { storageLoadAccounts: mockReducer() },
        }),
        selectedAccount: selectedAccountReducer,
        blockchain: () => ({ btc: { blockHeight: 150 } }),
        transactions: () => ({ transactions: {} }),
    }),
});

// These fixtures dispatch several account thunks and assert changes across their shared reducers.
type State = {
    networks: NetworksState;
    messageSystem: MessageSystemState;
    device: {
        devices: TrezorDevice[];
        selectedDevice: TrezorDevice;
        buttonRequestsByPath: DeviceReducerState['buttonRequestsByPath'];
        lockCount: number;
    };
    modal: Record<never, never>;
    router: RouterState;
    wallet: {
        coinjoin: CoinjoinState;
        accounts: AccountsState;
        selectedAccount: SelectedAccountState;
        blockchain: { btc: { blockHeight: number } };
        transactions: { transactions: Record<never, never> };
    };
};
type Wallet = Partial<State['wallet']> &
    Partial<Pick<State['device'], 'devices' | 'selectedDevice'>>;

const initStore = ({ accounts, coinjoin, devices, selectedDevice = DEVICE }: Wallet = {}) =>
    createTestCompositionRoot<void, State>({
        reducer: rootReducer,
        preloadedState: initPreloadedState({
            rootReducer,
            partialState: {
                ...(devices !== undefined ? { device: { devices, selectedDevice } } : {}),
                wallet: { accounts, coinjoin },
            },
        }),
    }).services.store;

describe('coinjoinAccountActions', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        CoinjoinService.getInstances().forEach(({ client }) => {
            CoinjoinService.removeInstance(asNetworkSymbol(client.settings.network));
        });
    });

    fixtures.createCoinjoinAccount.forEach(f => {
        it(`createCoinjoinAccount: ${f.description}`, async () => {
            const store = initStore();
            testMocks.setTrezorConnectFixtures(f.connect);
            jest.spyOn(console, 'log').mockImplementation(() => {});

            await store.dispatch(
                coinjoinAccountActions.createCoinjoinAccountThunk(
                    f.params.network as any,
                    f.params.account as any,
                ),
            ); // params are incomplete

            const actions = store.getActions();
            expect(actions.map(a => a.type)).toEqual(f.result.actions);
        });
    });

    fixtures.startCoinjoinSession.forEach(f => {
        it(`startCoinjoinSession: ${f.description}`, async () => {
            const store = initStore(f.state as Wallet);
            testMocks.setTrezorConnectFixtures(f.connect);
            // @ts-expect-error params are incomplete
            await store.dispatch(coinjoinAccountActions.startCoinjoinSessionThunk(f.params, {}));

            const actions = store.getActions();
            expect(actions.map(a => a.type)).toEqual(f.result.actions);
        });
    });

    fixtures.stopCoinjoinSession.forEach(f => {
        it(`stopCoinjoinSession: ${f.description}`, async () => {
            const store = initStore(f.state as Wallet);

            if (f.client) {
                await CoinjoinService.createInstance({ symbol: f.client as any });
            }

            await store.dispatch(coinjoinClientActions.stopCoinjoinSessionThunk(f.param));

            const actions = store.getActions();
            expect(actions.map(a => a.type)).toEqual(f.result.actions);
        });
    });

    fixtures.restoreCoinjoinAccounts.forEach(f => {
        it(`restoreCoinjoinAccounts: ${f.description}`, async () => {
            const store = initStore(f.state as Wallet);

            await store.dispatch(coinjoinAccountActions.restoreCoinjoinAccountsThunk());

            const actions = store.getActions();
            expect(actions.map(a => a.type)).toEqual(f.result.actions);
        });
    });

    fixtures.restoreCoinjoinSession.forEach(f => {
        it(`restoreCoinjoinSession: ${f.description}`, async () => {
            const store = initStore(f.state as Wallet);

            if (f.client) {
                await CoinjoinService.createInstance({ symbol: f.client as any });
            }

            await store.dispatch(coinjoinAccountActions.restoreCoinjoinSessionThunk(f.param));

            const actions = store.getActions();

            expect(actions.map(a => a.type)).toEqual(f.result.actions);
        });
    });

    it('restoreCoinjoinSession: authorizes on the device of the account, not on the selected one', async () => {
        const f = fixtures.coordinatorFeeRateInFirmwareUnits;
        const { authorizeCoinjoin } = testMocks.getTrezorConnectMock();
        const selectedDevice = mockSuiteDevice({
            id: 'other-device-id',
            path: '2',
            state: { staticSessionId: '1stTestnetAddress@other_device_id:0' },
            connected: true,
        });
        const store = initStore({
            ...(f.restoreState as Wallet),
            devices: [selectedDevice, DEVICE],
            selectedDevice,
        });
        testMocks.setTrezorConnectFixtures(f.connect);
        await CoinjoinService.createInstance({ symbol: asNetworkSymbol('btc') });

        await store.dispatch(coinjoinAccountActions.restoreCoinjoinSessionThunk(f.accountKey));

        expect(authorizeCoinjoin).toHaveBeenCalledTimes(1);
        expect(authorizeCoinjoin).toHaveBeenCalledWith(expect.objectContaining({ device: DEVICE }));
    });

    describe('authorizes the coordinator fee rate in whole firmware units', () => {
        const f = fixtures.coordinatorFeeRateInFirmwareUnits;
        const { authorizeCoinjoin } = testMocks.getTrezorConnectMock();

        it('startCoinjoinSession', async () => {
            const store = initStore(f.startState as Wallet);
            testMocks.setTrezorConnectFixtures(f.connect);
            await store.dispatch(
                // @ts-expect-error params are incomplete
                coinjoinAccountActions.startCoinjoinSessionThunk(f.account, f.sessionParams),
            );

            expect(authorizeCoinjoin).toHaveBeenCalledWith(
                expect.objectContaining({ maxCoordinatorFeeRate: f.authorizedFeeRate }),
            );
        });

        it('restoreCoinjoinSession', async () => {
            const store = initStore(f.restoreState as Wallet);
            testMocks.setTrezorConnectFixtures(f.connect);
            await CoinjoinService.createInstance({ symbol: asNetworkSymbol('btc') });

            await store.dispatch(coinjoinAccountActions.restoreCoinjoinSessionThunk(f.accountKey));

            expect(authorizeCoinjoin).toHaveBeenCalledWith(
                expect.objectContaining({ maxCoordinatorFeeRate: f.authorizedFeeRate }),
            );
        });
    });
});

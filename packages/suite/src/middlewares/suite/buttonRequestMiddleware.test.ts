import { type Dispatch, type UnknownAction } from '@reduxjs/toolkit';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { type Route, getRoute } from '@suite/router';
import {
    type ConnectInitThunkDeps,
    type ConnectInitThunkState,
    connectInitThunk,
} from '@suite-common/connect-init';
import {
    mockConnectInitDeviceEventHooks,
    mockConnectInitSettings,
    mockConnectInitUIEventHooks,
    mockCreateTransports,
    mockGetDebugSettings,
    mockGetThpSettings,
} from '@suite-common/connect-init/mocks';
import { deviceActions, deviceInitialState } from '@suite-common/device';
import {
    mockStakingSession,
    mockStakingSigningStep,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import { firmwareInitialState } from '@suite-common/firmware';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockSuiteSync } from '@suite-common/suite-sync/mocks';
import {
    mockGetAllowPrerelease,
    mockGetBinFilesBaseUrl,
    mockSuiteDevice,
} from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot, testMocks } from '@suite-common/test-utils';
import {
    defaultTrezorUIEventHandlerThunk,
    initialWalletSettingsState,
    observeSelectedDeviceThunk,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    DEVICE,
    DEVICE_EVENT,
    UI_EVENT,
    UI_EVENTS,
    UI_REQUEST,
    UI_REQUESTS,
} from '@trezor/connect';
import { asGetter } from '@trezor/dependency-injection';
import { noopCreateLogger } from '@trezor/logger';
import { asNetworkSymbol } from '@trezor/network-module-types';

import * as deviceSettingsActions from '#src/actions/settings/deviceSettingsActions';
import buttonRequestMiddleware from '#src/middlewares/suite/buttonRequestMiddleware';
import { prepareSuiteMiddleware } from '#src/middlewares/suite/suiteMiddleware';

import { type MockSuiteState, mockInitialAppState } from '../../../mocks/mockInitialAppState';

const device = mockSuiteDevice();

const getInitialState = (): ConnectInitThunkState => ({
    device: { ...deviceInitialState, devices: [device], selectedDevice: device },
    firmware: firmwareInitialState,
    messageSystem: messageSystemInitialState,
    wallet: { settings: initialWalletSettingsState },
});

const createTestRoot = () =>
    createTestCompositionRoot<ConnectInitThunkDeps, ConnectInitThunkState>({
        services: () => ({
            analytics: mockDesktopAnalytics(),
            getTradedAccountKeys: asGetter(() => []),
            connectInitDeviceEventHooks: mockConnectInitDeviceEventHooks(),
            connectInitSettings: mockConnectInitSettings(),
            connectInitUIEventHooks: mockConnectInitUIEventHooks(),
            createLogger: noopCreateLogger,
            createTransports: mockCreateTransports(),
            getAllowPrerelease: mockGetAllowPrerelease(),
            getBinFilesBaseUrl: mockGetBinFilesBaseUrl(),
            getDebugSettings: mockGetDebugSettings(),
            getThpSettings: mockGetThpSettings(),
        }),
        middleware: [
            prepareSuiteMiddleware(() => ({ services: { suiteSync: mockSuiteSync() } })),
            buttonRequestMiddleware,
        ],
        preloadedState: getInitialState(),
    });

describe('buttonRequest middleware', () => {
    it('see what happens on pin change call', async () => {
        const { services } = createTestRoot();
        await services.store.dispatch(connectInitThunk());
        const call = services.store.dispatch(
            deviceSettingsActions.changePinThunk({ remove: false }),
        );
        const { emitTestEvent } = testMocks.getTrezorConnectMock();
        // fake the events of the call, just like when user is changing PIN
        emitTestEvent(DEVICE_EVENT, { type: DEVICE.CALL_START, payload: device });
        emitTestEvent(UI_EVENT, {
            type: UI_EVENTS.BUTTON_REQUEST,
            payload: { code: 'ButtonRequest_ProtectCall', device },
        });
        emitTestEvent(UI_REQUEST, {
            type: UI_REQUESTS.REQUEST_PIN,
            payload: { type: 'PinMatrixRequestType_NewFirst', device },
        });
        emitTestEvent(DEVICE_EVENT, { type: DEVICE.CALL_END, payload: device });

        await call;

        // Not interested in noisy lifecycle actions from reduxJS toolkit
        const unrelatedActionTypes = [
            observeSelectedDeviceThunk.pending.type,
            observeSelectedDeviceThunk.fulfilled.type,
        ];
        const actions = services.store
            .getActions()
            .filter(action => !unrelatedActionTypes.includes(action.type));

        // not interested in the last action (its from changePinThunk mock);
        actions.pop();

        expect(actions).toMatchObject([
            { type: connectInitThunk.pending.type, payload: undefined },
            { type: connectInitThunk.fulfilled.type, payload: undefined },
            { type: DEVICE.CALL_START, payload: device },
            { type: defaultTrezorUIEventHandlerThunk.pending.type },
            { type: UI_EVENTS.BUTTON_REQUEST, payload: { code: 'ButtonRequest_ProtectCall' } },
            {
                type: deviceActions.addButtonRequest.type,
                payload: {
                    buttonRequest: { code: 'ButtonRequest_ProtectCall' },
                    path: device.path,
                },
            },
            { type: defaultTrezorUIEventHandlerThunk.pending.type },
            {
                type: UI_REQUESTS.REQUEST_PIN,
                payload: { type: 'PinMatrixRequestType_NewFirst', device },
            },
            {
                type: deviceActions.addButtonRequest.type,
                payload: {
                    buttonRequest: { code: 'PinMatrixRequestType_NewFirst' },
                    path: device.path,
                },
            },
            { type: DEVICE.CALL_END, payload: device },
        ]);
    });
});

describe('buttonRequest middleware: staking transactions signed from the Earn pages', () => {
    const cardanoAccount = mockWalletAccount({ symbol: asNetworkSymbol('ada') });

    // Cardano announces its transaction review with ButtonRequest_Other.
    const buttonRequestOther: UnknownAction = {
        type: UI_EVENTS.BUTTON_REQUEST,
        payload: { code: 'ButtonRequest_Other', device },
    };

    // A wallet page's account on a network that signs without a transaction review here.
    const bitcoinAccount = mockWalletAccount({ symbol: asNetworkSymbol('btc') });

    type CreateStateParams = {
        routeName: Route['name'];
        // The stake flow names its account only while a transaction is in review.
        stakeAccountKey?: AccountKey;
        /** The account of a staking step the engine has under review. */
        stakingReviewAccountKey?: AccountKey;
        /** The account a wallet page selected, which may be left over on another page. */
        selectedAccount?: typeof bitcoinAccount;
    };

    // The Earn pages select no account, so the state has none unless a test leaves one over.
    const createState = ({
        routeName,
        stakeAccountKey,
        stakingReviewAccountKey,
        selectedAccount,
    }: CreateStateParams): MockSuiteState => ({
        ...mockInitialAppState,
        earn: {
            staking: mockStakingState({
                sessions:
                    stakingReviewAccountKey === undefined
                        ? []
                        : [
                              mockStakingSession({
                                  accountKey: stakingReviewAccountKey,
                                  steps: [mockStakingSigningStep()],
                              }),
                          ],
            }),
        },
        router: {
            ...mockInitialAppState.router,
            app: getRoute(routeName)?.app,
            route: getRoute(routeName),
        } as MockSuiteState['router'],
        wallet: {
            ...mockInitialAppState.wallet,
            accounts: [cardanoAccount, bitcoinAccount],
            stake: { ...mockInitialAppState.wallet.stake, accountKey: stakeAccountKey },
            selectedAccount: {
                ...mockInitialAppState.wallet.selectedAccount,
                account: selectedAccount,
            } as MockSuiteState['wallet']['selectedAccount'],
        },
    });

    const handle = (state: MockSuiteState) => {
        const dispatch = jest.fn();
        // What the middleware lets through to the next one unchanged.
        const passedOn: UnknownAction[] = [];
        const next: Dispatch<UnknownAction> = action => {
            passedOn.push(action);

            return action;
        };

        buttonRequestMiddleware({ dispatch, getState: () => state })(next)(buttonRequestOther);

        return { dispatch, passedOn };
    };

    it.each(['earn-staking-position', 'suite-earn'] as const)(
        'opens the transaction review on %s for the account the stake flow signs for',
        routeName => {
            const { dispatch, passedOn } = handle(
                createState({ routeName, stakeAccountKey: cardanoAccount.key }),
            );

            expect(dispatch).toHaveBeenCalledWith({
                type: UI_EVENTS.BUTTON_REQUEST,
                payload: { code: 'ButtonRequest_SignTx', device },
            });
            expect(passedOn).toEqual([]);
        },
    );

    it.each(['earn-staking-position', 'suite-earn'] as const)(
        'opens the transaction review on %s for the account of the staking step under review',
        routeName => {
            const { dispatch, passedOn } = handle(
                createState({ routeName, stakingReviewAccountKey: cardanoAccount.key }),
            );

            expect(dispatch).toHaveBeenCalledWith({
                type: UI_EVENTS.BUTTON_REQUEST,
                payload: { code: 'ButtonRequest_SignTx', device },
            });
            expect(passedOn).toEqual([]);
        },
    );

    it('reads the account a wallet page selected over a staking step under review', () => {
        const { dispatch, passedOn } = handle(
            createState({
                routeName: 'wallet-send',
                stakingReviewAccountKey: cardanoAccount.key,
                selectedAccount: bitcoinAccount,
            }),
        );

        expect(dispatch).not.toHaveBeenCalled();
        expect(passedOn).toEqual([buttonRequestOther]);
    });

    it('ignores an account a wallet page left selected, as after the device switcher', () => {
        const { dispatch } = handle(
            createState({
                routeName: 'earn-staking-position',
                stakeAccountKey: cardanoAccount.key,
                selectedAccount: bitcoinAccount,
            }),
        );

        expect(dispatch).toHaveBeenCalledWith({
            type: UI_EVENTS.BUTTON_REQUEST,
            payload: { code: 'ButtonRequest_SignTx', device },
        });
    });

    it('reads the account a wallet page selected over a stake account a timeout left behind', () => {
        const { dispatch, passedOn } = handle(
            createState({
                routeName: 'wallet-send',
                stakeAccountKey: cardanoAccount.key,
                selectedAccount: bitcoinAccount,
            }),
        );

        expect(dispatch).not.toHaveBeenCalled();
        expect(passedOn).toEqual([buttonRequestOther]);
    });

    it('leaves the request alone on an Earn page while no stake transaction is in review', () => {
        const { dispatch, passedOn } = handle(createState({ routeName: 'earn-staking-position' }));

        expect(dispatch).not.toHaveBeenCalled();
        expect(passedOn).toEqual([buttonRequestOther]);
    });

    it('leaves the request alone on a route that signs no transaction', () => {
        const { dispatch, passedOn } = handle(
            createState({ routeName: 'earn-positions', stakeAccountKey: cardanoAccount.key }),
        );

        expect(dispatch).not.toHaveBeenCalled();
        expect(passedOn).toEqual([buttonRequestOther]);
    });
});

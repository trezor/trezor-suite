import { type UnknownAction, combineReducers } from '@reduxjs/toolkit';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { deviceInitialState } from '@suite-common/device';
import {
    type BroadcastStakingStepThunkDeps,
    type BroadcastStakingStepThunkState,
    type SignStakingStepThunkState,
    type StakingMiddlewareDeps,
    type StakingSessionKey,
    broadcastStakingStepThunk,
    composeStakingStepThunk,
    createStakingCompositionRoot,
    planStakingOperationThunk,
    prepareStakingMiddleware,
    selectStakingSession,
    signStakingStepThunk,
    stakingReducer,
} from '@suite-common/earn-staking';
import {
    MOCK_STAKING_DEVICE_CALL_ID,
    mockStakingDeviceAccess,
    mockStakingQueryClient,
} from '@suite-common/earn-staking/mocks';
import { toCardanoDrepOptions } from '@suite-common/earn-staking-common';
import {
    mockStakingErrorReporter,
    mockStakingProductInfo,
} from '@suite-common/earn-staking-common/mocks';
// eslint-disable-next-line @typescript-eslint/no-restricted-imports -- this oracle runs the real products beside the real engine, which only the app package may import together
import {
    type StakingProductsBlockchainMethod,
    type StakingProductsCompositionRootDeps,
    type StakingProductsConnectMethod,
    createStakingProductsCompositionRoot,
    everstakeProvider,
    stakingProviders,
} from '@suite-common/earn-staking-products';
import { geolocationReducer } from '@suite-common/geolocation';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    blockchainInitialState,
    fetchAndUpdateAccountThunk,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsActions,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type { FeesState, WalletSettings } from '@suite-common/wallet-types';
import {
    MOCK_CARDANO_STAKING_GOLDEN_BACKEND,
    MOCK_CARDANO_STAKING_GOLDEN_BLOCK_HEIGHT,
    MOCK_CARDANO_STAKING_GOLDEN_DEVICE,
    MOCK_CARDANO_STAKING_GOLDEN_FEE_INFO,
    MOCK_CARDANO_STAKING_GOLDEN_POOLS,
    MOCK_CARDANO_STAKING_GOLDEN_PROTOCOL_PARAMETERS,
    MOCK_CARDANO_STAKING_GOLDEN_RESPONSES,
    MOCK_CARDANO_STAKING_GOLDEN_SETTINGS,
    createCardanoStakingGoldenRecorder,
    mockCardanoStakingGoldenAccount,
    mockCardanoStakingGoldenPayloads,
    mockGetTradedAccountKeys,
} from '@suite-common/wallet-types/mocks';
import type { GetTrezorBlockchain } from '@trezor/blockchain-core';
import type { GetTrezorConnect } from '@trezor/connect';
import { mock } from '@trezor/dependency-injection';
import { CARDANO_ALWAYS_ABSTAIN_DREP_ID } from '@trezor/network-cardano-suite-common';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { ok } from '@trezor/type-utils';

// Legacy passed neither a call id nor the chunkify setting; both are checked apart.
const withoutEngineParams = (params: unknown) => {
    if (typeof params !== 'object' || params === null) return params;

    const { callId: _callId, chunkify: _chunkify, ...rest } = params as Record<string, unknown>;

    return rest;
};

// The write side of the Cardano delegation products driven by the real engine on the desktop
// root: the plan, compose, sign and broadcast thunks on the golden first stake, with the device
// and the backend scripted as the recordings were. The step is reviewed on the device alone, so
// the broadcast follows the signing with no review in between. The account refresh after the
// broadcast is kept out, as the engine suite keeps it out.
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
}));

type State = BroadcastStakingStepThunkState & SignStakingStepThunkState;
type Extra = BroadcastStakingStepThunkDeps & StakingMiddlewareDeps;
type StakingBlockchain = ReturnType<GetTrezorBlockchain<StakingProductsBlockchainMethod>>;
type StakingConnect = ReturnType<GetTrezorConnect<StakingProductsConnectMethod>>;

// A method no Cardano operation reaches; typed as returning never, so it fits any signature.
const notExpected = (method: string) => (): never => {
    throw new Error(`Method ${method} was not expected to be called`);
};

const adaSymbol = asNetworkSymbol('ada');
const account = mockCardanoStakingGoldenAccount('stake');
const selectedDevice = mockSuiteDevice({
    ...MOCK_CARDANO_STAKING_GOLDEN_DEVICE,
    connected: true,
    available: true,
});

const feesState: FeesState = {
    [adaSymbol]: { status: 'loaded', data: MOCK_CARDANO_STAKING_GOLDEN_FEE_INFO },
};

const transactionsReducer = (
    state: State['wallet']['transactions'] = transactionsInitialState,
    action: UnknownAction,
): State['wallet']['transactions'] =>
    transactionsActions.addTransaction.match(action)
        ? {
              ...state,
              transactions: {
                  ...state.transactions,
                  [action.payload.account.key]: action.payload.transactions,
              },
          }
        : state;

const createStore = () => {
    const recorder = createCardanoStakingGoldenRecorder();
    const blockchain = {
        getInfo: mock<StakingBlockchain['getInfo']>(() =>
            Promise.resolve(
                ok({
                    url: MOCK_CARDANO_STAKING_GOLDEN_BACKEND.url,
                    name: 'Cardano',
                    shortcut: 'ada',
                    testnet: false,
                    version: '1',
                    decimals: 6,
                    blockHeight: MOCK_CARDANO_STAKING_GOLDEN_BACKEND.blockHeight,
                    blockHash: 'hash',
                    network: 'mainnet',
                    cardanoProtocolParameters: MOCK_CARDANO_STAKING_GOLDEN_PROTOCOL_PARAMETERS,
                }),
            ),
        ),
        estimateFee: notExpected('estimateFee'),
        getAccountInfo: notExpected('getAccountInfo'),
        pushTransaction: mock<StakingBlockchain['pushTransaction']>(
            recorder.record(
                'pushTransaction',
                ok({ txid: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.txid }),
            ),
        ),
    };
    // The Connect sign is overloaded, which the typed mock helper cannot represent.
    const cardanoSignTransaction = jest.fn();
    cardanoSignTransaction.mockImplementation(
        recorder.record(
            'cardanoSignTransaction',
            ok({
                hash: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans.stake.unsignedTx.hash,
                witnesses: [],
                serializedTx: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.signedTransactions.stake,
            }),
        ),
    );
    const connect: StakingConnect = {
        cardanoComposeTransaction: mock<StakingConnect['cardanoComposeTransaction']>(
            recorder.record(
                'cardanoComposeTransaction',
                ok([MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans.stake]),
            ),
        ),
        cardanoSignTransaction,
        ethereumSignTransaction: notExpected('ethereumSignTransaction'),
        solanaSignTransaction: notExpected('solanaSignTransaction'),
        tronComposeTransaction: notExpected('tronComposeTransaction'),
        tronSignTransaction: notExpected('tronSignTransaction'),
    };
    const productsDeps: StakingProductsCompositionRootDeps = {
        queryClient: mockStakingQueryClient(),
        getTrezorConnect: (): StakingConnect => connect,
        getTrezorBlockchain: (): StakingBlockchain => blockchain,
        getBlockchainUrl: notExpected('getBlockchainUrl'),
        platform: 'desktop',
        errorReporter: mockStakingErrorReporter(),
    };
    const adapters = createStakingProductsCompositionRoot(productsDeps);

    const productId = adapters.find(
        ({ descriptor }) =>
            descriptor.networkSymbol === (adaSymbol as NetworkSymbol) &&
            descriptor.providerId === 'everstake',
    )?.descriptor.id;

    if (productId === undefined) throw new Error('No Cardano Everstake product is registered.');

    // The pools as the last refresh cached them, which the plan picks the delegation from.
    const queryClient = mockStakingQueryClient({
        productInfo: {
            [productId]: mockStakingProductInfo({
                targets: MOCK_CARDANO_STAKING_GOLDEN_POOLS.map(({ id, name, apy, saturation }) => ({
                    address: id,
                    providerId: everstakeProvider.id,
                    name,
                    rate: apy,
                    saturation,
                })),
            }),
        },
    });

    let getExtra: () => Extra = () => {
        throw new Error('Services are not composed yet');
    };
    const { services } = createTestCompositionRoot<Extra, State>({
        services: store => {
            const composed: Extra['services'] = {
                queryClient,
                staking: createStakingCompositionRoot({
                    platform: 'desktop',
                    adapters,
                    providers: stakingProviders,
                    deviceAccess: mockStakingDeviceAccess(),
                    dispatch: store.dispatch,
                }),
                analytics: mockDesktopAnalytics(),
                getTradedAccountKeys: mockGetTradedAccountKeys(),
            };

            getExtra = () => ({ services: composed });

            return composed;
        },
        middleware: [prepareStakingMiddleware(() => getExtra())],
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state: State['wallet']['accounts'] = [account]) => state,
                blockchain: (state = blockchainInitialState) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
                transactions: transactionsReducer,
                settings: (
                    state: WalletSettings = {
                        ...initialWalletSettingsState,
                        ...MOCK_CARDANO_STAKING_GOLDEN_SETTINGS,
                    },
                ) => state,
                fees: (state = feesState) => state,
            }),
            device: (state = { ...deviceInitialState, selectedDevice }) => state,
            notifications: (state = []) => state,
            tokenDefinitions: (state = {}) => state,
            geolocation: geolocationReducer,
            messageSystem: (state = messageSystemInitialState) => state,
        },
    });

    services.staking.loadStakingProducts();

    return { store: services.store, recorder, productId };
};

type Store = ReturnType<typeof createStore>['store'];

// Signs the session's step and returns the attempt the review showed, as the hook does.
const signReviewed = async (store: Store, sessionKey: StakingSessionKey) => {
    const session = selectStakingSession(store.getState(), sessionKey);
    const sessionId = session?.id ?? '';
    const step = session?.steps[0];
    const signing = await store.dispatch(
        signStakingStepThunk({
            sessionKey,
            feeLevel: 'normal',
            sessionId,
            stepId: step?.id ?? '',
            quoteId: step?.status === 'composed' ? step.quoteId : '',
        }),
    );

    expect(signStakingStepThunk.fulfilled.match(signing)).toBe(true);

    return {
        sessionKey,
        attempt: {
            sessionId,
            stepId: session?.plan.steps[0]?.id ?? '',
            attemptId: signing.meta.requestId,
        },
    };
};

describe('cardano delegation write side on the engine', () => {
    beforeEach(() => {
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('plans, composes, signs and broadcasts a first stake as the legacy desktop actions did', async () => {
        const { store, recorder, productId } = createStore();

        const sessionKey = await store
            .dispatch(
                planStakingOperationThunk({
                    accountKey: account.key,
                    productId,
                    operation: 'stake',
                    amount: null,
                    options: toCardanoDrepOptions({
                        kind: 'drep',
                        drepId: CARDANO_ALWAYS_ABSTAIN_DREP_ID,
                    }),
                }),
            )
            .unwrap();

        await store.dispatch(composeStakingStepThunk({ sessionKey })).unwrap();
        const compose = recorder.take();

        const reviewed = await signReviewed(store, sessionKey);
        const sign = recorder.take();

        // Reviewed on the device alone: the broadcast follows the signing with no review.
        expect(selectStakingSession(store.getState(), sessionKey)?.steps[0]).toMatchObject({
            review: 'device-only',
            status: 'signed',
        });

        await expect(store.dispatch(broadcastStakingStepThunk(reviewed)).unwrap()).resolves.toEqual(
            { txid: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.txid },
        );
        const push = recorder.take();

        const golden = mockCardanoStakingGoldenPayloads.stake;

        expect(compose).toEqual(golden.compose);
        // The engine adds its call id to the device call, so a cancel interrupts that call alone,
        // and the chunkify setting of the address display, as it does for the other networks.
        expect(sign.at(-1)?.params).toMatchObject({
            callId: MOCK_STAKING_DEVICE_CALL_ID,
            chunkify: MOCK_CARDANO_STAKING_GOLDEN_SETTINGS.addressDisplayType === 'chunked',
        });
        expect(sign.map(call => ({ ...call, params: withoutEngineParams(call.params) }))).toEqual(
            golden.sign,
        );
        expect(push).toEqual([
            {
                method: 'pushTransaction',
                params: {
                    tx: golden.signedTransaction,
                    coin: 'ada',
                    disableAlternativeRPC: false,
                },
            },
        ]);

        const session = selectStakingSession(store.getState(), sessionKey);

        expect(session?.plan.targets).toEqual([
            { address: MOCK_CARDANO_STAKING_GOLDEN_POOLS[1].id, providerId: 'everstake' },
        ]);
        expect(session?.steps).toEqual([
            expect.objectContaining({
                id: 'delegate',
                status: 'done',
                txid: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.txid,
            }),
        ]);
        expect(store.getState().wallet.transactions.transactions[account.key]).toEqual([
            expect.objectContaining({
                txid: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.txid,
                type: 'self',
                amount: MOCK_CARDANO_STAKING_GOLDEN_RESPONSES.plans.stake.fee,
                cardanoSpecific: { subtype: 'stake_registration', deposit: '2000000' },
                deadline: MOCK_CARDANO_STAKING_GOLDEN_BLOCK_HEIGHT + 45,
            }),
        ]);
        expect(fetchAndUpdateAccountThunk).toHaveBeenCalledWith({ accountKey: account.key });
    });
});

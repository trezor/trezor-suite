import { combineReducers } from '@reduxjs/toolkit';

import { events } from '@suite-common/analytics';
import { deviceInitialState } from '@suite-common/device';
import {
    type StakingDep,
    getStakingCurrentStep,
    selectStakingSession,
    stakingActions,
    stakingReducer,
} from '@suite-common/earn-staking';
import {
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingSession,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import {
    type ComposedStakingStep,
    STAKING_SIGNING_ERROR_CODES,
    StakingAdapterError,
    type StakingProductAdapter,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockSignedStakingStep,
    mockStakingPlan,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
} from '@suite-common/earn-staking-common/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import {
    blockchainInitialState,
    formDraftActions,
    formDraftReducer,
    initialWalletSettingsState,
    syncAccountsWithBlockchainThunk,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type FeesState, type FormState } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFormDraftKey } from '@suite-common/wallet-utils';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import { RootStackRoutes } from '@suite-native/navigation';
import {
    act,
    createStaticReducer,
    renderHookWithStoreProvider,
} from '@suite-native/test-utils-store';
import { prepareSendFormReducer } from '@suite-native/transaction-management';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';
import { createDeferred } from '@trezor/utils';

import { useStakingReview } from './useStakingReview';
import { EMPTY_STAKING_FEE_DRAFT } from '../../utils/staking/stakingFeeChoice';

type RemoveListener = (event: {
    data: { action: { type: string } };
    preventDefault: () => void;
}) => void;

const mockNavigation = {
    addListener: jest.fn<() => void, [string, RemoveListener]>(() => jest.fn()),
    isFocused: jest.fn(() => true),
    dispatch: jest.fn(),
    pop: jest.fn(),
    goBack: jest.fn(),
};
const mockShowAlert = jest.fn();

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useNavigation: () => mockNavigation,
}));
jest.mock('@suite-native/navigation', () => ({
    ...jest.requireActual('@suite-native/navigation'),
    useDisableIOSGesture: () => undefined,
}));
jest.mock('@suite-native/alerts', () => ({
    ...jest.requireActual('@suite-native/alerts'),
    useAlert: () => ({ showAlert: mockShowAlert, hideAlert: jest.fn() }),
}));
jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
    syncAccountsWithBlockchainThunk: jest.fn(() => () => Promise.resolve()),
}));

const eth = asNetworkSymbol('eth');
const account = mockWalletAccount({ symbol: eth, availableBalance: '3000000000000000000' });
const descriptor = mockStakingProductDescriptor();
const oneEth = stakingAmountSchema.parse('1000000000000000000');
const session = mockStakingSession({
    accountKey: account.key,
    plan: mockStakingPlan({ productId: descriptor.id, amount: oneEth }),
});
const stake = { sessionKey: session.key, stepId: 'stake' };
const signed = mockSignedStakingStep();
const selectedDevice = mockSuiteDevice({
    connected: true,
    available: true,
    path: '1',
    instance: 1,
    state: { staticSessionId: account.deviceState },
});

const fees = {
    [eth]: {
        status: 'loaded',
        data: {
            blockHeight: 21_000_000,
            blockTime: 12,
            minFee: 1,
            maxFee: 100,
            minPriorityFee: 1,
            levels: [{ label: 'normal', feePerUnit: '2100000000', blocks: 3 }],
        },
    },
} as unknown as FeesState;

const rootReducer = combineReducers({
    // The store provider of the tests formats amounts from these.
    discreetMode: createStaticReducer({ isActive: false }),
    locale: createStaticReducer({ systemLocaleCode: 'en', appLocaleCode: 'system' }),
    device: createStaticReducer({ ...deviceInitialState, selectedDevice }),
    notifications: createStaticReducer([]),
    messageSystem: createStaticReducer(messageSystemInitialState),
    wallet: combineReducers({
        settings: createStaticReducer(initialWalletSettingsState),
        accounts: createStaticReducer([account]),
        fees: createStaticReducer(fees),
        blockchain: createStaticReducer(blockchainInitialState),
        transactions: createStaticReducer(transactionsInitialState),
        formDrafts: formDraftReducer,
        send: prepareSendFormReducer({
            actionTypes: { storageLoad: mockActionType('storageLoad') },
            reducers: { storageLoadFormDrafts: mockReducer() },
        }),
    }),
    earn: combineReducers({ staking: stakingReducer }),
});

type TestState = ReturnType<typeof rootReducer>;

type HookDeps = {
    services: StakingDep &
        NativeAnalyticsDep & {
            queryClient: ReturnType<typeof mockStakingQueryClient>;
            getTradedAccountKeys: ReturnType<typeof mockGetTradedAccountKeys>;
        };
};

type RenderParams = {
    composed?: ComposedStakingStep;
    feeDraft?: FormState;
    signStep?: StakingProductAdapter['signStep'];
    broadcastStep?: StakingProductAdapter['broadcastStep'];
};

const renderReview = async ({
    composed = mockComposedStakingStep(),
    feeDraft = EMPTY_STAKING_FEE_DRAFT,
    signStep = mock(({ runOnDevice }) => runOnDevice(() => Promise.resolve(signed))),
    broadcastStep = mock(() => Promise.resolve({ txid: 'txid-1', pendingTransaction: null })),
}: RenderParams = {}) => {
    const adapter = mockStakingProductAdapter({ descriptor, signStep, broadcastStep });
    const analytics = mockNativeAnalytics();

    // The session as the form left it: planned and priced.
    const staking = stakingReducer(
        mockStakingState({ platform: 'mobile', descriptors: [descriptor], sessions: [session] }),
        stakingActions.stepComposed({ ...stake, attemptId: 'compose-1', composed }),
    );

    const { services } = createTestCompositionRoot<HookDeps, TestState>({
        reducer: rootReducer,
        preloadedState: {
            ...rootReducer(undefined, { type: '@@init' }),
            earn: { staking },
        },
        services: () => ({
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({
                    get: mock(() => adapter),
                }),
            }),
            queryClient: mockStakingQueryClient(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
            analytics,
        }),
    });

    services.store.dispatch(
        formDraftActions.storeDraft({
            key: getFormDraftKey('stake', account.key),
            formDraft: feeDraft,
        }),
    );

    const revealConfirmOnTrezorSheet = jest.fn();
    const rendered = await renderHookWithStoreProvider(
        () =>
            useStakingReview({
                accountKey: account.key,
                stakeType: 'stake',
                revealConfirmOnTrezorSheet,
            }),
        { services },
    );

    const getStep = () => {
        const stored = selectStakingSession(services.store.getState(), session.key);

        return stored === null ? null : getStakingCurrentStep(stored);
    };

    const leave = (type: string) =>
        act(() => {
            const listener = mockNavigation.addListener.mock.calls.at(-1)?.[1];

            listener?.({ data: { action: { type } }, preventDefault: jest.fn() });
        });

    return {
        ...rendered,
        store: services.store,
        services,
        analytics,
        adapter,
        revealConfirmOnTrezorSheet,
        getStep,
        leave,
    };
};

type Rendered = Awaited<ReturnType<typeof renderReview>>;

const sign = ({ result }: Rendered) => act(() => result.current.sign());
const send = ({ result }: Rendered) => act(() => result.current.send());

describe('useStakingReview', () => {
    beforeEach(() => {
        jest.clearAllMocks();
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('shows what the form priced before the device is asked', async () => {
        const { result } = await renderReview();

        expect(result.current).toMatchObject({
            canSign: true,
            isSigned: false,
            isSending: false,
            isDeviceOnlyReview: false,
            amount: oneEth,
            fee: '462000000000000',
            summaryState: undefined,
        });
    });

    it('signs the step of the session at the level picked in the form', async () => {
        const rendered = await renderReview({
            feeDraft: { ...EMPTY_STAKING_FEE_DRAFT, selectedFee: 'high' },
        });

        await sign(rendered);

        expect(rendered.adapter.signStep).toHaveBeenCalledWith(
            expect.objectContaining({ feeLevel: 'high' }),
        );
        expect(rendered.result.current).toMatchObject({
            canSign: false,
            isSigned: true,
            fee: '660000000000000',
            summaryState: 'success',
        });
        expect(rendered.getStep()).toMatchObject({ status: 'signed', feeLevel: 'high' });
    });

    it('sends the signed step, reports it and returns to the form with the pending transaction', async () => {
        const rendered = await renderReview();

        await sign(rendered);
        await send(rendered);

        expect(rendered.adapter.broadcastStep).toHaveBeenCalledTimes(1);
        expect(rendered.analytics.report).toHaveBeenCalledWith({
            type: events.transactionCreatedEvent.name,
            payload: expect.objectContaining({
                action: 'sent',
                symbol: eth,
                txType: 'stake',
                outputsCount: 1,
                transactionData: true,
                selectedFee: 'normal',
            }),
        });
        expect(syncAccountsWithBlockchainThunk).toHaveBeenCalledWith({ symbol: eth });
        expect(mockNavigation.dispatch).toHaveBeenCalledWith(
            expect.objectContaining({
                type: 'POP_TO',
                payload: expect.objectContaining({
                    name: RootStackRoutes.StakingForm,
                    params: {
                        accountKey: account.key,
                        pendingTransaction: expect.objectContaining({
                            amountInBaseUnits: oneEth,
                            fee: '462000000000000',
                            productId: descriptor.id,
                            txid: 'txid-1',
                        }),
                    },
                }),
            }),
        );
        expect(rendered.result.current).toMatchObject({ isSigned: true, isSending: true });
    });

    it('discards the finished session when the sent review is left', async () => {
        const rendered = await renderReview();

        await sign(rendered);
        await send(rendered);
        await rendered.leave('POP_TO');

        expect(selectStakingSession(rendered.store.getState(), session.key)).toBeNull();
    });

    it('says the transaction was not submitted when the push fails, and keeps the signature', async () => {
        const rendered = await renderReview({
            broadcastStep: mock(() => Promise.reject(new Error('backend down'))),
        });

        await sign(rendered);
        await send(rendered);

        expect(mockShowAlert).toHaveBeenCalledTimes(1);
        expect(mockNavigation.dispatch).not.toHaveBeenCalled();
        expect(rendered.getStep()).toMatchObject({ status: 'signed' });
        expect(rendered.result.current).toMatchObject({ isSigned: true, isSending: false });
    });

    it('leaves the review when the user cancels on the device', async () => {
        // As a kit reports a signing the user refused on the device.
        const rendered = await renderReview({
            signStep: mock(() =>
                Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled)),
            ),
        });

        await sign(rendered);

        expect(mockNavigation.pop).toHaveBeenCalledTimes(1);
        expect(mockShowAlert).not.toHaveBeenCalled();
        expect(rendered.getStep()).toMatchObject({ status: 'composed' });
    });

    it('gives the signing up when the review is left while the device is asked', async () => {
        const onDevice = createDeferred<typeof signed>();
        const rendered = await renderReview({
            signStep: mock(({ runOnDevice }) => runOnDevice(() => onDevice.promise)),
        });

        let signing: Promise<boolean> | undefined;

        await act(() => {
            signing = rendered.result.current.sign();
        });

        expect(rendered.getStep()).toMatchObject({ status: 'signing' });

        await rendered.leave('POP');

        expect(rendered.services.staking.deviceAccess.cancel).toHaveBeenCalled();
        expect(rendered.getStep()).toMatchObject({ status: 'composed' });

        await act(async () => {
            onDevice.resolve(signed);
            await signing;
        });

        // The review cancelled the signing itself: nothing is said about it.
        expect(mockShowAlert).not.toHaveBeenCalled();
        expect(mockNavigation.pop).not.toHaveBeenCalled();
    });

    it('signs anew from the timer, on the step the session holds then', async () => {
        const rendered = await renderReview();

        await sign(rendered);
        await act(async () => {
            await rendered.result.current.txValidityFlow.onRetry();
        });

        expect(rendered.revealConfirmOnTrezorSheet).toHaveBeenCalledTimes(1);
        expect(rendered.adapter.signStep).toHaveBeenCalledTimes(2);
        expect(rendered.getStep()).toMatchObject({ status: 'signed' });
    });

    it('follows the device for a step the app cannot break down', async () => {
        const { result } = await renderReview({
            composed: mockComposedStakingStep({ review: 'device-only' }),
        });

        expect(result.current.isDeviceOnlyReview).toBe(true);
    });
});

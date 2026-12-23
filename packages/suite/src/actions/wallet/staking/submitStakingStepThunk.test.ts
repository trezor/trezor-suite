import { combineReducers } from '@reduxjs/toolkit';

import { events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { setConnectionModal, verifyDeviceSession } from '@suite/device';
import {
    MODAL_OPEN_USER_CONTEXT,
    closeModal,
    modalReducer,
    openModal,
    selectUserContextModalPayload,
} from '@suite/modal';
import { deviceInitialState } from '@suite-common/device';
import {
    composeStakingStepThunk,
    getStakingCurrentStep,
    getStakingSessionKey,
    planStakingOperationThunk,
    selectStakingSession,
    stakingReducer,
} from '@suite-common/earn-staking';
import {
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import {
    STAKING_SIGNING_ERROR_CODES,
    StakingAdapterError,
    type StakingProductAdapter,
    stakingAmountSchema,
    stakingProviderIdSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingPlan,
    mockStakingPosition,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
    mockStakingProductInfo,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockGetAccountSyncInterval } from '@suite-common/networks/mocks';
import { type TrezorDevice } from '@suite-common/suite-types';
import { mockGetIsWindowVisible, mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { EarnFlow } from '@suite-common/suite-types/src/staking';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { notificationsActions } from '@suite-common/toast-notifications';
import {
    type FormDraftRootState,
    blockchainInitialState,
    formDraftActions,
    formDraftReducer,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    syncAccountsWithBlockchainThunk,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import { type Account, type FeesState } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFormDraftKey } from '@suite-common/wallet-utils';
import { ERRORS } from '@trezor/connect-common';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    type SubmitStakingStepThunkDeps,
    type SubmitStakingStepThunkState,
    retryStakingSigningThunk,
    submitStakingStepThunk,
} from './submitStakingStepThunk';

jest.mock('@suite/device', () => ({
    ...jest.requireActual('@suite/device'),
    verifyDeviceSession: jest.fn(),
}));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
    syncAccountsWithBlockchainThunk: jest.fn(() => () => Promise.resolve()),
}));

type TestState = SubmitStakingStepThunkState & FormDraftRootState;

const everstake = stakingProviderIdSchema.parse('everstake');
const oneEth = stakingAmountSchema.parse('1000000000000000000');

const ethAccount = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    balance: '10000000000000000000',
    availableBalance: '10000000000000000000',
});
const adaAccount = mockWalletAccount({
    symbol: asNetworkSymbol('ada'),
    balance: '10000000',
    availableBalance: '10000000',
});
const ethProduct = mockStakingProductDescriptor();
const adaProduct = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('ada') });

const ADA_POOL = 'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj';

const ownerOf = (account: Account) =>
    mockSuiteDevice({
        path: '1',
        state: { staticSessionId: account.deviceState },
        connected: true,
        available: true,
    });

const feesOf = (account: Account): FeesState => ({
    [account.symbol]: {
        status: 'loaded',
        data: {
            blockHeight: 21_000_000,
            blockTime: 12,
            minFee: 1,
            maxFee: 100,
            minPriorityFee: 1,
            levels: [{ label: 'normal', feePerUnit: '2100000000', feeLimit: '21000', blocks: 3 }],
        },
    },
});

type SetupParams = {
    account?: Account;
    device?: TrezorDevice | null;
    signStep?: StakingProductAdapter['signStep'];
    broadcastStep?: StakingProductAdapter['broadcastStep'];
};

const setup = async ({
    account = ethAccount,
    device = ownerOf(account),
    signStep = mock(() => Promise.resolve({ serializedTx: 'signed-stake', details: null })),
    broadcastStep = mock(() => Promise.resolve({ txid: 'tx-stake', pendingTransaction: null })),
}: SetupParams = {}) => {
    const isCardano = account.networkType === 'cardano';
    const descriptor = isCardano ? adaProduct : ethProduct;
    const position = mockStakingPosition({ productId: descriptor.id, targets: [] });
    const report = jest.fn();

    const adapter = mockStakingProductAdapter({
        descriptor,
        getPosition: mock(() => position),
        planOperation: mock(({ amount }) =>
            Promise.resolve(
                mockStakingPlan({
                    productId: descriptor.id,
                    amount,
                    steps: [
                        mockStakingStep({
                            id: isCardano ? 'delegate' : 'stake',
                            kind: isCardano ? 'delegate' : 'stake',
                            review: isCardano ? 'device-only' : 'app-and-device',
                        }),
                    ],
                    targets: isCardano ? [{ address: ADA_POOL, providerId: everstake }] : [],
                }),
            ),
        ),
        composeStep: mock(() => Promise.resolve(mockComposedStakingStep())),
        signStep,
        broadcastStep,
    });

    const { services } = createTestCompositionRoot<SubmitStakingStepThunkDeps, TestState>({
        services: () => ({
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({
                    get: mock(() => adapter),
                }),
            }),
            queryClient: mockStakingQueryClient({
                productInfo: {
                    [descriptor.id]: mockStakingProductInfo({
                        targets: [
                            { address: ADA_POOL, providerId: everstake, rate: 2.5, saturation: 61 },
                        ],
                    }),
                },
            }),
            analytics: mockDesktopAnalytics(report),
            networks: { getAccountSyncInterval: mockGetAccountSyncInterval() },
            getIsWindowVisible: mockGetIsWindowVisible(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
        }),
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state = [account]) => state,
                blockchain: (state = blockchainInitialState) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
                transactions: (state = transactionsInitialState) => state,
                settings: (state = initialWalletSettingsState) => state,
                fees: (state = feesOf(account)) => state,
                formDrafts: formDraftReducer,
            }),
            device: (state = { ...deviceInitialState, selectedDevice: device ?? undefined }) =>
                state,
            modal: modalReducer,
            notifications: (state = []) => state,
            tokenDefinitions: (state = {}) => state,
            messageSystem: (state = messageSystemInitialState) => state,
        },
        // The review modal's decision is a deferred promise, kept in the modal state.
        serializableCheck: {
            ignoredActions: [MODAL_OPEN_USER_CONTEXT],
            ignoredPaths: ['modal'],
        },
        preloadedState: {
            earn: {
                staking: mockStakingState({
                    descriptors: [descriptor],
                    positions: { [account.key]: [position] },
                }),
            },
        },
    });
    const { store } = services;

    const sessionKey = getStakingSessionKey({
        accountKey: account.key,
        productId: descriptor.id,
        operation: 'stake',
    });
    const formModal = { type: 'stake', flow: EarnFlow.Stake, account } as const;
    const draftKey = getFormDraftKey('stake', account.key);

    await store.dispatch(
        planStakingOperationThunk({
            accountKey: account.key,
            productId: descriptor.id,
            operation: 'stake',
            amount: isCardano ? null : oneEth,
            options: {},
        }),
    );
    await store.dispatch(composeStakingStepThunk({ sessionKey }));
    store.dispatch(formDraftActions.storeDraft({ key: draftKey, formDraft: { cryptoInput: '1' } }));
    store.dispatch(openModal(formModal));
    store.clearActions();

    const getStep = () => {
        const session = selectStakingSession(store.getState(), sessionKey);

        return session === null ? null : getStakingCurrentStep(session);
    };

    const getSignRequest = () => {
        const session = selectStakingSession(store.getState(), sessionKey);
        const step = getStep();

        if (session === null || step?.status !== 'composed') {
            throw new Error('Expected a composed step');
        }

        return { sessionKey, sessionId: session.id, stepId: step.id, quoteId: step.quoteId };
    };

    const submit = () =>
        store.dispatch(
            submitStakingStepThunk({ signRequest: getSignRequest(), feeLevel: 'normal' }),
        );

    const getModal = () => selectUserContextModalPayload(store.getState());

    const waitUntil = async (isSettled: () => boolean) => {
        for (let turn = 0; turn < 100 && !isSettled(); turn += 1) {
            await new Promise(resolve => setTimeout(resolve, 0));
        }

        if (!isSettled()) throw new Error('The awaited state did not come');
    };

    // The review as the user answers it: the deferred modal the thunk waits on.
    const answerReview = async (isApproved: boolean) => {
        await waitUntil(() => getModal()?.type === 'review-transaction');

        const modal = getModal();

        if (modal?.type !== 'review-transaction') throw new Error('Expected the review modal');

        if (!isApproved) store.dispatch(closeModal());

        modal.decision.resolve(isApproved);
    };

    const getToasts = () =>
        store
            .getActions()
            .filter(notificationsActions.addToast.match)
            .map(({ payload }) => payload);

    return {
        store,
        adapter,
        report,
        sessionKey,
        formModal,
        draftKey,
        getStep,
        getModal,
        getToasts,
        submit,
        answerReview,
        waitUntil,
    };
};

describe('submitStakingStepThunk', () => {
    beforeEach(() => {
        jest.mocked(verifyDeviceSession).mockReset().mockResolvedValue({ status: 'verified' });
        jest.mocked(syncAccountsWithBlockchainThunk).mockClear();
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('signs, reviews and broadcasts the step, then leaves no modal, draft or session', async () => {
        const { store, adapter, sessionKey, draftKey, getModal, submit, answerReview } =
            await setup();

        const submitted = submit();

        await answerReview(true);
        await submitted;

        expect(adapter.signStep).toHaveBeenCalledTimes(1);
        expect(adapter.broadcastStep).toHaveBeenCalledTimes(1);
        expect(getModal()).toBeUndefined();
        expect(store.getState().wallet.formDrafts[draftKey]).toBeUndefined();
        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
    });

    it('refreshes the accounts of the network once the step is sent', async () => {
        const { submit, answerReview } = await setup();

        const submitted = submit();

        expect(syncAccountsWithBlockchainThunk).not.toHaveBeenCalled();

        await answerReview(true);
        await submitted;

        expect(syncAccountsWithBlockchainThunk).toHaveBeenCalledTimes(1);
        expect(syncAccountsWithBlockchainThunk).toHaveBeenCalledWith({ symbol: 'eth' });
    });

    it('asks for a device and signs nothing while none is connected', async () => {
        const { store, adapter, formModal, getModal, submit } = await setup({ device: null });

        await submit();

        expect(store.getActions()).toContainEqual(setConnectionModal(true));
        expect(verifyDeviceSession).not.toHaveBeenCalled();
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getModal()).toEqual(formModal);
    });

    it('signs nothing on the device of another wallet, and says so', async () => {
        const stranger = mockSuiteDevice({
            path: '1',
            state: { staticSessionId: 'other@wallet:0' },
            connected: true,
            available: true,
        });
        const { adapter, formModal, getModal, getToasts, submit } = await setup({
            device: stranger,
        });

        await submit();

        expect(getToasts()).toEqual([
            expect.objectContaining({ type: 'sign-tx-error', error: 'Wallet_Mismatch' }),
        ]);
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getModal()).toEqual(formModal);
    });

    it('returns to the form without a word when the session check is cancelled', async () => {
        jest.mocked(verifyDeviceSession).mockResolvedValue({ status: 'cancelled' });

        const { adapter, formModal, getModal, getToasts, getStep, submit } = await setup();

        await submit();

        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([]);
        expect(getModal()).toEqual(formModal);
        expect(getStep()?.status).toBe('composed');
    });

    it('returns to the form with the device error when the session check fails', async () => {
        jest.mocked(verifyDeviceSession).mockResolvedValue({
            status: 'failed',
            code: 'Device_InvalidState',
            message: 'Passphrase is incorrect',
        });

        const { adapter, formModal, getModal, getToasts, submit } = await setup();

        await submit();

        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([
            expect.objectContaining({
                type: 'sign-tx-error',
                error: ERRORS.ERROR_CODES.Device_InvalidState,
            }),
        ]);
        expect(getModal()).toEqual(formModal);
    });

    it('returns to the form without a word when the signing is cancelled on the device', async () => {
        const { adapter, formModal, getModal, getToasts, getStep, submit } = await setup({
            signStep: mock(() =>
                Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled)),
            ),
        });

        await submit();

        expect(adapter.broadcastStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([]);
        expect(getModal()).toEqual(formModal);
        expect(getStep()?.status).toBe('composed');
    });

    it('returns to the form with the code of a signing the product refused', async () => {
        const { formModal, getModal, getToasts, submit } = await setup({
            signStep: mock(() => Promise.reject(new StakingAdapterError('pool-state-unavailable'))),
        });

        await submit();

        expect(getToasts()).toEqual([
            expect.objectContaining({ type: 'sign-tx-error', error: 'pool-state-unavailable' }),
        ]);
        expect(getModal()).toEqual(formModal);
    });

    it('leaves an expired signing to the review, which shows it and offers to try again', async () => {
        const { store, adapter, getToasts, getStep, submit } = await setup({
            signStep: mock(() =>
                Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired)),
            ),
        });

        await submit();

        expect(adapter.broadcastStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([]);
        expect(store.getActions()).not.toContainEqual(closeModal());
        expect(getStep()).toMatchObject({ status: 'composed', error: { kind: 'expired' } });
    });

    it('drops the signature of a declined review and does not return to the form', async () => {
        const { adapter, getModal, getStep, submit, answerReview } = await setup();

        const submitted = submit();

        await answerReview(false);
        await submitted;

        expect(adapter.broadcastStep).not.toHaveBeenCalled();
        expect(getStep()?.status).toBe('composed');
        expect(getModal()).toBeUndefined();
    });

    it('reviews the same signature again after a failed push, and sends it again', async () => {
        const broadcastStep = mock<StakingProductAdapter['broadcastStep']>(() =>
            Promise.resolve({ txid: 'tx-stake', pendingTransaction: null }),
        );

        broadcastStep.mockRejectedValueOnce(new StakingAdapterError('backend-unavailable'));

        const { adapter, sessionKey, store, getStep, submit, answerReview, waitUntil } =
            await setup({ broadcastStep });

        const submitted = submit();

        await answerReview(true);
        await waitUntil(() => getStep()?.error?.kind === 'broadcast-failed');
        await answerReview(true);
        await submitted;

        expect(adapter.signStep).toHaveBeenCalledTimes(1);
        expect(broadcastStep).toHaveBeenCalledTimes(2);
        expect(broadcastStep.mock.calls[1]?.[0].signedStep).toEqual(
            broadcastStep.mock.calls[0]?.[0].signedStep,
        );
        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
    });

    it('broadcasts a Cardano step once the device confirmed it, with no review of its own', async () => {
        const { adapter, report, getModal, submit } = await setup({ account: adaAccount });

        await submit();

        expect(adapter.broadcastStep).toHaveBeenCalledTimes(1);
        expect(getModal()).toBeUndefined();
        expect(report).toHaveBeenCalledWith({
            type: events.transactionCreatedEvent.name,
            payload: expect.objectContaining({ action: 'sent', symbol: 'ada', txType: 'stake' }),
        });
        expect(report).toHaveBeenCalledWith({
            type: events.stakingCardanoPoolDelegationEvent.name,
            payload: {
                fromPool: undefined,
                toPool: 'EVE7',
                toPoolSaturation: 61,
                poolsDataAvailable: true,
                isEverstakeToEverstake: false,
            },
        });
    });

    it('returns a Cardano step to the form when its push fails, to sign it anew', async () => {
        const { store, sessionKey, formModal, getModal, submit } = await setup({
            account: adaAccount,
            broadcastStep: mock(() =>
                Promise.reject(new StakingAdapterError('backend-unavailable')),
            ),
        });

        await submit();

        expect(getModal()).toEqual(formModal);
        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
        expect(syncAccountsWithBlockchainThunk).not.toHaveBeenCalled();
    });
});

describe('retryStakingSigningThunk', () => {
    beforeEach(() => {
        jest.mocked(verifyDeviceSession).mockReset().mockResolvedValue({ status: 'verified' });
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('signs the step an expired signing returned to composed, and sees it through', async () => {
        const signStep = mock<StakingProductAdapter['signStep']>(() =>
            Promise.resolve({ serializedTx: 'signed-stake', details: null }),
        );

        signStep.mockRejectedValueOnce(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired),
        );

        const { store, adapter, sessionKey, submit, answerReview } = await setup({ signStep });

        await submit();

        const retried = store.dispatch(
            retryStakingSigningThunk({ sessionKey, feeLevel: 'normal' }),
        );

        await answerReview(true);
        await retried;

        expect(signStep).toHaveBeenCalledTimes(2);
        expect(adapter.broadcastStep).toHaveBeenCalledTimes(1);
        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
    });

    it('waits for a signing still on the device to end before it signs again', async () => {
        let endSigning = (_error: Error) => {};
        const signStep = mock<StakingProductAdapter['signStep']>(() =>
            Promise.resolve({ serializedTx: 'signed-stake', details: null }),
        );

        signStep.mockImplementationOnce(
            () =>
                new Promise((_resolve, reject) => {
                    endSigning = reject;
                }),
        );

        const { store, sessionKey, getStep, submit, answerReview, waitUntil } = await setup({
            signStep,
        });

        const submitted = submit();

        await waitUntil(() => getStep()?.status === 'signing');

        const retried = store.dispatch(
            retryStakingSigningThunk({ sessionKey, feeLevel: 'normal' }),
        );

        endSigning(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired));
        await submitted;
        await answerReview(true);
        await retried;

        expect(signStep).toHaveBeenCalledTimes(2);
        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
    });

    it('signs a reviewed step again in place of its signature', async () => {
        const signStep = mock<StakingProductAdapter['signStep']>(() =>
            Promise.resolve({ serializedTx: 'signed-stake', details: null }),
        );
        const { store, adapter, sessionKey, getStep, getModal, submit, answerReview, waitUntil } =
            await setup({ signStep });

        void submit();
        await waitUntil(() => getModal()?.type === 'review-transaction');

        const retried = store.dispatch(
            retryStakingSigningThunk({ sessionKey, feeLevel: 'normal' }),
        );

        await waitUntil(() => signStep.mock.calls.length === 2);
        await waitUntil(() => getStep()?.status === 'signed');
        await answerReview(true);
        await retried;

        expect(adapter.broadcastStep).toHaveBeenCalledTimes(1);
        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
    });
});

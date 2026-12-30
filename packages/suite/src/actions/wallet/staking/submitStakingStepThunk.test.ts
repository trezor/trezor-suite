import { combineReducers } from '@reduxjs/toolkit';

import { events } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import {
    type DeviceReadiness,
    WALLET_MISMATCH_ERROR_CODE,
    setConnectionModal,
    verifyDeviceReady,
} from '@suite/device';
import {
    MODAL_CONTEXT_DEVICE,
    MODAL_OPEN_USER_CONTEXT,
    closeModal,
    modalReducer,
    openDeferredModal,
    openModal,
    removePreserveModal,
    selectModalContext,
    selectUserContextModalPayload,
} from '@suite/modal';
import { deviceInitialState } from '@suite-common/device';
import {
    broadcastStakingStepThunk,
    cancelStakingStepThunk,
    composeStakingStepThunk,
    discardStakingSessionThunk,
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
import { UI_EVENTS, UI_REQUESTS } from '@trezor/connect';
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
    verifyDeviceReady: jest.fn(),
}));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
    syncAccountsWithBlockchainThunk: jest.fn(() => () => Promise.resolve()),
}));

type TestState = SubmitStakingStepThunkState & FormDraftRootState;

// The device check as it stands while the device answers: the test says when and how it ends.
const holdDeviceCheck = () => {
    let endDeviceCheck = (_readiness: DeviceReadiness) => {};

    jest.mocked(verifyDeviceReady).mockReturnValue(
        new Promise(resolve => {
            endDeviceCheck = resolve;
        }),
    );

    return async (readiness: DeviceReadiness) => {
        endDeviceCheck(readiness);

        // An aborted thunk settles at once, so the rest of its run gets a turn of its own.
        await new Promise(resolve => setTimeout(resolve, 0));
    };
};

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
const solAccount = mockWalletAccount({
    symbol: asNetworkSymbol('sol'),
    balance: '10000000000',
    availableBalance: '10000000000',
});
// Tron stakes from pages, which no device prompt replaces.
const trxAccount = mockWalletAccount({
    symbol: asNetworkSymbol('trx'),
    balance: '10000000000',
    availableBalance: '10000000000',
});
const ethProduct = mockStakingProductDescriptor();
const adaProduct = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('ada') });
const solProduct = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('sol') });
const trxProduct = mockStakingProductDescriptor({ networkSymbol: asNetworkSymbol('trx') });

const getProduct = (account: Account) => {
    if (account.networkType === 'cardano') return adaProduct;
    if (account.networkType === 'tron') return trxProduct;

    return account.networkType === 'solana' ? solProduct : ethProduct;
};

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
    composeStep?: StakingProductAdapter['composeStep'];
    signStep?: StakingProductAdapter['signStep'];
    broadcastStep?: StakingProductAdapter['broadcastStep'];
};

const setup = async ({
    account = ethAccount,
    device = ownerOf(account),
    composeStep = mock(() => Promise.resolve(mockComposedStakingStep())),
    signStep = mock(() => Promise.resolve({ serializedTx: 'signed-stake', details: null })),
    broadcastStep = mock(() => Promise.resolve({ txid: 'tx-stake', pendingTransaction: null })),
}: SetupParams = {}) => {
    const isCardano = account.networkType === 'cardano';
    const descriptor = getProduct(account);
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
        composeStep,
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

    if (account.networkType !== 'tron') {
        store.dispatch(openModal(formModal));
    }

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

    const submit = (params: Partial<Parameters<typeof submitStakingStepThunk>[0]> = {}) =>
        store.dispatch(
            submitStakingStepThunk({
                feeLevel: 'normal',
                ...params,
                signRequest: params.signRequest ?? getSignRequest(),
            }),
        );

    // The device asks to confirm the transaction, which replaces the form with its prompt.
    const showDevicePrompt = () =>
        store.dispatch({
            type: UI_EVENTS.BUTTON_REQUEST,
            payload: { device, code: 'ButtonRequest_SignTx' },
        });

    // The device asks for its PIN during the session check, which replaces the form too.
    const showPinPrompt = () =>
        store.dispatch({
            type: UI_REQUESTS.REQUEST_PIN,
            payload: { device, type: 'PinMatrixRequestType_Current' },
        });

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
        getSignRequest,
        submit,
        showDevicePrompt,
        showPinPrompt,
        answerReview,
        waitUntil,
    };
};

describe('submitStakingStepThunk', () => {
    beforeEach(() => {
        jest.mocked(verifyDeviceReady).mockReset().mockResolvedValue({ status: 'ready' });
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
        expect(verifyDeviceReady).not.toHaveBeenCalled();
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getModal()).toEqual(formModal);
    });

    it('signs nothing on the device of another wallet, and says so', async () => {
        jest.mocked(verifyDeviceReady).mockResolvedValue({
            status: 'failed',
            error: { code: WALLET_MISMATCH_ERROR_CODE, message: 'Another wallet' },
        });

        const { adapter, formModal, getModal, getToasts, submit } = await setup();

        await submit();

        expect(verifyDeviceReady).toHaveBeenCalledWith(
            expect.objectContaining({ expectedWallet: ethAccount.deviceState }),
        );
        expect(getToasts()).toEqual([
            expect.objectContaining({ type: 'sign-tx-error', error: 'Wallet_Mismatch' }),
        ]);
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getModal()).toEqual(formModal);
    });

    it('returns to the form without a word when the session check is cancelled', async () => {
        jest.mocked(verifyDeviceReady).mockResolvedValue({ status: 'cancelled' });

        const { adapter, formModal, getModal, getToasts, getStep, submit } = await setup();

        await submit();

        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([]);
        expect(getModal()).toEqual(formModal);
        expect(getStep()?.status).toBe('composed');
    });

    it('returns to the form with the device error when the session check fails', async () => {
        jest.mocked(verifyDeviceReady).mockResolvedValue({
            status: 'failed',
            error: { code: 'Device_InvalidState', message: 'Passphrase is incorrect' },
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

    it('leaves a signing that expired under the review to it, which offers to try again', async () => {
        const context: { showDevicePrompt?: () => void } = {};
        const { store, adapter, getToasts, getStep, showDevicePrompt, submit } = await setup({
            account: solAccount,
            signStep: mock(() => {
                context.showDevicePrompt?.();

                return Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired));
            }),
        });

        context.showDevicePrompt = showDevicePrompt;

        await submit();

        expect(adapter.broadcastStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([]);
        expect(store.getActions()).not.toContainEqual(closeModal());
        expect(selectModalContext(store.getState())).toBe(MODAL_CONTEXT_DEVICE);
        expect(getStep()).toMatchObject({ status: 'composed', error: { kind: 'expired' } });
    });

    it('says that a signing expired before the device asked, and stays in the form', async () => {
        const { formModal, getModal, getToasts, getStep, submit } = await setup({
            account: solAccount,
            signStep: mock(() =>
                Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired)),
            ),
        });

        await submit();

        expect(getToasts()).toEqual([
            expect.objectContaining({ type: 'sign-tx-error', error: 'signing-expired' }),
        ]);
        expect(getModal()).toEqual(formModal);
        expect(getStep()).toMatchObject({ status: 'composed', error: { kind: 'expired' } });
    });

    it('returns an expired Cardano signing to the form, since its prompt has no review', async () => {
        const context: { showDevicePrompt?: () => void } = {};
        const { formModal, getModal, getToasts, showDevicePrompt, submit } = await setup({
            account: adaAccount,
            signStep: mock(() => {
                context.showDevicePrompt?.();

                return Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired));
            }),
        });

        context.showDevicePrompt = showDevicePrompt;

        await submit();

        expect(getToasts()).toEqual([
            expect.objectContaining({ type: 'sign-tx-error', error: 'signing-expired' }),
        ]);
        expect(getModal()).toEqual(formModal);
    });

    it('returns a signing that expired under the PIN prompt to the form, which cannot try again', async () => {
        const context: { showPinPrompt?: () => void } = {};
        const { formModal, getModal, getToasts, showPinPrompt, submit } = await setup({
            account: solAccount,
            signStep: mock(() => {
                context.showPinPrompt?.();

                return Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired));
            }),
        });

        context.showPinPrompt = showPinPrompt;

        await submit();

        expect(getToasts()).toEqual([
            expect.objectContaining({ type: 'sign-tx-error', error: 'signing-expired' }),
        ]);
        expect(getModal()).toEqual(formModal);
    });

    it('gives up the prompt the device check left once the quote changed during it', async () => {
        const endDeviceCheck = holdDeviceCheck();
        const {
            store,
            adapter,
            sessionKey,
            formModal,
            getModal,
            getToasts,
            submit,
            showPinPrompt,
            waitUntil,
        } = await setup();

        submit();
        await waitUntil(() => jest.mocked(verifyDeviceReady).mock.calls.length > 0);

        // The fees refresh while the user enters the PIN, and the form's step is priced again.
        showPinPrompt();
        await store.dispatch(composeStakingStepThunk({ sessionKey }));
        await endDeviceCheck({ status: 'ready' });

        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([]);
        expect(selectModalContext(store.getState())).not.toBe(MODAL_CONTEXT_DEVICE);
        expect(getModal()).toEqual(formModal);
    });

    it('releases its hold on a form whose quote changed during the device check', async () => {
        const endDeviceCheck = holdDeviceCheck();
        const { store, adapter, sessionKey, formModal, getModal, submit, waitUntil } =
            await setup();

        submit();
        await waitUntil(() => jest.mocked(verifyDeviceReady).mock.calls.length > 0);

        await store.dispatch(composeStakingStepThunk({ sessionKey }));
        store.clearActions();
        await endDeviceCheck({ status: 'ready' });

        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(store.getActions()).toContainEqual(removePreserveModal());
        expect(store.getActions()).not.toContainEqual(closeModal());
        expect(getModal()).toEqual(formModal);
    });

    it('drops a request for a quote the form no longer shows, without a word', async () => {
        const { store, adapter, formModal, getModal, getToasts, getSignRequest, submit } =
            await setup();

        await submit({ signRequest: { ...getSignRequest(), quoteId: 'earlier-quote' } });

        expect(verifyDeviceReady).not.toHaveBeenCalled();
        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([]);
        expect(store.getActions()).toEqual([
            expect.objectContaining({ type: submitStakingStepThunk.pending.type }),
            expect.objectContaining({ type: submitStakingStepThunk.fulfilled.type }),
        ]);
        expect(getModal()).toEqual(formModal);
    });

    it('leaves a signing under way alone when the form is submitted a second time', async () => {
        let endSigning = () => {};
        const signStep = mock<StakingProductAdapter['signStep']>(
            () =>
                new Promise(resolve => {
                    endSigning = () => resolve({ serializedTx: 'signed-stake', details: null });
                }),
        );
        const { store, getStep, getToasts, getSignRequest, submit, answerReview, waitUntil } =
            await setup({ signStep });

        const signRequest = getSignRequest();
        const submitted = submit({ signRequest });

        await waitUntil(() => getStep()?.status === 'signing');
        await submit({ signRequest });

        expect(getToasts()).toEqual([]);
        expect(store.getActions()).not.toContainEqual(closeModal());
        expect(getStep()?.status).toBe('signing');

        endSigning();
        await answerReview(true);
        await submitted;

        expect(signStep).toHaveBeenCalledTimes(1);
    });

    it('leaves the screen alone once the form gave its session up during the signing', async () => {
        let endSigning = (_error: Error) => {};
        const signStep = mock<StakingProductAdapter['signStep']>(
            () =>
                new Promise((_resolve, reject) => {
                    endSigning = reject;
                }),
        );
        const {
            store,
            sessionKey,
            getStep,
            getModal,
            getToasts,
            getSignRequest,
            submit,
            waitUntil,
        } = await setup({ signStep });

        const { sessionId, stepId } = getSignRequest();
        const submitted = submit();

        await waitUntil(() => getStep()?.status === 'signing');

        // The form is closed while the signing is prepared, and the user moves on to another one.
        const step = getStep();
        const attemptId = step?.status === 'signing' ? step.attemptId : '';

        await store.dispatch(
            cancelStakingStepThunk({ sessionKey, attempt: { sessionId, stepId, attemptId } }),
        );
        await store.dispatch(discardStakingSessionThunk({ sessionKey, sessionId }));

        const otherForm = { type: 'unstake', accountKey: ethAccount.key } as const;

        store.dispatch(openModal(otherForm));
        store.clearActions();

        endSigning(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled));
        await submitted;

        expect(getToasts()).toEqual([]);
        expect(store.getActions()).not.toContainEqual(closeModal());
        expect(getModal()).toEqual(otherForm);
    });

    it('signs nothing once the user backed out during the device check, and leaves the form', async () => {
        const endDeviceCheck = holdDeviceCheck();
        const { store, adapter, formModal, getModal, getToasts, getStep, submit, waitUntil } =
            await setup();

        const submitted = submit();

        await waitUntil(() => jest.mocked(verifyDeviceReady).mock.calls.length > 0);
        submitted.abort();
        await endDeviceCheck({ status: 'ready' });

        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getStep()?.status).toBe('composed');
        expect(getToasts()).toEqual([]);
        expect(store.getActions()).not.toContainEqual(closeModal());
        expect(store.getActions()).toContainEqual(removePreserveModal());
        expect(getModal()).toEqual(formModal);
    });

    it('says nothing of a device check that fails after the user backed out', async () => {
        const endDeviceCheck = holdDeviceCheck();
        const { store, adapter, formModal, getModal, getToasts, submit, waitUntil } = await setup();

        const submitted = submit();

        await waitUntil(() => jest.mocked(verifyDeviceReady).mock.calls.length > 0);
        submitted.abort();
        await endDeviceCheck({
            status: 'failed',
            error: { code: 'Device_InvalidState', message: 'Passphrase is incorrect' },
        });

        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([]);
        expect(store.getActions()).not.toContainEqual(closeModal());
        expect(getModal()).toEqual(formModal);
    });

    it('gives the screen back to the form when the device asked for its PIN after the user backed out', async () => {
        const endDeviceCheck = holdDeviceCheck();
        const { adapter, formModal, getModal, getToasts, submit, showDevicePrompt, waitUntil } =
            await setup();

        const submitted = submit();

        await waitUntil(() => jest.mocked(verifyDeviceReady).mock.calls.length > 0);
        submitted.abort();
        showDevicePrompt();
        await endDeviceCheck({ status: 'ready' });

        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([]);
        expect(getModal()).toEqual(formModal);
    });

    it.each<DeviceReadiness>([
        { status: 'cancelled' },
        {
            status: 'failed',
            error: { code: 'Device_Disconnected', message: 'Device disconnected' },
        },
    ])(
        'leaves the screen alone once the form gave its session up during a device check that ends $status',
        async readiness => {
            const endDeviceCheck = holdDeviceCheck();
            const {
                store,
                adapter,
                sessionKey,
                getModal,
                getToasts,
                getSignRequest,
                submit,
                waitUntil,
            } = await setup();

            const { sessionId } = getSignRequest();

            submit();
            await waitUntil(() => jest.mocked(verifyDeviceReady).mock.calls.length > 0);

            // The form is closed while the device is checked, and the user moves on to another one.
            await store.dispatch(discardStakingSessionThunk({ sessionKey, sessionId }));

            const otherForm = { type: 'unstake', accountKey: ethAccount.key } as const;

            store.dispatch(openModal(otherForm));
            store.clearActions();

            await endDeviceCheck(readiness);

            expect(adapter.signStep).not.toHaveBeenCalled();
            expect(getToasts()).toEqual([]);
            expect(store.getActions()).toEqual([
                expect.objectContaining({ type: submitStakingStepThunk.fulfilled.type }),
            ]);
            expect(getModal()).toEqual(otherForm);
        },
    );

    it('leaves the form as it is when the user backed out while the signing was prepared', async () => {
        let endSigning = (_error: Error) => {};
        const signStep = mock<StakingProductAdapter['signStep']>(
            () =>
                new Promise((_resolve, reject) => {
                    endSigning = reject;
                }),
        );
        const {
            store,
            sessionKey,
            formModal,
            getStep,
            getModal,
            getToasts,
            getSignRequest,
            submit,
            waitUntil,
        } = await setup({ signStep });

        const { sessionId, stepId } = getSignRequest();
        const submitted = submit();

        await waitUntil(() => getStep()?.status === 'signing');

        // The user backs out of the confirmation, or edits the form, before the device is asked.
        const step = getStep();
        const attemptId = step?.status === 'signing' ? step.attemptId : '';

        submitted.abort();
        await store.dispatch(
            cancelStakingStepThunk({ sessionKey, attempt: { sessionId, stepId, attemptId } }),
        );
        store.clearActions();

        endSigning(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled));
        await new Promise(resolve => setTimeout(resolve, 0));

        expect(getStep()?.status).toBe('composed');
        expect(getToasts()).toEqual([]);
        expect(store.getActions()).not.toContainEqual(closeModal());
        expect(getModal()).toEqual(formModal);
    });

    it('returns to the stake form in the flow it was submitted from', async () => {
        const { getModal, submit } = await setup({
            account: adaAccount,
            signStep: mock(() =>
                Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.cancelled)),
            ),
        });

        await submit({ stakeFlow: EarnFlow.UpdateProvider });

        expect(getModal()).toEqual({
            type: 'stake',
            flow: EarnFlow.UpdateProvider,
            account: adaAccount,
        });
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

    describe('with a review that went while its push ran', () => {
        // The push as it stands while the backend answers: the test says how it ends.
        const setupPendingPush = async () => {
            let endPush = () => {};
            let failPush = (_error: Error) => {};
            const broadcastStep = mock<StakingProductAdapter['broadcastStep']>(
                () =>
                    new Promise((resolve, reject) => {
                        endPush = () => resolve({ txid: 'tx-stake', pendingTransaction: null });
                        failPush = reject;
                    }),
            );
            const context = await setup({ broadcastStep });
            const { store, getStep, submit, answerReview, waitUntil } = context;

            const submitted = submit();

            await answerReview(true);
            await waitUntil(() => getStep()?.status === 'broadcasting');

            // The device disconnects, which closes a review whose decision is taken.
            store.dispatch(closeModal());

            return {
                ...context,
                broadcastStep,
                submitted,
                endPush: () => endPush(),
                failPush: () => failPush(new StakingAdapterError('backend-unavailable')),
            };
        };

        it('gives up the signature of a failed push and opens no review again', async () => {
            const { broadcastStep, submitted, failPush, getStep, getModal } =
                await setupPendingPush();

            failPush();
            await submitted;

            expect(broadcastStep).toHaveBeenCalledTimes(1);
            expect(getStep()?.status).toBe('composed');
            expect(getModal()).toBeUndefined();
        });

        it('leaves the review of another transaction to send that transaction alone', async () => {
            const { store, broadcastStep, submitted, failPush, getStep, getModal } =
                await setupPendingPush();

            // Another transaction was signed meanwhile and is under review.
            const otherDecision = store.dispatch(
                openDeferredModal(
                    { type: 'review-transaction' },
                    { devicePath: ownerOf(ethAccount).path, cancelWith: false },
                ),
            );
            const otherReview = getModal();

            failPush();
            await submitted;

            expect(getModal()).toBe(otherReview);

            // The user confirms the review on screen, which is the other transaction's.
            if (otherReview?.type !== 'review-transaction') throw new Error('Expected a review');

            otherReview.decision.resolve(true);

            await expect(otherDecision).resolves.toBe(true);
            expect(broadcastStep).toHaveBeenCalledTimes(1);
            expect(getStep()?.status).toBe('composed');
        });

        it('finishes a step that was sent after all, and leaves the screen alone', async () => {
            const { store, sessionKey, submitted, endPush, getModal } = await setupPendingPush();

            const otherForm = { type: 'unstake', accountKey: ethAccount.key } as const;

            store.dispatch(openModal(otherForm));
            store.clearActions();

            endPush();
            await submitted;

            expect(store.getActions()).not.toContainEqual(closeModal());
            expect(getModal()).toEqual(otherForm);
            expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
        });
    });

    it('sees a step submitted from a page through, and leaves its session to the page', async () => {
        const { store, adapter, sessionKey, getModal, submit, answerReview } = await setup({
            account: trxAccount,
        });

        const submitted = submit();

        await answerReview(true);
        await submitted;

        expect(adapter.broadcastStep).toHaveBeenCalledTimes(1);
        expect(getModal()).toBeUndefined();
        // The page shows its summary from the finished session and discards it when it is left.
        expect(selectStakingSession(store.getState(), sessionKey)?.steps).toEqual([
            expect.objectContaining({ status: 'done', txid: 'tx-stake' }),
        ]);
        expect(syncAccountsWithBlockchainThunk).toHaveBeenCalledWith({ symbol: 'trx' });
    });

    it('opens no modal over a page whose signing the product refused, and names the code', async () => {
        const { getModal, getToasts, getStep, submit } = await setup({
            account: trxAccount,
            signStep: mock(() => Promise.reject(new StakingAdapterError('composed-step-stale'))),
        });

        await submit();

        expect(getToasts()).toEqual([
            expect.objectContaining({ type: 'sign-tx-error', error: 'composed-step-stale' }),
        ]);
        expect(getModal()).toBeUndefined();
        expect(getStep()?.status).toBe('composed');
    });

    it('opens no modal over a page when the session check fails', async () => {
        jest.mocked(verifyDeviceReady).mockResolvedValue({
            status: 'failed',
            error: { code: 'Device_InvalidState', message: 'Passphrase is incorrect' },
        });

        const { adapter, getModal, getToasts, submit } = await setup({ account: trxAccount });

        await submit();

        expect(adapter.signStep).not.toHaveBeenCalled();
        expect(getToasts()).toEqual([
            expect.objectContaining({
                type: 'sign-tx-error',
                error: ERRORS.ERROR_CODES.Device_InvalidState,
            }),
        ]);
        expect(getModal()).toBeUndefined();
    });

    it('reviews the signature of a page again after a failed vote report, and leaves the page be once it is declined', async () => {
        const broadcastStep = mock<StakingProductAdapter['broadcastStep']>(() =>
            Promise.reject(new StakingAdapterError('report-failed')),
        );
        const { adapter, getModal, getStep, submit, answerReview, waitUntil } = await setup({
            account: trxAccount,
            broadcastStep,
        });

        const submitted = submit();

        await answerReview(true);
        await waitUntil(() => getStep()?.error?.kind === 'broadcast-failed');
        await answerReview(false);
        await submitted;

        expect(adapter.signStep).toHaveBeenCalledTimes(1);
        expect(broadcastStep).toHaveBeenCalledTimes(1);
        expect(getModal()).toBeUndefined();
        expect(getStep()?.status).toBe('composed');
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
        jest.mocked(verifyDeviceReady).mockReset().mockResolvedValue({ status: 'ready' });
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
    it('checks the device again before it signs anew, and returns to the form if that fails', async () => {
        const signStep = mock<StakingProductAdapter['signStep']>(() =>
            Promise.resolve({ serializedTx: 'signed-stake', details: null }),
        );

        signStep.mockRejectedValueOnce(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired),
        );

        const { store, sessionKey, formModal, getModal, getToasts, submit } = await setup({
            signStep,
        });

        await submit();

        // The device locked itself while the expired review was open, and the PIN is refused.
        jest.mocked(verifyDeviceReady)
            .mockClear()
            .mockResolvedValue({
                status: 'failed',
                error: { code: 'Device_InvalidState', message: 'Invalid device state' },
            });
        store.clearActions();

        await store.dispatch(retryStakingSigningThunk({ sessionKey, feeLevel: 'normal' }));

        expect(verifyDeviceReady).toHaveBeenCalledTimes(1);
        expect(signStep).toHaveBeenCalledTimes(1);
        expect(getToasts()).toEqual([
            expect.objectContaining({
                type: 'sign-tx-error',
                error: ERRORS.ERROR_CODES.Device_InvalidState,
            }),
        ]);
        expect(getModal()).toEqual(formModal);
    });

    it('signs nothing once the review was closed during the device check, and opens no form', async () => {
        const signStep = mock<StakingProductAdapter['signStep']>(() =>
            Promise.resolve({ serializedTx: 'signed-stake', details: null }),
        );

        signStep.mockRejectedValueOnce(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired),
        );

        const { store, sessionKey, getModal, getToasts, getStep, submit, waitUntil } = await setup({
            signStep,
        });

        await submit();

        const endDeviceCheck = holdDeviceCheck();

        jest.mocked(verifyDeviceReady).mockClear();

        const retried = store.dispatch(
            retryStakingSigningThunk({ sessionKey, feeLevel: 'normal' }),
        );

        await waitUntil(() => jest.mocked(verifyDeviceReady).mock.calls.length > 0);

        // The user closes the review right after asking it to try again.
        store.dispatch(closeModal());
        retried.abort();
        store.clearActions();

        await endDeviceCheck({ status: 'ready' });

        expect(signStep).toHaveBeenCalledTimes(1);
        expect(getStep()?.status).toBe('composed');
        expect(getToasts()).toEqual([]);
        expect(getModal()).toBeUndefined();
    });

    it('opens no modal over a page when the device check of a retry fails', async () => {
        const signStep = mock<StakingProductAdapter['signStep']>(() =>
            Promise.resolve({ serializedTx: 'signed-stake', details: null }),
        );

        signStep.mockRejectedValueOnce(
            new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.expired),
        );

        const { store, sessionKey, getModal, submit } = await setup({
            account: trxAccount,
            signStep,
        });

        await submit();

        jest.mocked(verifyDeviceReady).mockResolvedValue({ status: 'cancelled' });

        await store.dispatch(retryStakingSigningThunk({ sessionKey, feeLevel: 'normal' }));

        expect(signStep).toHaveBeenCalledTimes(1);
        expect(getModal()).toBeUndefined();
    });

    it('signs again in place of a signature past its deadline, which it never pushes', async () => {
        const VALIDITY_MS = 24_000;
        const signedAt = Date.now();
        const now = jest.spyOn(Date, 'now').mockReturnValue(signedAt);
        const signStep = mock<StakingProductAdapter['signStep']>(() =>
            Promise.resolve({ serializedTx: 'signed-stake', details: null }),
        );
        const { store, adapter, sessionKey, getStep, getModal, submit, answerReview, waitUntil } =
            await setup({
                account: solAccount,
                composeStep: mock(() =>
                    Promise.resolve(mockComposedStakingStep({ validityMs: VALIDITY_MS })),
                ),
                signStep,
            });

        void submit();
        await waitUntil(() => getModal()?.type === 'review-transaction');

        now.mockReturnValue(signedAt + VALIDITY_MS + 1);

        const retried = store.dispatch(
            retryStakingSigningThunk({ sessionKey, feeLevel: 'normal' }),
        );

        await waitUntil(() => signStep.mock.calls.length === 2);
        await waitUntil(() => getStep()?.status === 'signed');

        expect(store.getActions().map(({ type }) => type)).not.toContain(
            broadcastStakingStepThunk.pending.type,
        );

        await answerReview(true);
        await retried;

        expect(adapter.broadcastStep).toHaveBeenCalledTimes(1);
        expect(selectStakingSession(store.getState(), sessionKey)).toBeNull();
    });
});

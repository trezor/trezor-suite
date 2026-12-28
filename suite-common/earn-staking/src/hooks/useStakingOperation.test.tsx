/**
 * @jest-environment jsdom
 */
import { useLayoutEffect } from 'react';

import { type UnknownAction, combineReducers, createAction } from '@reduxjs/toolkit';

import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { deviceInitialState } from '@suite-common/device';
import {
    type ComposedStakingStep,
    STAKING_SIGNING_ERROR_CODES,
    StakingAdapterError,
    type StakingAmount,
    type StakingPlan,
    type StakingProductAdapter,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingPlan,
    mockStakingPosition,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
    mockStakingStep,
    mockStakingVoteAllocation,
} from '@suite-common/earn-staking-common/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import type { TrezorDevice } from '@suite-common/suite-types';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-common/test-utils';
import {
    blockchainInitialState,
    feesReducer,
    fetchAndUpdateAccountThunk,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsInitialState,
    updateFeeInfoThunk,
    useFetchFeesOnce,
    useRefetchFees,
} from '@suite-common/wallet-core';
import type { Account, FeeInfo, FeesState } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    STAKING_COMPOSE_DEBOUNCE_MS,
    type StakingOperationViewModel,
    type StakingSignOutcome,
    type UseStakingOperationParams,
    useStakingOperation,
} from './useStakingOperation';
import {
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
    mockStakingState,
} from '../../mocks';
import type {
    BroadcastStakingStepThunkDeps,
    BroadcastStakingStepThunkState,
} from '../engine/broadcastStakingStepThunk';
import type { CancelStakingStepThunkState } from '../engine/cancelStakingStepThunk';
import type {
    ComposeStakingStepThunkDeps,
    ComposeStakingStepThunkState,
} from '../engine/composeStakingStepThunk';
import type { PlanStakingOperationThunkState } from '../engine/planStakingOperationThunk';
import {
    type SignStakingStepThunkDeps,
    type SignStakingStepThunkState,
    signStakingStepThunk,
} from '../engine/signStakingStepThunk';
import { stakingActions, stakingReducer } from '../state/stakingReducer';
import { getStakingSessionKey } from '../state/stakingSessionKey';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
    // A test reports the rates the fetch brings with feeInfoLoaded.
    updateFeeInfoThunk: jest.fn(() => () => Promise.resolve()),
    // Tested in wallet-core: here the fetch they start is reported with the fee reducer's actions.
    useFetchFeesOnce: jest.fn(),
    useRefetchFees: jest.fn(),
}));

// The fetch as the fees reducer sees it: the real thunk's lifecycle actions.
const { updateFeeInfoThunk: feeFetch } = jest.requireActual<{
    updateFeeInfoThunk: typeof updateFeeInfoThunk;
}>('@suite-common/wallet-core');
const feeFetchParams = { networkSymbol: asNetworkSymbol('eth') };

type HookState = PlanStakingOperationThunkState &
    ComposeStakingStepThunkState &
    SignStakingStepThunkState &
    BroadcastStakingStepThunkState &
    CancelStakingStepThunkState;
type HookDeps = ComposeStakingStepThunkDeps &
    SignStakingStepThunkDeps &
    BroadcastStakingStepThunkDeps;

const eth = mockStakingProductDescriptor();
// Enough for every mocked quote, so only a test that drops it meets the balance check.
const account = mockWalletAccount({
    symbol: asNetworkSymbol('eth'),
    balance: '10000000000000000000',
    availableBalance: '10000000000000000000',
});
const position = mockStakingPosition();
const oneEth = stakingAmountSchema.parse('1000000000000000000');
const twoEth = stakingAmountSchema.parse('2000000000000000000');
const composed = mockComposedStakingStep();
const sessionKey = getStakingSessionKey({
    accountKey: account.key,
    productId: eth.id,
    operation: 'stake',
});
const selectedDevice = mockSuiteDevice({
    path: '1',
    state: { staticSessionId: account.deviceState },
    connected: true,
    available: true,
});
// The network's rates in wei, as the fees reducer holds them.
const feeInfoWithRate = (feePerUnit: string): FeeInfo => ({
    blockHeight: 21_000_000,
    blockTime: 12,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 1,
    levels: [{ label: 'normal', feePerUnit, feeLimit: '21000', blocks: 3 }],
});
const feesState: FeesState = {
    [account.symbol]: { status: 'loaded', data: feeInfoWithRate('2100000000') },
};
const feeInfoLoaded = createAction<FeeInfo>('test/feeInfoLoaded');
const accountChanged = createAction<Account>('test/accountChanged');

const createDeferred = <TValue,>() => {
    let resolve: (value: TValue) => void = () => {};
    const promise = new Promise<TValue>(resolvePromise => {
        resolve = resolvePromise;
    });

    return { promise, resolve };
};

const planFor = (amount: StakingAmount | null) =>
    mockStakingPlan({ amount, steps: [mockStakingStep({ id: 'stake', kind: 'stake' })] });

// The Tron stake: a freeze that must confirm, then a vote that takes its allocation at compose.
const freezeAndVotePlanFor = (amount: StakingAmount | null) =>
    mockStakingPlan({
        amount,
        steps: [
            mockStakingStep({ id: 'freeze', kind: 'freeze', awaitConfirmation: true }),
            mockStakingStep({ id: 'vote', kind: 'vote' }),
        ],
    });

type RenderParams = Partial<UseStakingOperationParams> & {
    /** The form around the hook; it calls the hook itself. */
    useForm?: (props: UseStakingOperationParams) => StakingOperationViewModel;
    composeStep?: StakingProductAdapter['composeStep'];
    planOperation?: StakingProductAdapter['planOperation'];
    broadcastStep?: StakingProductAdapter['broadcastStep'];
    signStep?: StakingProductAdapter['signStep'];
    device?: TrezorDevice | null;
    fees?: FeesState;
};

const renderOperation = ({
    composeStep = mock(() => Promise.resolve(composed)),
    planOperation = mock(({ amount }) => Promise.resolve(planFor(amount))),
    broadcastStep = mock(() => Promise.resolve({ txid: 'tx-stake', pendingTransaction: null })),
    signStep = mock(() => Promise.resolve({ serializedTx: 'signed-stake', details: null })),
    device = selectedDevice,
    fees = feesState,
    useForm = useStakingOperation,
    ...params
}: RenderParams = {}) => {
    const adapter = mockStakingProductAdapter({
        descriptor: eth,
        getPosition: mock(() => position),
        planOperation,
        composeStep,
        signStep,
        broadcastStep,
    });
    const { services } = createTestCompositionRoot<HookDeps, HookState>({
        services: () => ({
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({
                    get: mock(() => adapter),
                }),
            }),
            queryClient: mockStakingQueryClient(),
            analytics: mockAnalytics<AnalyticsSharedEvents>(),
            getTradedAccountKeys: mockGetTradedAccountKeys(),
        }),
        reducer: {
            earn: combineReducers({ staking: stakingReducer }),
            wallet: combineReducers({
                accounts: (state = [account], action: UnknownAction) =>
                    accountChanged.match(action) ? [action.payload] : state,
                blockchain: (state = blockchainInitialState) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
                transactions: (state = transactionsInitialState) => state,
                settings: (state = initialWalletSettingsState) => state,
                fees: (state = fees, action: UnknownAction) =>
                    feeInfoLoaded.match(action)
                        ? { ...state, [account.symbol]: { status: 'loaded', data: action.payload } }
                        : feesReducer(state, action),
            }),
            device: (state = { ...deviceInitialState, selectedDevice: device ?? undefined }) =>
                state,
            notifications: (state = []) => state,
            tokenDefinitions: (state = {}) => state,
            messageSystem: (state = messageSystemInitialState) => state,
        },
        preloadedState: {
            earn: {
                staking: mockStakingState({
                    descriptors: [eth],
                    positions: { [account.key]: [position] },
                }),
            },
        },
    });
    const rendered = renderHookWithStoreProvider(
        (props: UseStakingOperationParams) => useForm(props),
        {
            services,
            initialProps: {
                accountKey: account.key,
                productId: eth.id,
                operation: 'stake',
                amount: oneEth,
                ...params,
            },
        },
    );

    return { ...rendered, adapter, store: services.store, services };
};

type Rendered = ReturnType<typeof renderOperation>;

const waitForComposed = ({ result }: Rendered) =>
    waitFor(() => {
        expect(result.current.step?.status).toBe('composed');
    });

const settle = () => act(() => jest.advanceTimersByTimeAsync(STAKING_COMPOSE_DEBOUNCE_MS));

const props = (params: Partial<UseStakingOperationParams> = {}): UseStakingOperationParams => ({
    accountKey: account.key,
    productId: eth.id,
    operation: 'stake',
    amount: oneEth,
    ...params,
});

// The freeze signed, pushed and mined, as the engine records it.
// A second form on the same store, as another surface showing the same operation.
const renderAnother = ({ services }: Rendered, params: Partial<UseStakingOperationParams> = {}) =>
    renderHookWithStoreProvider(
        (hookProps: UseStakingOperationParams) => useStakingOperation(hookProps),
        {
            services,
            initialProps: {
                accountKey: account.key,
                productId: eth.id,
                operation: 'stake',
                amount: oneEth,
                ...params,
            },
        },
    );

const freezeAttempt = { sessionKey, stepId: 'freeze', attemptId: 'freeze-attempt' };

// The freeze signed, as the engine records it.
const signFreeze = (store: Rendered['store']) =>
    act(() => {
        [
            stakingActions.stepSigning({
                ...freezeAttempt,
                feeLevel: 'normal',
                signingStartedAt: 1,
            }),
            stakingActions.stepSigned({
                ...freezeAttempt,
                signed: { serializedTx: 'signed-freeze', details: null },
            }),
        ].forEach(action => store.dispatch(action));
    });

// The signed freeze pushed and mined.
const mineFreeze = (store: Rendered['store']) =>
    act(() => {
        [
            stakingActions.stepBroadcasting(freezeAttempt),
            stakingActions.stepBroadcast({ ...freezeAttempt, txid: 'tx-freeze' }),
            stakingActions.stepConfirmed({ sessionKey, stepId: 'freeze', txid: 'tx-freeze' }),
        ].forEach(action => store.dispatch(action));
    });

const confirmFreeze = async (store: Rendered['store']) => {
    await signFreeze(store);
    await mineFreeze(store);
};

describe('useStakingOperation', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.mocked(fetchAndUpdateAccountThunk).mockClear();
        jest.mocked(updateFeeInfoThunk).mockClear();
        jest.mocked(useFetchFeesOnce).mockClear();
        jest.mocked(useRefetchFees).mockClear();
    });

    afterEach(() => {
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('plans and composes the operation and exposes the composed step', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const { result, adapter } = rendered;

        expect(result.current.sessionKey).toBe(sessionKey);
        expect(result.current.session?.plan.amount).toBe(oneEth);
        expect(result.current.step).toMatchObject({ id: 'stake', status: 'composed', composed });
        expect(result.current.composedLevels?.normal).toMatchObject({
            type: 'final',
            fee: '462000000000000',
        });
        expect(result.current.isComposing).toBe(false);
        expect(result.current.error).toBeNull();
        expect(adapter.planOperation).toHaveBeenCalledWith(
            expect.objectContaining({ operation: 'stake', amount: oneEth, options: {} }),
        );
        expect(adapter.composeStep).toHaveBeenCalledWith(
            expect.objectContaining({ customFee: null, stepOptions: {} }),
        );
    });

    it('passes the custom fee and the step options to the compose', async () => {
        const customFee = { feePerUnit: '25', feeLimit: '220000' };
        const stepOptions = { votes: mockStakingVoteAllocation({ TLuganodes: '3000000' }) };
        const rendered = renderOperation({ customFee, stepOptions });

        await waitForComposed(rendered);

        expect(rendered.adapter.composeStep).toHaveBeenCalledWith(
            expect.objectContaining({ customFee, stepOptions }),
        );
        expect(rendered.result.current.step).toMatchObject({ stepOptions });
    });

    it.each([
        { name: 'disabled', params: { enabled: false } },
        { name: 'without a product', params: { productId: null } },
    ])('plans nothing while $name', async ({ params }) => {
        const { result, adapter } = renderOperation(params);

        await settle();

        expect(adapter.planOperation).not.toHaveBeenCalled();
        expect(result.current.session).toBeNull();
        expect(result.current.step).toBeNull();
        expect(result.current.composedLevels).toBeNull();
    });

    it('replans once a changed amount settles, replacing the session', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const { result, rerender, adapter } = rendered;
        const firstSessionId = result.current.session?.id;

        rerender({
            accountKey: account.key,
            productId: eth.id,
            operation: 'stake',
            amount: twoEth,
        });

        expect(adapter.planOperation).toHaveBeenCalledTimes(1);

        await settle();
        await waitFor(() => {
            expect(result.current.session?.plan.amount).toBe(twoEth);
        });
        await waitForComposed(rendered);

        expect(adapter.planOperation).toHaveBeenCalledTimes(2);
        expect(result.current.session?.id).not.toBe(firstSessionId);
    });

    it('does not replan when the options are rebuilt with the same values', async () => {
        const rendered = renderOperation({ options: { resource: 'energy' } });

        await waitForComposed(rendered);

        rendered.rerender({
            accountKey: account.key,
            productId: eth.id,
            operation: 'stake',
            amount: oneEth,
            options: { resource: 'energy' },
        });
        await settle();

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
    });

    it('signs, cancels, signs again, broadcasts and discards through the engine', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const { result, adapter, store } = rendered;

        const signed = await act(() => result.current.sign('normal'));

        expect(signed).toEqual({
            success: true,
            signed: { serializedTx: 'signed-stake', details: null },
            attempt: {
                sessionId: result.current.session?.id,
                stepId: 'stake',
                attemptId: expect.any(String),
            },
        });
        expect(result.current.step?.status).toBe('signed');

        act(() => result.current.cancel());
        await waitFor(() => {
            expect(result.current.step?.status).toBe('composed');
        });
        expect(adapter.planOperation).toHaveBeenCalledTimes(1);

        const signedAgain = await act(() => result.current.sign('normal'));

        if (!signedAgain.success) throw new Error('Expected the step to sign again');

        expect(await act(() => result.current.broadcast(signedAgain.attempt))).toEqual({
            success: true,
            txid: 'tx-stake',
        });
        expect(result.current.step).toBeNull();
        expect(result.current.session?.steps[0]).toMatchObject({
            status: 'done',
            txid: 'tx-stake',
        });

        act(() => result.current.discard());

        expect(store.getState().earn.staking.sessions[sessionKey]).toBeUndefined();
        expect(result.current.session).toBeNull();
    });

    it('exposes the sign request of the composed quote, which the sign thunk signs', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const { result, store } = rendered;
        const { signRequest, session, step } = result.current;

        if (signRequest === null || step?.status !== 'composed') {
            throw new Error('Expected a composed step with a sign request');
        }

        expect(signRequest).toEqual({
            sessionKey,
            sessionId: session?.id,
            stepId: 'stake',
            quoteId: step.quoteId,
        });

        await act(() =>
            store.dispatch(signStakingStepThunk({ ...signRequest, feeLevel: 'normal' })),
        );

        expect(result.current.step?.status).toBe('signed');
        expect(result.current.signRequest).toBeNull();
    });

    it('exposes no sign request while the inputs wait for their quote or the form is disabled', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const oneEthRequest = rendered.result.current.signRequest;

        rendered.rerender(props({ amount: twoEth }));

        expect(rendered.result.current.signRequest).toBeNull();

        await settle();
        await waitForComposed(rendered);

        expect(rendered.result.current.signRequest).toMatchObject({ stepId: 'stake' });
        expect(rendered.result.current.signRequest?.sessionId).not.toBe(oneEthRequest?.sessionId);

        rendered.rerender(props({ amount: twoEth, enabled: false }));

        expect(rendered.result.current.signRequest).toBeNull();
    });

    it('exposes no sign request for a step whose compose failed', async () => {
        const rendered = renderOperation({
            composeStep: mock(() => Promise.reject(new StakingAdapterError('fee-estimate-failed'))),
        });

        await waitFor(() => {
            expect(rendered.result.current.error?.kind).toBe('compose-failed');
        });

        expect(rendered.result.current.signRequest).toBeNull();
    });

    it('keeps a compose failure on the step and composes again on retryPreparation', async () => {
        let composes = 0;
        const rendered = renderOperation({
            composeStep: mock(() => {
                composes += 1;

                return composes === 1
                    ? Promise.reject(new StakingAdapterError('fee-estimate-failed'))
                    : Promise.resolve(composed);
            }),
        });
        const { result } = rendered;

        await waitFor(() => {
            expect(result.current.error).toEqual({
                kind: 'compose-failed',
                rejection: null,
                code: 'fee-estimate-failed',
            });
        });
        expect(result.current.step?.status).toBe('pending');
        expect(result.current.isComposing).toBe(false);
        expect(result.current.composedLevels).toBeNull();

        act(() => result.current.retryPreparation());

        expect(result.current.isComposing).toBe(true);
        expect(result.current.error).toBeNull();

        await waitForComposed(rendered);

        expect(result.current.error).toBeNull();
    });

    it('composes again on a custom fee change without planning again', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const customFee = { feePerUnit: '25', feeLimit: '220000' };

        rendered.rerender(props({ customFee }));

        expect(rendered.result.current.isComposing).toBe(true);

        await settle();
        await waitFor(() => {
            expect(rendered.result.current.isComposing).toBe(false);
        });

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(2);
        expect(rendered.adapter.composeStep).toHaveBeenLastCalledWith(
            expect.objectContaining({ customFee }),
        );
    });

    it('composes the next step once the first is done, and keeps the done step', async () => {
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => Promise.resolve(freezeAndVotePlanFor(amount))),
        });

        await waitForComposed(rendered);
        await confirmFreeze(rendered.store);

        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({ id: 'vote', status: 'composed' });
        });

        const votes = mockStakingVoteAllocation({ TLuganodes: '3000000' });

        rendered.rerender(props({ stepOptions: { votes } }));
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({ stepOptions: { votes } });
        });

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
        expect(rendered.adapter.composeStep).toHaveBeenLastCalledWith(
            expect.objectContaining({ step: expect.objectContaining({ id: 'vote' }) }),
        );
        expect(rendered.result.current.session?.steps[0]).toMatchObject({
            id: 'freeze',
            status: 'done',
            txid: 'tx-freeze',
        });
    });

    it('hides the composed step and refuses to sign while a changed amount waits', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        rendered.rerender(props({ amount: twoEth }));

        const { result, adapter } = rendered;

        expect(result.current.session).toBeNull();
        expect(result.current.step).toBeNull();
        expect(result.current.composedLevels).toBeNull();
        expect(result.current.isComposing).toBe(true);
        expect(await act(() => result.current.sign('normal'))).toEqual({
            success: false,
            rejection: 'step-not-ready',
        });
        expect(adapter.signStep).not.toHaveBeenCalled();
    });

    it('reports a plan failure with the product code and plans again on retry', async () => {
        let plans = 0;
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => {
                plans += 1;

                return plans === 2
                    ? Promise.reject(new StakingAdapterError('amount-below-minimum'))
                    : Promise.resolve(planFor(amount));
            }),
        });

        await waitForComposed(rendered);

        const { result, rerender } = rendered;

        rerender(props({ amount: twoEth }));
        await settle();
        await waitFor(() => {
            expect(result.current.error).toEqual({
                kind: 'plan-failed',
                rejection: null,
                code: 'amount-below-minimum',
            });
        });

        expect(result.current.step).toBeNull();
        expect(result.current.isComposing).toBe(false);

        act(() => result.current.retryPreparation());

        await waitForComposed(rendered);

        expect(result.current.session?.plan.amount).toBe(twoEth);
        expect(result.current.error).toBeNull();
    });

    it('hides the composed step while disabled', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        rendered.rerender(props({ enabled: false }));

        expect(rendered.result.current.step).toBeNull();
        expect(rendered.result.current.composedLevels).toBeNull();
        expect(rendered.result.current.isComposing).toBe(false);
    });

    it('plans once, after the debounce, when it is enabled with new inputs', async () => {
        const rendered = renderOperation({ enabled: false, amount: null });

        rendered.rerender(props({ enabled: true, amount: oneEth }));

        expect(rendered.adapter.planOperation).not.toHaveBeenCalled();

        await settle();
        await waitForComposed(rendered);
        await settle();

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
    });

    it('keeps a signed step shown, and plans nothing, while the inputs change', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);
        await act(() => rendered.result.current.sign('normal'));

        rendered.rerender(props({ amount: twoEth }));
        await settle();

        expect(rendered.result.current.step?.status).toBe('signed');
        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
    });

    it('keeps the amount the user returned to when the plan they left resolves late', async () => {
        const lateTwoEthPlan = createDeferred<StakingPlan>();
        const rendered = renderOperation({
            planOperation: mock(({ amount }) =>
                amount === twoEth ? lateTwoEthPlan.promise : Promise.resolve(planFor(amount)),
            ),
        });

        await waitForComposed(rendered);

        rendered.rerender(props({ amount: twoEth }));
        await settle();
        rendered.rerender(props({ amount: oneEth }));
        await settle();
        await act(async () => {
            lateTwoEthPlan.resolve(planFor(twoEth));
            await Promise.resolve();
        });
        await settle();
        await waitForComposed(rendered);

        expect(rendered.result.current.session?.plan.amount).toBe(oneEth);
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
        expect(rendered.adapter.signStep).toHaveBeenCalledWith(
            expect.objectContaining({ plan: expect.objectContaining({ amount: oneEth }) }),
        );
    });

    it('starts no session from a plan that resolves after a discard', async () => {
        const lateTwoEthPlan = createDeferred<StakingPlan>();
        const rendered = renderOperation({
            planOperation: mock(({ amount }) =>
                amount === twoEth ? lateTwoEthPlan.promise : Promise.resolve(planFor(amount)),
            ),
        });

        await waitForComposed(rendered);

        rendered.rerender(props({ amount: twoEth }));
        await settle();
        act(() => rendered.result.current.discard());
        await act(async () => {
            lateTwoEthPlan.resolve(planFor(twoEth));
            await Promise.resolve();
        });
        await settle();

        expect(rendered.store.getState().earn.staking.sessions[sessionKey]).toBeUndefined();
        expect(rendered.result.current.session).toBeNull();
        expect(rendered.result.current.isComposing).toBe(false);
    });

    it('starts no session from a plan that resolves after the hook unmounted', async () => {
        const lateTwoEthPlan = createDeferred<StakingPlan>();
        const rendered = renderOperation({
            planOperation: mock(({ amount }) =>
                amount === twoEth ? lateTwoEthPlan.promise : Promise.resolve(planFor(amount)),
            ),
        });

        await waitForComposed(rendered);

        rendered.rerender(props({ amount: twoEth }));
        await settle();
        rendered.unmount();
        await act(async () => {
            lateTwoEthPlan.resolve(planFor(twoEth));
            await Promise.resolve();
        });

        expect(rendered.store.getState().earn.staking.sessions[sessionKey]?.plan.amount).toBe(
            oneEth,
        );
    });

    it('signs nothing from a sign kept from before an edit still in its debounce', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const signOneEth = rendered.result.current.sign;

        rendered.rerender(props({ amount: twoEth }));

        expect(await act(() => signOneEth('normal'))).toEqual({
            success: false,
            rejection: 'attempt-superseded',
        });
        expect(await act(() => rendered.result.current.sign('normal'))).toEqual({
            success: false,
            rejection: 'step-not-ready',
        });
        expect(rendered.adapter.signStep).not.toHaveBeenCalled();
    });

    it('signs nothing from a sign kept from before the custom fee was cleared', async () => {
        const rendered = renderOperation({ customFee: { feePerUnit: '25' } });

        await waitForComposed(rendered);

        const signTwentyFive = rendered.result.current.sign;

        rendered.rerender(props({ customFee: { feePerUnit: '' } }));
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.error).toMatchObject({
                rejection: 'invalid-custom-fee',
            });
        });

        expect(await act(() => signTwentyFive('normal'))).toEqual({
            success: false,
            rejection: 'attempt-superseded',
        });
        expect(rendered.adapter.signStep).not.toHaveBeenCalled();
    });

    it.each([
        {
            name: 'disabled',
            leave: (rendered: Rendered) => rendered.rerender(props({ enabled: false })),
        },
        { name: 'closed', leave: (rendered: Rendered) => rendered.unmount() },
    ])('signs nothing from a sign kept from before the form was $name', async ({ leave }) => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const signKept = rendered.result.current.sign;

        leave(rendered);

        expect(await act(() => signKept('normal'))).toEqual({
            success: false,
            rejection: 'attempt-superseded',
        });
        expect(rendered.adapter.signStep).not.toHaveBeenCalled();
    });

    it('signs nothing from a sign kept from before an edit, called in a layout effect of its commit', async () => {
        let keptSign: StakingOperationViewModel['sign'] | null = null;
        const outcomes: Promise<StakingSignOutcome>[] = [];
        // Declared before the hook, so it runs before every effect the hook declares.
        const useForm = (formProps: UseStakingOperationParams) => {
            useLayoutEffect(() => {
                if (formProps.amount === twoEth && keptSign !== null) {
                    outcomes.push(keptSign('normal'));
                }
            }, [formProps.amount]);

            return useStakingOperation(formProps);
        };
        const rendered = renderOperation({ useForm });

        await waitForComposed(rendered);

        keptSign = rendered.result.current.sign;
        rendered.rerender(props({ amount: twoEth }));

        expect(outcomes).toHaveLength(1);
        expect(await act(() => outcomes[0])).toEqual({
            success: false,
            rejection: 'attempt-superseded',
        });
        expect(rendered.adapter.signStep).not.toHaveBeenCalled();
    });

    it('signs nothing from a sign kept from a draft the form left and came back to', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const signFirstDraft = rendered.result.current.sign;

        rendered.rerender(props({ amount: twoEth }));
        rendered.rerender(props({ amount: oneEth }));

        expect(await act(() => signFirstDraft('normal'))).toEqual({
            success: false,
            rejection: 'attempt-superseded',
        });
        expect(rendered.adapter.signStep).not.toHaveBeenCalled();
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
    });

    it('leaves the next draft be when a discard kept from an older one runs', async () => {
        const twoEthPlan = createDeferred<StakingPlan>();
        const rendered = renderOperation({
            planOperation: mock(({ amount }) =>
                amount === twoEth ? twoEthPlan.promise : Promise.resolve(planFor(amount)),
            ),
        });

        await waitForComposed(rendered);

        const discardOneEth = rendered.result.current.discard;

        rendered.rerender(props({ amount: twoEth }));
        await settle();

        act(() => discardOneEth());
        await act(async () => {
            twoEthPlan.resolve(planFor(twoEth));
            await Promise.resolve();
        });
        await act(() => jest.advanceTimersByTimeAsync(5_000));
        await waitForComposed(rendered);

        expect(rendered.result.current.isComposing).toBe(false);
        expect(rendered.result.current.session?.plan.amount).toBe(twoEth);
        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(2);
    });

    it('leaves a draft back on the same amount be when a discard kept from the first runs', async () => {
        const nextOneEthPlan = createDeferred<StakingPlan>();
        const planOperation = mock<StakingProductAdapter['planOperation']>(({ amount }) =>
            Promise.resolve(planFor(amount)),
        );
        const rendered = renderOperation({ planOperation });

        await waitForComposed(rendered);

        const discardFirstDraft = rendered.result.current.discard;

        rendered.rerender(props({ amount: twoEth }));
        await settle();
        await waitForComposed(rendered);
        expect(rendered.result.current.session?.plan.amount).toBe(twoEth);

        planOperation.mockImplementationOnce(() => nextOneEthPlan.promise);
        rendered.rerender(props({ amount: oneEth }));
        await settle();
        expect(planOperation).toHaveBeenCalledTimes(3);

        act(() => discardFirstDraft());
        await act(async () => {
            nextOneEthPlan.resolve(planFor(oneEth));
            await Promise.resolve();
        });
        await waitForComposed(rendered);

        expect(rendered.result.current.session?.plan.amount).toBe(oneEth);
        expect(rendered.result.current.error).toBeNull();
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
    });

    it('keeps the quote of a new custom fee when a discard kept from the previous one runs', async () => {
        const rendered = renderOperation({ customFee: { feePerUnit: '25' } });

        await waitForComposed(rendered);

        const discardTwentyFive = rendered.result.current.discard;

        rendered.rerender(props({ customFee: { feePerUnit: '42' } }));
        await settle();
        await waitFor(() => {
            expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(2);
        });
        await waitForComposed(rendered);

        const fortyTwoSession = rendered.result.current.session;

        act(() => discardTwentyFive());
        await settle();

        expect(rendered.result.current.session).toBe(fortyTwoSession);
        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(2);
        expect(rendered.adapter.composeStep).toHaveBeenLastCalledWith(
            expect.objectContaining({ customFee: { feePerUnit: '42' } }),
        );
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
    });

    it('discards the last draft from a discard called once the form closed', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const { discard } = rendered.result.current;

        rendered.unmount();
        await act(async () => {
            discard();
            await Promise.resolve();
        });

        expect(rendered.store.getState().earn.staking.sessions[sessionKey]).toBeUndefined();
    });

    it('refuses to sign the previous custom fee after a rejected custom fee edit', async () => {
        const rendered = renderOperation({ customFee: { feePerUnit: '25' } });

        await waitForComposed(rendered);

        rendered.rerender(props({ customFee: { feePerUnit: '' } }));
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.error).toEqual({
                kind: 'compose-failed',
                rejection: 'invalid-custom-fee',
                code: null,
            });
        });

        expect(await act(() => rendered.result.current.sign('normal'))).toEqual({
            success: false,
            rejection: 'step-not-ready',
        });
        expect(rendered.adapter.signStep).not.toHaveBeenCalled();
    });

    it('refuses a confirmation of a signing another one replaced', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const first = await act(() => rendered.result.current.sign('normal'));

        if (!first.success) throw new Error('Expected the first signing to succeed');

        act(() => rendered.result.current.cancel());
        rendered.rerender(props({ amount: twoEth }));
        await settle();
        await waitForComposed(rendered);
        await act(() => rendered.result.current.sign('normal'));

        expect(await act(() => rendered.result.current.broadcast(first.attempt))).toEqual({
            success: false,
            rejection: 'attempt-superseded',
        });
        expect(rendered.adapter.broadcastStep).not.toHaveBeenCalled();
        expect(rendered.result.current.step?.status).toBe('signed');
    });

    it('returns the rejection of a signing the surface can act on', async () => {
        const rendered = renderOperation({ device: null });

        await waitForComposed(rendered);

        expect(await act(() => rendered.result.current.sign('normal'))).toEqual({
            success: false,
            rejection: 'device-not-selected',
        });
    });

    it('broadcasts the same signed attempt again after a failed push', async () => {
        let pushes = 0;
        const rendered = renderOperation({
            broadcastStep: mock(() => {
                pushes += 1;

                return pushes === 1
                    ? Promise.reject(new StakingAdapterError('push-timeout'))
                    : Promise.resolve({ txid: 'tx-stake', pendingTransaction: null });
            }),
        });

        await waitForComposed(rendered);

        const signed = await act(() => rendered.result.current.sign('normal'));

        if (!signed.success) throw new Error('Expected the step to sign');

        expect(await act(() => rendered.result.current.broadcast(signed.attempt))).toEqual({
            success: false,
            rejection: 'adapter-failed',
        });
        expect(rendered.result.current.error).toEqual({
            kind: 'broadcast-failed',
            rejection: null,
            code: 'push-timeout',
        });
        expect(await act(() => rendered.result.current.broadcast(signed.attempt))).toEqual({
            success: true,
            txid: 'tx-stake',
        });
        expect(rendered.adapter.broadcastStep).toHaveBeenCalledTimes(2);
    });

    it('waits for live rates over preloaded ones and composes once they arrive', async () => {
        const rendered = renderOperation({
            fees: {
                [account.symbol]: { status: 'preloaded', data: feeInfoWithRate('1000000000') },
            },
        });

        await settle();

        expect(rendered.adapter.composeStep).not.toHaveBeenCalled();
        expect(rendered.result.current.isComposing).toBe(true);

        act(() => {
            rendered.store.dispatch(feeInfoLoaded(feeInfoWithRate('2100000000')));
        });
        await waitForComposed(rendered);

        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(1);
        expect(rendered.adapter.composeStep).toHaveBeenCalledWith(
            expect.objectContaining({
                feeInfo: expect.objectContaining({
                    levels: [expect.objectContaining({ feePerUnit: '2.1' })],
                }),
            }),
        );
    });

    it('composes once on the preloaded rates when the fee backend fails, and stays signable', async () => {
        const rendered = renderOperation({
            fees: {
                [account.symbol]: { status: 'preloaded', data: feeInfoWithRate('1000000000') },
            },
        });

        act(() => {
            rendered.store.dispatch(feeFetch.pending('fetch', feeFetchParams));
        });
        await settle();
        act(() => {
            rendered.store.dispatch(
                feeFetch.rejected(new Error('backend down'), 'fetch', feeFetchParams),
            );
        });
        await waitForComposed(rendered);
        await settle();
        await settle();

        expect(updateFeeInfoThunk).not.toHaveBeenCalled();
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(1);
        expect(rendered.result.current.isComposing).toBe(false);
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
    });

    it('fetches and refreshes the rates while the form is enabled, a refresh leaving the step be', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const enabledFees = { networkSymbol: account.symbol, isDisabled: false };

        expect(useFetchFeesOnce).toHaveBeenLastCalledWith(enabledFees);
        expect(useRefetchFees).toHaveBeenLastCalledWith(enabledFees);

        act(() => {
            rendered.store.dispatch(feeFetch.pending('refresh', feeFetchParams));
        });
        await settle();

        expect(rendered.result.current.isComposing).toBe(false);
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(1);

        rendered.rerender(props({ enabled: false }));

        const disabledFees = { networkSymbol: account.symbol, isDisabled: true };

        expect(useFetchFeesOnce).toHaveBeenLastCalledWith(disabledFees);
        expect(useRefetchFees).toHaveBeenLastCalledWith(disabledFees);
    });

    it('composes again on new rates, but keeps a signed step on its quote', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        act(() => {
            rendered.store.dispatch(feeInfoLoaded(feeInfoWithRate('5300000000')));
        });
        await waitFor(() => {
            expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(2);
        });
        expect(rendered.adapter.composeStep).toHaveBeenLastCalledWith(
            expect.objectContaining({
                feeInfo: expect.objectContaining({
                    levels: [expect.objectContaining({ feePerUnit: '5.3' })],
                }),
            }),
        );

        await waitFor(() => {
            expect(rendered.result.current.isComposing).toBe(false);
        });
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
        act(() => {
            rendered.store.dispatch(feeInfoLoaded(feeInfoWithRate('7000000000')));
        });
        await settle();

        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(2);
        expect(rendered.result.current.step?.status).toBe('signed');
    });

    it('lets another form take over the session without planning back over it', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const other = renderAnother(rendered, { amount: twoEth });

        await settle();
        await waitFor(() => {
            expect(other.result.current.step?.status).toBe('composed');
        });
        await settle();

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(2);
        expect(rendered.result.current.session).toBeNull();
        expect(rendered.result.current.isComposing).toBe(false);
        expect(rendered.result.current.error).toEqual({
            kind: 'plan-failed',
            rejection: 'session-replaced',
            code: null,
        });
        expect(await act(() => rendered.result.current.sign('normal'))).toEqual({
            success: false,
            rejection: 'step-not-ready',
        });

        act(() => rendered.result.current.discard());

        expect(rendered.store.getState().earn.staking.sessions[sessionKey]?.plan.amount).toBe(
            twoEth,
        );
    });

    it('signs nothing from a sign kept from a quote the rates replaced', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const signOlderQuote = rendered.result.current.sign;

        act(() => {
            rendered.store.dispatch(feeInfoLoaded(feeInfoWithRate('5300000000')));
        });
        await waitFor(() => {
            expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(2);
        });
        await waitFor(() => {
            expect(rendered.result.current.isComposing).toBe(false);
        });

        expect(await act(() => signOlderQuote('normal'))).toEqual({
            success: false,
            rejection: 'attempt-superseded',
        });
        expect(rendered.adapter.signStep).not.toHaveBeenCalled();
        expect(rendered.result.current.step?.status).toBe('composed');
    });

    it('signs nothing from a sign kept from the freeze once the vote is current', async () => {
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => Promise.resolve(freezeAndVotePlanFor(amount))),
        });

        await waitForComposed(rendered);

        const signFreezeLater = rendered.result.current.sign;

        await confirmFreeze(rendered.store);
        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({ id: 'vote', status: 'composed' });
        });

        expect(await act(() => signFreezeLater('normal'))).toEqual({
            success: false,
            rejection: 'attempt-superseded',
        });
        expect(rendered.adapter.signStep).not.toHaveBeenCalled();
        expect(rendered.result.current.step).toMatchObject({ id: 'vote', status: 'composed' });
    });

    it('leaves the signature of the form that replaced its session when cancelled', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const other = renderAnother(rendered, { amount: twoEth });

        await settle();
        await waitFor(() => {
            expect(other.result.current.step?.status).toBe('composed');
        });
        await settle();

        expect((await act(() => other.result.current.sign('normal'))).success).toBe(true);

        act(() => rendered.result.current.cancel());

        expect(other.result.current.step?.status).toBe('signed');
    });

    it('leaves a newer signature be when a cancel kept from an older one runs', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);
        await act(() => rendered.result.current.sign('normal'));

        const cancelOlderSigning = rendered.result.current.cancel;

        act(() => rendered.result.current.cancel());
        await waitForComposed(rendered);

        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);

        act(() => cancelOlderSigning());

        expect(rendered.result.current.step?.status).toBe('signed');
        expect(rendered.adapter.signStep).toHaveBeenCalledTimes(2);
    });

    it('signs only the custom fee the form returned to, not one composed on the way', async () => {
        const heldComposes: Array<() => void> = [];
        const rendered = renderOperation({
            customFee: { feePerUnit: '25' },
            composeStep: mock<StakingProductAdapter['composeStep']>(({ customFee }) => {
                const composedForFee = mockComposedStakingStep({
                    unsignedTx: { fee: customFee?.feePerUnit },
                });

                if (customFee?.feePerUnit !== '42') return Promise.resolve(composedForFee);

                return new Promise<ComposedStakingStep>(resolve => {
                    heldComposes.push(() => resolve(composedForFee));
                });
            }),
        });

        await waitForComposed(rendered);

        rendered.rerender(props({ customFee: { feePerUnit: '42' } }));
        await settle();
        rendered.rerender(props({ customFee: { feePerUnit: '25' } }));
        await act(async () => {
            heldComposes.forEach(release => release());
            await Promise.resolve();
        });
        await settle();

        // The form left the 42 compose when it returned to 25, so its result never lands.
        expect(rendered.result.current.isComposing).toBe(false);
        expect(rendered.result.current.step).toMatchObject({
            status: 'composed',
            composed: { unsignedTx: { fee: '25' } },
        });
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(2);

        await act(() => rendered.result.current.sign('normal'));

        expect(rendered.adapter.signStep).toHaveBeenCalledWith(
            expect.objectContaining({
                composedStep: expect.objectContaining({ unsignedTx: { fee: '25' } }),
            }),
        );
    });

    it('composes a quote that failed again once the form returns to it', async () => {
        let hasFailed = false;
        const rendered = renderOperation({
            customFee: { feePerUnit: '25' },
            composeStep: mock<StakingProductAdapter['composeStep']>(({ customFee }) => {
                if (customFee?.feePerUnit === '25' && !hasFailed) {
                    hasFailed = true;

                    return Promise.reject(new StakingAdapterError('estimate-failed'));
                }

                return Promise.resolve(
                    mockComposedStakingStep({ unsignedTx: { fee: customFee?.feePerUnit } }),
                );
            }),
        });

        await waitFor(() => {
            expect(rendered.result.current.error).toMatchObject({ kind: 'compose-failed' });
        });

        rendered.rerender(props({ customFee: { feePerUnit: '42' } }));
        await settle();
        await waitForComposed(rendered);

        rendered.rerender(props({ customFee: { feePerUnit: '25' } }));
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({
                status: 'composed',
                composed: { unsignedTx: { fee: '25' } },
            });
        });

        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(3);
        expect(rendered.result.current.error).toBeNull();
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
    });

    it('keeps the vote the form returned to when a compose it left finishes after it closed', async () => {
        const heldComposes: Array<() => void> = [];
        const threeVotes = mockStakingVoteAllocation({ TLuganodes: '3000000' });
        const fourVotes = mockStakingVoteAllocation({ TLuganodes: '4000000' });
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => Promise.resolve(freezeAndVotePlanFor(amount))),
            composeStep: mock<StakingProductAdapter['composeStep']>(({ stepOptions }) => {
                // The engine parses the options, so they arrive as an equal copy.
                if (JSON.stringify(stepOptions.votes) !== JSON.stringify(fourVotes)) {
                    return Promise.resolve(composed);
                }

                return new Promise<ComposedStakingStep>(resolve => {
                    heldComposes.push(() => resolve(composed));
                });
            }),
        });

        await waitForComposed(rendered);
        await confirmFreeze(rendered.store);
        rendered.rerender(props({ stepOptions: { votes: threeVotes } }));
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({
                id: 'vote',
                stepOptions: { votes: threeVotes },
            });
        });

        rendered.rerender(props({ stepOptions: { votes: fourVotes } }));
        await settle();
        rendered.rerender(props({ stepOptions: { votes: threeVotes } }));
        await settle();

        expect(rendered.result.current.isComposing).toBe(false);

        rendered.unmount();
        await act(async () => {
            heldComposes.forEach(release => release());
            await Promise.resolve();
        });

        const reopened = renderAnother(rendered);

        await settle();

        expect(reopened.result.current.step).toMatchObject({
            id: 'vote',
            status: 'composed',
            stepOptions: { votes: threeVotes },
        });
    });

    it('leaves the quote of another form with other inputs until it retries', async () => {
        const rendered = renderOperation({
            customFee: { feePerUnit: '25' },
            composeStep: mock<StakingProductAdapter['composeStep']>(({ customFee }) =>
                Promise.resolve(
                    mockComposedStakingStep({ unsignedTx: { fee: customFee?.feePerUnit } }),
                ),
            ),
        });

        await waitForComposed(rendered);
        await act(() => rendered.result.current.sign('normal'));

        const other = renderAnother(rendered, { customFee: { feePerUnit: '42' } });

        act(() => rendered.result.current.cancel());

        for (let tick = 0; tick < 5; tick++) {
            await settle();
        }

        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(2);
        expect(other.result.current.step).toMatchObject({
            composed: { unsignedTx: { fee: '42' } },
        });
        expect(rendered.result.current.isComposing).toBe(false);
        expect(rendered.result.current.error).toEqual({
            kind: 'compose-failed',
            rejection: 'attempt-superseded',
            code: null,
        });
        expect(await act(() => rendered.result.current.sign('normal'))).toEqual({
            success: false,
            rejection: 'step-not-ready',
        });

        act(() => rendered.result.current.retryPreparation());

        for (let tick = 0; tick < 5; tick++) {
            await settle();
        }

        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(3);
        expect(rendered.result.current.step).toMatchObject({
            composed: { unsignedTx: { fee: '25' } },
        });
        expect(other.result.current.error).toMatchObject({ rejection: 'attempt-superseded' });
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
    });

    it('keeps the saved votes of a resumed vote through a failed refresh', async () => {
        const votes = mockStakingVoteAllocation({ TLuganodes: '3000000' });
        let shouldFail = false;
        const composeStep = mock<StakingProductAdapter['composeStep']>(() => {
            if (!shouldFail) return Promise.resolve(composed);

            shouldFail = false;

            return Promise.reject(new StakingAdapterError('estimate-failed'));
        });
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => Promise.resolve(freezeAndVotePlanFor(amount))),
            composeStep,
        });

        await waitForComposed(rendered);
        await confirmFreeze(rendered.store);
        rendered.rerender(props({ stepOptions: { votes } }));
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({
                id: 'vote',
                status: 'composed',
                stepOptions: { votes },
            });
        });

        rendered.unmount();

        const resumed = renderAnother(rendered);
        const callsBeforeRefresh = composeStep.mock.calls.length;

        await settle();
        shouldFail = true;
        act(() => {
            rendered.store.dispatch(feeInfoLoaded(feeInfoWithRate('5300000000')));
        });
        await waitFor(() => {
            expect(resumed.result.current.error).toMatchObject({ kind: 'compose-failed' });
        });
        await settle();

        act(() => resumed.result.current.retryPreparation());
        await settle();
        await waitFor(() => {
            expect(resumed.result.current.step).toMatchObject({
                status: 'composed',
                stepOptions: { votes },
            });
        });

        expect(
            composeStep.mock.calls.slice(callsBeforeRefresh).map(([params]) => params.stepOptions),
        ).toEqual([{ votes }, { votes }]);
    });

    it('composes the next step again once the update that carried the confirmation lands', async () => {
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => Promise.resolve(freezeAndVotePlanFor(amount))),
        });

        await waitForComposed(rendered);
        await confirmFreeze(rendered.store);
        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({ id: 'vote', status: 'composed' });
        });

        // The account update after the confirmation, here with the spendable balance unchanged.
        const updated = { ...account };

        act(() => {
            rendered.store.dispatch(accountChanged(updated));
        });
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.isComposing).toBe(false);
        });

        expect(jest.mocked(rendered.adapter.composeStep).mock.lastCall?.[0]).toMatchObject({
            step: { id: 'vote' },
        });
        expect(jest.mocked(rendered.adapter.composeStep).mock.lastCall?.[0].account).toBe(updated);
        expect(rendered.result.current.step).toMatchObject({ id: 'vote', status: 'composed' });
    });

    it('fetches rates that failed to load again on retry and composes once they arrive', async () => {
        const rendered = renderOperation({
            fees: { [account.symbol]: { status: 'error' } },
            composeStep: mock<StakingProductAdapter['composeStep']>(({ feeInfo }) =>
                feeInfo.levels.length === 0
                    ? Promise.reject(new StakingAdapterError('network-fee-levels-unavailable'))
                    : Promise.resolve(composed),
            ),
        });

        await waitFor(() => {
            expect(rendered.result.current.error).toMatchObject({
                kind: 'compose-failed',
                code: 'network-fee-levels-unavailable',
            });
        });

        expect(updateFeeInfoThunk).not.toHaveBeenCalled();

        act(() => rendered.result.current.retryPreparation());

        expect(updateFeeInfoThunk).toHaveBeenCalledWith({ networkSymbol: account.symbol });

        act(() => {
            rendered.store.dispatch(feeInfoLoaded(feeInfoWithRate('2100000000')));
        });
        await settle();
        await waitForComposed(rendered);

        expect(rendered.result.current.error).toBeNull();
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
    });

    it('plans the withdrawal anew from the refreshed position after the signing found it stale', async () => {
        let claimable = '500000000000000000';
        const signStep = mock<StakingProductAdapter['signStep']>(() =>
            Promise.resolve({ serializedTx: 'signed-withdraw', details: null }),
        );

        signStep.mockImplementationOnce(() =>
            Promise.reject(
                new StakingAdapterError('withdraw-amount-changed', { isAccountStale: true }),
            ),
        );

        const rendered = renderOperation({
            planOperation: mock(() =>
                Promise.resolve(planFor(stakingAmountSchema.parse(claimable))),
            ),
            signStep,
        });

        await waitForComposed(rendered);

        expect(await act(() => rendered.result.current.sign('normal'))).toEqual({
            success: false,
            rejection: 'adapter-failed',
        });

        await settle();

        // The plan the signing found stale is not composed again.
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(1);
        expect(rendered.result.current.error).toEqual({
            kind: 'sign-failed',
            rejection: null,
            code: 'withdraw-amount-changed',
        });

        claimable = '1000000000000000000';
        act(() => {
            rendered.store.dispatch(
                stakingActions.positionsSynced({
                    accountKey: account.key,
                    positions: [
                        {
                            ...position,
                            balances: {
                                ...position.balances,
                                staked: stakingAmountSchema.parse(claimable),
                            },
                        },
                    ],
                    transactions: {},
                }),
            );
        });
        await settle();
        await waitForComposed(rendered);

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(2);
        expect(rendered.result.current.session?.plan.amount).toBe(claimable);
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
        expect(signStep).toHaveBeenLastCalledWith(
            expect.objectContaining({ plan: expect.objectContaining({ amount: claimable }) }),
        );
    });

    it('composes a stale later step again and keeps the step already done', async () => {
        const signStep = mock<StakingProductAdapter['signStep']>(() =>
            Promise.reject(
                new StakingAdapterError('composed-step-stale', { isAccountStale: true }),
            ),
        );
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => Promise.resolve(freezeAndVotePlanFor(amount))),
            signStep,
        });

        await waitForComposed(rendered);
        await confirmFreeze(rendered.store);
        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({ id: 'vote', status: 'composed' });
        });
        await act(() => rendered.result.current.sign('normal'));

        const composedVotes = jest.mocked(rendered.adapter.composeStep).mock.calls.length;

        act(() => {
            rendered.store.dispatch(accountChanged({ ...account }));
        });
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({ id: 'vote', status: 'composed' });
        });

        expect(jest.mocked(rendered.adapter.composeStep).mock.calls.length).toBeGreaterThan(
            composedVotes,
        );
        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
        expect(rendered.result.current.session?.steps[0]).toMatchObject({
            id: 'freeze',
            status: 'done',
        });
    });

    it('fetches the rates once on a retry of a table without a usable level, then composes', async () => {
        const highOnly: FeeInfo = {
            ...feeInfoWithRate('2100000000'),
            levels: [{ label: 'high', feePerUnit: '5000000000', feeLimit: '21000', blocks: 1 }],
        };
        const rendered = renderOperation({
            fees: { [account.symbol]: { status: 'loaded', data: highOnly } },
            composeStep: mock<StakingProductAdapter['composeStep']>(({ feeInfo }) =>
                feeInfo.levels.some(({ label }) => label === 'normal')
                    ? Promise.resolve(composed)
                    : Promise.reject(new StakingAdapterError('network-fee-levels-unavailable')),
            ),
        });

        await waitFor(() => {
            expect(rendered.result.current.error).toMatchObject({
                code: 'network-fee-levels-unavailable',
            });
        });

        const failedComposes = jest.mocked(rendered.adapter.composeStep).mock.calls.length;

        // The fetch the retry starts marks the rates loading at once, as the real thunk does.
        act(() => {
            rendered.result.current.retryPreparation();
            rendered.store.dispatch(feeFetch.pending('fetch', feeFetchParams));
        });
        await settle();

        expect(updateFeeInfoThunk).toHaveBeenCalledTimes(1);
        expect(updateFeeInfoThunk).toHaveBeenCalledWith({ networkSymbol: account.symbol });
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(failedComposes);

        act(() => {
            rendered.store.dispatch(feeInfoLoaded(feeInfoWithRate('2100000000')));
        });
        await settle();
        await waitForComposed(rendered);

        expect(rendered.result.current.error).toBeNull();
    });

    it('neither composes nor signs the vote while the form is disabled', async () => {
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => Promise.resolve(freezeAndVotePlanFor(amount))),
        });

        await waitForComposed(rendered);

        rendered.rerender(props({ enabled: false }));
        await confirmFreeze(rendered.store);
        await settle();

        expect(rendered.result.current.step).toMatchObject({ id: 'vote', status: 'pending' });
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(1);
        expect(await act(() => rendered.result.current.sign('normal'))).toEqual({
            success: false,
            rejection: 'step-not-ready',
        });
    });

    it('keeps the session it saw through once the finished operation leaves the form disabled', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const signed = await act(() => rendered.result.current.sign('normal'));

        if (!signed.success) throw new Error('Expected the step to sign');

        await act(() => rendered.result.current.broadcast(signed.attempt));

        // The amount no longer fits the balance the operation left, as after staking most of it.
        rendered.rerender(props({ enabled: false }));
        await settle();

        expect(rendered.result.current.step).toBeNull();
        expect(rendered.result.current.session?.plan.amount).toBe(oneEth);
        expect(rendered.result.current.session?.steps[0]).toMatchObject({
            status: 'done',
            txid: 'tx-stake',
        });
        expect(rendered.result.current.signRequest).toBeNull();
        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
    });

    it('plans anew, over the session it saw through, once the form is enabled with another amount', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const signed = await act(() => rendered.result.current.sign('normal'));

        if (!signed.success) throw new Error('Expected the step to sign');

        await act(() => rendered.result.current.broadcast(signed.attempt));

        rendered.rerender(props({ enabled: false }));
        rendered.rerender(props({ amount: twoEth }));

        expect(rendered.result.current.session).toBeNull();

        await settle();
        await waitForComposed(rendered);

        expect(rendered.result.current.session?.plan.amount).toBe(twoEth);
    });

    it('shows a disabled form no finished session another form left behind', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const signed = await act(() => rendered.result.current.sign('normal'));

        if (!signed.success) throw new Error('Expected the step to sign');

        await act(() => rendered.result.current.broadcast(signed.attempt));

        rendered.unmount();

        const later = renderAnother(rendered, { enabled: false });

        await settle();

        expect(later.result.current.session).toBeNull();
        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
    });

    it('keeps the result of a signed session it took over instead of planning again', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        const signed = await act(() => rendered.result.current.sign('normal'));

        if (!signed.success) throw new Error('Expected the step to sign');

        rendered.unmount();

        const resumed = renderAnother(rendered);

        expect(resumed.result.current.step?.status).toBe('signed');

        await act(() => resumed.result.current.broadcast(signed.attempt));
        await settle();

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
        expect(resumed.result.current.session?.steps[0]).toMatchObject({
            status: 'done',
            txid: 'tx-stake',
        });
    });

    it('plans its own amount once a session it took over can be edited again', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);
        await act(() => rendered.result.current.sign('normal'));

        rendered.unmount();

        const resumed = renderAnother(rendered, { amount: twoEth });

        expect(resumed.result.current.session?.plan.amount).toBe(oneEth);
        expect(resumed.result.current.step?.status).toBe('signed');

        act(() => resumed.result.current.cancel());

        expect(await act(() => resumed.result.current.sign('normal'))).toEqual({
            success: false,
            rejection: 'step-not-ready',
        });

        await settle();
        await waitFor(() => {
            expect(resumed.result.current.step?.status).toBe('composed');
        });

        expect(resumed.result.current.session?.plan.amount).toBe(twoEth);
        expect((await act(() => resumed.result.current.sign('normal'))).success).toBe(true);
        expect(rendered.adapter.signStep).toHaveBeenLastCalledWith(
            expect.objectContaining({ plan: expect.objectContaining({ amount: twoEth }) }),
        );
    });

    it('takes over a session under way once its product resolves after mount', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);
        await act(() => rendered.result.current.sign('normal'));

        const other = renderAnother(rendered, { productId: null });

        expect(other.result.current.session).toBeNull();

        other.rerender(props());

        expect(other.result.current.step?.status).toBe('signed');

        act(() => other.result.current.cancel());

        expect(rendered.result.current.step?.status).toBe('composed');
        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
    });

    it('reports a first plan that a newer plan of another form superseded, and plans on retry', async () => {
        const firstPlan = createDeferred<StakingPlan>();
        const planOperation = mock<StakingProductAdapter['planOperation']>(({ amount }) =>
            Promise.resolve(planFor(amount)),
        );

        planOperation.mockImplementationOnce(() => firstPlan.promise);

        const rendered = renderOperation({ planOperation });

        await settle();

        const other = renderAnother(rendered, { amount: twoEth });

        await settle();
        await waitFor(() => {
            expect(other.result.current.step?.status).toBe('composed');
        });
        await act(async () => {
            firstPlan.resolve(planFor(oneEth));
            await Promise.resolve();
        });
        await settle();

        expect(rendered.result.current.isComposing).toBe(false);
        expect(rendered.result.current.session).toBeNull();
        expect(rendered.result.current.error).toEqual({
            kind: 'plan-failed',
            rejection: 'session-replaced',
            code: null,
        });
        expect(other.result.current.session?.plan.amount).toBe(twoEth);

        act(() => rendered.result.current.retryPreparation());
        await settle();
        await waitForComposed(rendered);

        expect(rendered.result.current.session?.plan.amount).toBe(oneEth);
        expect(planOperation).toHaveBeenCalledTimes(3);
    });

    it('composes nothing again after a cancel, and keeps a signing failure shown', async () => {
        let signs = 0;
        const rendered = renderOperation();

        rendered.adapter.signStep = mock(() => {
            signs += 1;

            return signs === 1
                ? Promise.resolve({ serializedTx: 'signed-stake', details: null })
                : Promise.reject(new StakingAdapterError(STAKING_SIGNING_ERROR_CODES.failed));
        });

        await waitForComposed(rendered);
        await act(() => rendered.result.current.sign('normal'));
        act(() => rendered.result.current.cancel());
        await settle();

        expect(rendered.result.current.step?.status).toBe('composed');
        expect(rendered.result.current.isComposing).toBe(false);

        await act(() => rendered.result.current.sign('normal'));
        await settle();

        expect(rendered.result.current.error).toEqual({
            kind: 'sign-failed',
            rejection: null,
            code: STAKING_SIGNING_ERROR_CODES.failed,
        });
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(1);
    });

    it('lets a second form adopt the vote the first composed with the same inputs', async () => {
        const votes = mockStakingVoteAllocation({ TLuganodes: '3000000' });
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => Promise.resolve(freezeAndVotePlanFor(amount))),
            stepOptions: { votes },
        });

        await waitForComposed(rendered);
        await signFreeze(rendered.store);

        const other = renderAnother(rendered, { stepOptions: { votes } });

        await mineFreeze(rendered.store);
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({ id: 'vote', status: 'composed' });
        });
        await settle();

        expect(rendered.result.current.isComposing).toBe(false);
        expect(other.result.current.isComposing).toBe(false);
        expect(other.result.current.step).toMatchObject({ id: 'vote', status: 'composed' });
    });

    it('composes the quote again when the spendable balance changes', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        act(() => {
            rendered.store.dispatch(
                accountChanged({ ...account, availableBalance: '5000000000000000000' }),
            );
        });
        await waitFor(() => {
            expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(2);
        });
    });

    it('plans anew on retry after the push found the signed step stale, before any step is done', async () => {
        let { staked } = position.balances;
        const planOperation = mock<StakingProductAdapter['planOperation']>(() =>
            Promise.resolve(planFor(stakingAmountSchema.parse(staked))),
        );
        const broadcastStep = mock<StakingProductAdapter['broadcastStep']>(() =>
            Promise.resolve({ txid: 'tx-stake', pendingTransaction: null }),
        );

        broadcastStep.mockImplementationOnce(() =>
            Promise.reject(
                new StakingAdapterError('composed-step-stale', { isAccountStale: true }),
            ),
        );

        const rendered = renderOperation({ planOperation, broadcastStep });

        await waitForComposed(rendered);

        const signed = await act(() => rendered.result.current.sign('normal'));

        if (!signed.success) throw new Error('Expected the step to be signed');

        expect(await act(() => rendered.result.current.broadcast(signed.attempt))).toEqual({
            success: false,
            rejection: 'adapter-failed',
        });
        await settle();

        // The stale plan is neither composed again nor signable.
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(1);
        expect(rendered.result.current.error).toEqual({
            kind: 'broadcast-failed',
            rejection: null,
            code: 'composed-step-stale',
        });
        expect(await act(() => rendered.result.current.sign('normal'))).toEqual({
            success: false,
            rejection: 'step-not-ready',
        });

        staked = oneEth;
        act(() => rendered.result.current.retryPreparation());
        await settle();
        await waitForComposed(rendered);

        expect(planOperation).toHaveBeenCalledTimes(2);
        expect(rendered.result.current.session?.plan.amount).toBe(oneEth);
        expect(rendered.result.current.error).toBeNull();
        expect((await act(() => rendered.result.current.sign('normal'))).success).toBe(true);
    });

    it('plans again from the refreshed position after the chain refused the step, once', async () => {
        const stale = mockComposedStakingStep({
            feeLevels: {
                normal: {
                    type: 'error',
                    error: 'INSUFFICIENT_ACTIVE_STAKE',
                    errorMessage: null,
                    isAccountStale: true,
                },
            },
            unsignedTx: null,
            validityMs: null,
        });
        const rendered = renderOperation({ composeStep: mock(() => Promise.resolve(stale)) });
        const syncPosition = (staked: string) =>
            act(() => {
                rendered.store.dispatch(
                    stakingActions.positionsSynced({
                        accountKey: account.key,
                        positions: [
                            {
                                ...position,
                                balances: {
                                    ...position.balances,
                                    staked: stakingAmountSchema.parse(staked),
                                },
                            },
                        ],
                        transactions: {},
                    }),
                );
            });

        await waitForComposed(rendered);
        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);

        // A refresh that brings the same position plans nothing.
        await syncPosition(position.balances.staked);
        await settle();
        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);

        await syncPosition('1000000000000000000');
        await settle();
        await waitFor(() => {
            expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(2);
        });
        await waitForComposed(rendered);

        // The new plan composed to the same refusal: it waits for the next position change.
        await settle();
        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(2);
    });

    it('plans nothing again on a position change while the step is not refused', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        act(() => {
            rendered.store.dispatch(
                stakingActions.positionsSynced({
                    accountKey: account.key,
                    positions: [
                        { ...position, balances: { ...position.balances, staked: oneEth } },
                    ],
                    transactions: {},
                }),
            );
        });
        await settle();

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);
    });

    it('resumes a vote on its saved allocation when the form gives none yet', async () => {
        const votes = mockStakingVoteAllocation({ TLuganodes: '3000000' });
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => Promise.resolve(freezeAndVotePlanFor(amount))),
        });

        await waitForComposed(rendered);
        await confirmFreeze(rendered.store);
        rendered.rerender(props({ stepOptions: { votes } }));
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.step).toMatchObject({ stepOptions: { votes } });
        });

        const composes = jest.mocked(rendered.adapter.composeStep).mock.calls.length;

        rendered.unmount();

        const resumed = renderAnother(rendered);

        await settle();

        expect(resumed.result.current.step).toMatchObject({
            id: 'vote',
            status: 'composed',
            stepOptions: { votes },
        });
        expect(rendered.adapter.composeStep).toHaveBeenCalledTimes(composes);
    });

    it('plans again after a discard once the form is enabled anew or retried', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        act(() => rendered.result.current.discard());
        await settle();

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(1);

        rendered.rerender(props({ enabled: false }));
        rendered.rerender(props({ enabled: true }));
        await settle();
        await waitForComposed(rendered);

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(2);

        act(() => rendered.result.current.discard());
        act(() => rendered.result.current.retryPreparation());
        await settle();
        await waitForComposed(rendered);

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(3);
    });

    it('plans anew on retry once the step failed on chain', async () => {
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => Promise.resolve(freezeAndVotePlanFor(amount))),
        });

        await waitForComposed(rendered);
        await signFreeze(rendered.store);
        act(() => {
            [
                stakingActions.stepBroadcasting(freezeAttempt),
                stakingActions.stepBroadcast({ ...freezeAttempt, txid: 'tx-freeze' }),
                stakingActions.stepFailed({
                    sessionKey,
                    stepId: 'freeze',
                    txid: 'tx-freeze',
                    error: { kind: 'confirmation-failed', code: null },
                }),
            ].forEach(action => rendered.store.dispatch(action));
        });

        expect(rendered.result.current.step?.status).toBe('failed');
        expect(rendered.result.current.error).toMatchObject({ kind: 'confirmation-failed' });

        act(() => rendered.result.current.retryPreparation());
        await settle();
        await waitForComposed(rendered);

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(2);
        expect(rendered.result.current.step).toMatchObject({ id: 'freeze', error: null });
    });

    it('reports an operation the engine refuses to plan as its rejection, with no adapter code', async () => {
        const rendered = renderOperation({ operation: 'vote' });

        await settle();
        await waitFor(() => {
            expect(rendered.result.current.error).toEqual({
                kind: 'plan-failed',
                rejection: 'operation-not-available',
                code: null,
            });
        });
        expect(rendered.adapter.planOperation).not.toHaveBeenCalled();
    });

    it('plans a discarded draft again once the inputs went elsewhere and came back', async () => {
        const rendered = renderOperation();

        await waitForComposed(rendered);

        act(() => rendered.result.current.discard());
        await settle();
        rendered.rerender(props({ amount: twoEth }));
        await settle();
        await waitForComposed(rendered);
        rendered.rerender(props({ amount: oneEth }));
        await settle();
        await waitForComposed(rendered);

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(3);
        expect(rendered.adapter.planOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ amount: oneEth }),
        );
        expect(rendered.result.current.session).not.toBeNull();
    });

    it('drops an old plan failure once a later plan succeeds', async () => {
        let plans = 0;
        const rendered = renderOperation({
            planOperation: mock(({ amount }) => {
                plans += 1;

                return plans === 1
                    ? Promise.reject(new StakingAdapterError('pool-state-unavailable'))
                    : Promise.resolve(planFor(amount));
            }),
        });

        await waitFor(() => {
            expect(rendered.result.current.error).toMatchObject({ kind: 'plan-failed' });
        });

        rendered.rerender(props({ amount: twoEth }));
        await settle();
        await waitForComposed(rendered);
        rendered.rerender(props({ amount: oneEth }));
        await settle();
        await waitForComposed(rendered);

        expect(rendered.adapter.planOperation).toHaveBeenCalledTimes(3);
        expect(rendered.result.current.error).toBeNull();
    });
});

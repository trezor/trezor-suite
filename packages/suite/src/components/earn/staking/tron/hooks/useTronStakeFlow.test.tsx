import '@suite-common/test-utils/globalOverrides';

import { type Reducer } from '@reduxjs/toolkit';
import { act, waitFor } from '@testing-library/react';

import { modalReducer, openModal, selectUserContextModalPayload } from '@suite/modal';
import {
    STAKING_COMPOSE_DEBOUNCE_MS,
    type StakingDep,
    getStakingCurrentStep,
    getStakingSessionKey,
    selectStakingSession,
    stakingActions,
    stakingReducer,
} from '@suite-common/earn-staking';
import {
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
} from '@suite-common/earn-staking/mocks';
import { type TrxStats } from '@suite-common/earn-staking-api';
import {
    StakingAdapterError,
    type StakingAmount,
    type StakingOperation,
    type StakingPosition,
    type StakingProductAdapter,
    toTronResourceOptions,
    toTronVoteOptions,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingErrorFeeLevel,
    mockStakingFeeLevels,
    mockStakingPlan,
    mockStakingProductAdapter,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import { type QueryClientDep } from '@suite-common/react-query';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type FeeInfo } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';

import { submitStakingStepThunk } from '#src/actions/wallet/staking/submitStakingStepThunk';
import {
    DEVICE_STATE,
    TRON_DETAILS,
    TRX,
    ZERO_BALANCES,
    amount,
    createStakingTestState,
    mockPosition,
    trxProduct,
} from '#src/components/earn/staking/stakingTestState';
import { renderHookWithProviders } from '#src/support/test-utils/hooksHelper';
import { type TronFlow } from '#src/types/earn/tronStakeFlow';

import { useTronStakeFlow } from './useTronStakeFlow';
import { type MockSuiteState } from '../../../../../../mocks/mockInitialAppState';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
    updateFeeInfoThunk: jest.fn(() => () => Promise.resolve()),
    useFetchFeesOnce: jest.fn(),
    useRefetchFees: jest.fn(),
}));

// The representatives the Earn API offers; one of them asks for its terms before a first vote.
let mockRepresentatives: TrxStats = [];

jest.mock('@suite-common/earn-staking-api', () => ({
    ...jest.requireActual('@suite-common/earn-staking-api'),
    useTronStakingStats: jest.fn(() => ({ stats: { data: mockRepresentatives } })),
}));

const mockSubmitEnd = jest.fn(() => Promise.resolve());
const mockAbortSubmit = jest.fn();

jest.mock('#src/actions/wallet/staking/submitStakingStepThunk', () => ({
    submitStakingStepThunk: jest.fn(
        () => () => Object.assign(mockSubmitEnd(), { abort: mockAbortSubmit }),
    ),
}));

// The next submit stays on its way to the device until it is aborted, which settles a thunk.
const holdNextSubmit = () => {
    let endSubmit = () => {};

    mockSubmitEnd.mockReturnValueOnce(
        new Promise<void>(resolve => {
            endSubmit = resolve;
        }),
    );
    mockAbortSubmit.mockImplementationOnce(() => endSubmit());
};

const LUGANODES = 'TGyrSc9ZmTdbYziuk1SKEmdtCdETafewJ9';
const P2P = 'TB8Qn8qBtHkBoYNd9Z9rGYZVbJ7H5Q9pYg';

const oneTrx = amount('1000000');
const tenTrx = amount('10000000');
const twentyTrx = amount('20000000');
const maxStake = amount('99500000');

// A thousand TRX frozen, none of it voted yet.
const account = mockWalletAccount(
    { symbol: TRX, availableBalance: '100000000', deviceState: DEVICE_STATE },
    {
        networkType: 'tron',
        misc: { tronResources: { stakingInfo: { totalVotingPower: '1000', votes: [] } } },
    },
);

const loadedFees: FeeInfo = {
    blockHeight: 70_000_000,
    blockTime: 3,
    minFee: 1,
    maxFee: 100,
    minPriorityFee: 1,
    levels: [{ label: 'normal', feePerUnit: '1000', blocks: 1 }],
};

const stakedPosition = (overrides: Partial<StakingPosition> = {}) =>
    mockPosition(trxProduct.id, {
        balances: { ...ZERO_BALANCES, staked: amount('1000000000') },
        operations: ['stake', 'unstake', 'vote'],
        details: {
            ...TRON_DETAILS,
            frozen: { energy: amount('0'), bandwidth: amount('1000000000') },
            votingPower: amount('1000000000'),
            unallocatedVotingPower: amount('1000000000'),
        },
        ...overrides,
    });

// Unstakes that have unlocked, which a withdrawal brings back whole.
const withdrawablePosition = (withdrawable: StakingAmount) =>
    stakedPosition({
        balances: { ...ZERO_BALANCES, staked: amount('1000000000'), withdrawable },
        operations: ['stake', 'unstake', 'vote', 'withdraw'],
    });

// The Tron plans: a stake freezes, then votes; every other flow is one step. Each awaits.
const planSteps = (operation: StakingOperation) =>
    operation === 'stake'
        ? [
              mockStakingStep({ id: 'freeze', kind: 'freeze', awaitConfirmation: true }),
              mockStakingStep({ id: 'vote', kind: 'vote', awaitConfirmation: true }),
          ]
        : [
              mockStakingStep({
                  id: operation,
                  kind: operation === 'redelegate' ? 'vote' : operation,
                  awaitConfirmation: true,
              }),
          ];

type RenderParams = {
    flow?: TronFlow;
    position?: StakingPosition | null;
    composeStep?: StakingProductAdapter['composeStep'];
    planOperation?: StakingProductAdapter['planOperation'];
    /** The page asks for the voting terms only with a device it could then sign on. */
    isDeviceAvailable?: boolean;
};

const renderFlow = ({
    flow = 'stake',
    position = stakedPosition(),
    composeStep = mock(() => Promise.resolve(mockComposedStakingStep())),
    planOperation = mock(({ operation, amount: planned, options }) =>
        Promise.resolve(
            mockStakingPlan({
                productId: trxProduct.id,
                operation,
                amount: planned,
                options,
                steps: planSteps(operation),
            }),
        ),
    ),
    isDeviceAvailable = false,
}: RenderParams = {}) => {
    const adapter = mockStakingProductAdapter({
        descriptor: trxProduct,
        getPosition: mock(() => position),
        getAmountBounds: mock(({ operation, position: held }) => {
            if (operation === 'stake') return { min: oneTrx, max: maxStake };

            if (operation === 'withdraw') {
                const withdrawable = held?.balances.withdrawable ?? amount('0');

                return { min: withdrawable, max: withdrawable };
            }

            return { min: amount('1'), max: amount('1000000000') };
        }),
        planOperation,
        composeStep,
    });

    const base = createStakingTestState({
        accounts: [account],
        positions: position === null ? {} : { [account.key]: [position] },
    });
    const { selectedDevice } = base.device;
    const initialState: MockSuiteState = {
        ...base,
        device: {
            ...base.device,
            selectedDevice:
                selectedDevice === undefined
                    ? undefined
                    : { ...selectedDevice, available: isDeviceAvailable },
        },
        wallet: {
            ...base.wallet,
            fees: { ...base.wallet.fees, [TRX]: { status: 'loaded', data: loadedFees } },
        },
    };
    const reducer: Reducer<MockSuiteState> = (state = initialState, action) => ({
        ...state,
        earn: { ...state.earn, staking: stakingReducer(state.earn.staking, action) },
        modal: modalReducer(state.modal, action),
    });
    const queryClient = mockStakingQueryClient();

    const { services } = createTestCompositionRoot<
        { services: StakingDep & QueryClientDep },
        MockSuiteState
    >({
        preloadedState: initialState,
        reducer,
        services: () => ({
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({
                    get: mock(() => adapter),
                }),
            }),
            queryClient,
        }),
    });

    const rendered = renderHookWithProviders(services, () => useTronStakeFlow({ account, flow }), {
        queryClient,
    });

    const sessionKey = getStakingSessionKey({
        accountKey: account.key,
        productId: trxProduct.id,
        operation: flow,
    });

    return { ...rendered, adapter, planOperation, composeStep, sessionKey, store: services.store };
};

type Rendered = ReturnType<typeof renderFlow>;

const settle = () => act(() => jest.advanceTimersByTimeAsync(STAKING_COMPOSE_DEBOUNCE_MS));

const waitForQuote = ({ result }: Rendered) =>
    waitFor(() => {
        expect(result.current.actions.canSubmit).toBe(true);
    });

const setAmount = ({ result }: Rendered, value: string) =>
    act(() => result.current.form.methods.setValue('amount', value));

const setVotes = ({ result }: Rendered, votes: Record<string, string>) =>
    act(() =>
        result.current.form.methods.setValue(
            'voteAllocations',
            Object.entries(votes).map(([address, count]) => ({ address, votes: count })),
        ),
    );

// The step signed, pushed and waiting for the chain, as the engine records it.
const broadcastStep = ({ store, sessionKey }: Rendered, stepId: string) => {
    const attempt = { sessionKey, stepId, attemptId: `${stepId}-attempt` };

    return act(() => {
        [
            stakingActions.stepSigning({ ...attempt, feeLevel: 'normal', signingStartedAt: 1 }),
            stakingActions.stepSigned({
                ...attempt,
                signed: { serializedTx: `signed-${stepId}`, details: null },
            }),
            stakingActions.stepBroadcasting(attempt),
            stakingActions.stepBroadcast({ ...attempt, txid: `tx-${stepId}` }),
        ].forEach(action => store.dispatch(action));
    });
};

const confirmStep = ({ store, sessionKey }: Rendered, stepId: string) =>
    act(() => {
        store.dispatch(stakingActions.stepConfirmed({ sessionKey, stepId, txid: `tx-${stepId}` }));
    });

const syncPosition = (position: StakingPosition) =>
    stakingActions.positionsSynced({
        accountKey: account.key,
        positions: [position],
        transactions: {},
    });

const getQuoteId = ({ store, sessionKey }: Rendered) => {
    const session = selectStakingSession(store.getState(), sessionKey);
    const step = session === null ? null : getStakingCurrentStep(session);

    return step?.status === 'composed' ? step.quoteId : null;
};

describe('useTronStakeFlow', () => {
    beforeEach(() => {
        jest.useFakeTimers({ legacyFakeTimers: false });
        jest.mocked(submitStakingStepThunk).mockClear();
        mockAbortSubmit.mockClear();
        mockRepresentatives = [];
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(async () => {
        await act(() => jest.runOnlyPendingTimersAsync());
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('prices the freeze of an amount within the bounds on the chosen resource', async () => {
        const rendered = renderFlow();

        expect(rendered.result.current.actions.step).toBe('freeze');
        expect(rendered.result.current.actions.canSubmit).toBe(false);

        setAmount(rendered, '10');
        await settle();
        await waitForQuote(rendered);

        expect(rendered.planOperation).toHaveBeenCalledWith(
            expect.objectContaining({
                operation: 'stake',
                amount: tenTrx,
                options: toTronResourceOptions('bandwidth'),
            }),
        );
        expect(rendered.composeStep).toHaveBeenLastCalledWith(
            expect.objectContaining({ stepOptions: {} }),
        );
        expect(rendered.result.current.actions.step).toBe('freeze');
        expect(rendered.result.current.fees.composedLevels?.normal?.type).toBe('final');
        expect(rendered.result.current.fees.hasError).toBe(false);
    });

    it.each(['', '0.5', '99.6', '1.0000001'])(
        'plans no freeze of the amount "%s", which the bounds refuse',
        async value => {
            const rendered = renderFlow();

            setAmount(rendered, value);
            await settle();

            expect(rendered.planOperation).not.toHaveBeenCalled();
            expect(rendered.result.current.actions.canSubmit).toBe(false);
        },
    );

    it('submits the quote of the current step at the one fee level Tron has', async () => {
        const rendered = renderFlow();

        setAmount(rendered, '10');
        await settle();
        await waitForQuote(rendered);
        await act(() => rendered.result.current.actions.submitAction());

        const session = selectStakingSession(rendered.store.getState(), rendered.sessionKey);

        expect(submitStakingStepThunk).toHaveBeenCalledTimes(1);
        expect(submitStakingStepThunk).toHaveBeenCalledWith({
            signRequest: {
                sessionKey: rendered.sessionKey,
                sessionId: session?.id,
                stepId: 'freeze',
                quoteId: expect.any(String),
            },
            feeLevel: 'normal',
        });
    });

    describe('with a submit on its way to the device', () => {
        const renderSubmitted = async () => {
            const rendered = renderFlow();

            setAmount(rendered, '10');
            await settle();
            await waitForQuote(rendered);

            holdNextSubmit();

            await act(async () => {
                void rendered.result.current.actions.submitAction();
                await jest.advanceTimersByTimeAsync(0);
            });

            expect(submitStakingStepThunk).toHaveBeenCalledTimes(1);
            expect(rendered.result.current.actions.isSubmitting).toBe(true);

            return rendered;
        };

        it('stops it when the amount changes, so the device is not asked for the earlier one', async () => {
            const rendered = await renderSubmitted();

            setAmount(rendered, '20');
            await act(() => jest.advanceTimersByTimeAsync(0));

            expect(mockAbortSubmit).toHaveBeenCalledTimes(1);
            expect(rendered.result.current.actions.isSubmitting).toBe(false);
        });

        it('keeps it when the values change under a prompt, where the user cannot edit', async () => {
            const rendered = await renderSubmitted();

            act(() => {
                rendered.store.dispatch(openModal({ type: 'unstake', accountKey: account.key }));
            });
            setAmount(rendered, '20');
            await act(() => jest.advanceTimersByTimeAsync(0));

            expect(mockAbortSubmit).not.toHaveBeenCalled();
            expect(rendered.result.current.actions.isSubmitting).toBe(true);
        });

        it('does not submit a second time', async () => {
            const rendered = await renderSubmitted();

            await act(async () => {
                void rendered.result.current.actions.submitAction();
                await jest.advanceTimersByTimeAsync(0);
            });

            expect(submitStakingStepThunk).toHaveBeenCalledTimes(1);
        });
    });

    it('shows the freeze pending until the chain confirms it, then moves to the vote', async () => {
        const rendered = renderFlow();

        setAmount(rendered, '10');
        await settle();
        await waitForQuote(rendered);
        await broadcastStep(rendered, 'freeze');

        expect(rendered.result.current.actions).toMatchObject({
            step: 'freeze',
            pendingTxid: 'tx-freeze',
            canSubmit: false,
            freeze: { amount: '10', resourceType: 'bandwidth' },
        });

        await confirmStep(rendered, 'freeze');

        expect(rendered.result.current.actions).toMatchObject({ step: 'vote', pendingTxid: null });
    });

    it('keeps the fee a step was sent at while the chain confirms it, and not for the next step', async () => {
        const rendered = renderFlow();

        setAmount(rendered, '10');
        await settle();
        await waitForQuote(rendered);

        const quotedLevels = rendered.result.current.fees.composedLevels;

        await broadcastStep(rendered, 'freeze');

        expect(rendered.result.current.actions.pendingTxid).toBe('tx-freeze');
        expect(rendered.result.current.fees.composedLevels).toEqual(quotedLevels);

        await confirmStep(rendered, 'freeze');

        expect(rendered.result.current.actions.step).toBe('vote');
        expect(rendered.result.current.fees.composedLevels).toBeUndefined();
    });

    it('prices the vote of a stake on the allocation the form holds once the freeze confirmed', async () => {
        const rendered = renderFlow();

        setAmount(rendered, '10');
        await settle();
        await waitForQuote(rendered);
        await broadcastStep(rendered, 'freeze');
        await confirmStep(rendered, 'freeze');
        await settle();

        // Nothing is voted yet, so there is nothing to price.
        expect(rendered.composeStep).toHaveBeenCalledTimes(1);
        expect(rendered.result.current.fees.hasError).toBe(false);

        setVotes(rendered, { [LUGANODES]: '600', [P2P]: '0' });
        await settle();
        await waitForQuote(rendered);

        expect(rendered.planOperation).toHaveBeenCalledTimes(1);
        expect(rendered.composeStep).toHaveBeenLastCalledWith(
            expect.objectContaining({
                step: expect.objectContaining({ id: 'vote' }),
                stepOptions: toTronVoteOptions([{ address: LUGANODES, votes: 600 }]),
            }),
        );
    });

    it('prices no vote that gives out more than the voting power', async () => {
        const rendered = renderFlow({ flow: 'vote' });

        setVotes(rendered, { [LUGANODES]: '600', [P2P]: '401' });
        await settle();

        expect(rendered.planOperation).not.toHaveBeenCalled();
        expect(rendered.result.current.actions.canSubmit).toBe(false);
        expect(rendered.result.current.fees.hasError).toBe(false);
    });

    it('prices no vote for more representatives than the device signs at once', async () => {
        const rendered = renderFlow({ flow: 'vote' });

        setVotes(
            rendered,
            Object.fromEntries(Array.from({ length: 10 }, (_, index) => [`T${index}`, '1'])),
        );
        await settle();

        expect(rendered.planOperation).not.toHaveBeenCalled();
        expect(rendered.result.current.actions.canSubmit).toBe(false);
        expect(rendered.result.current.fees.hasError).toBe(false);
    });

    it('completes a stake once its vote is confirmed, and gives the session up when the page is left', async () => {
        const rendered = renderFlow();

        setAmount(rendered, '10');
        await settle();
        await waitForQuote(rendered);
        await broadcastStep(rendered, 'freeze');
        await confirmStep(rendered, 'freeze');
        setVotes(rendered, { [LUGANODES]: '10' });
        await settle();
        await waitForQuote(rendered);
        await broadcastStep(rendered, 'vote');

        expect(rendered.result.current.actions).toMatchObject({
            step: 'vote',
            pendingTxid: 'tx-vote',
        });

        await confirmStep(rendered, 'vote');

        expect(rendered.result.current.actions).toMatchObject({
            step: 'complete',
            pendingTxid: null,
            freeze: { amount: '10', resourceType: 'bandwidth' },
            productId: trxProduct.id,
        });

        rendered.unmount();

        expect(selectStakingSession(rendered.store.getState(), rendered.sessionKey)).toBeNull();
    });

    it('keeps a session under way when the page is left, for the page to return to', async () => {
        const rendered = renderFlow();

        setAmount(rendered, '10');
        await settle();
        await waitForQuote(rendered);
        await broadcastStep(rendered, 'freeze');

        rendered.unmount();

        expect(selectStakingSession(rendered.store.getState(), rendered.sessionKey)).not.toBeNull();
    });

    it('plans a vote on its own from the allocation, without the representatives given none', async () => {
        const rendered = renderFlow({ flow: 'vote' });

        setVotes(rendered, { [LUGANODES]: '600', [P2P]: '0' });
        await settle();
        await waitForQuote(rendered);

        expect(rendered.planOperation).toHaveBeenCalledWith(
            expect.objectContaining({
                operation: 'vote',
                amount: null,
                options: toTronVoteOptions([{ address: LUGANODES, votes: 600 }]),
            }),
        );
        expect(rendered.result.current.actions.step).toBe('vote');
    });

    it('plans an unstake of the amount from the chosen resource and names both once it is sent', async () => {
        const rendered = renderFlow({ flow: 'unstake' });

        act(() => rendered.result.current.form.methods.setValue('resourceType', 'energy'));
        setAmount(rendered, '10');
        await settle();
        await waitForQuote(rendered);

        expect(rendered.planOperation).toHaveBeenCalledWith(
            expect.objectContaining({
                operation: 'unstake',
                amount: tenTrx,
                options: toTronResourceOptions('energy'),
            }),
        );
        expect(rendered.result.current.actions.submitted).toBeNull();

        await broadcastStep(rendered, 'unstake');

        expect(rendered.result.current.actions.submitted).toEqual({
            amount: '10',
            resourceType: 'energy',
        });
    });

    it('plans a withdrawal of what the position holds unlocked, only while it offers one', async () => {
        const waiting = renderFlow({ flow: 'withdraw' });

        await settle();

        expect(waiting.planOperation).not.toHaveBeenCalled();

        const rendered = renderFlow({ flow: 'withdraw', position: withdrawablePosition(tenTrx) });

        await settle();
        await waitForQuote(rendered);

        expect(rendered.planOperation).toHaveBeenCalledWith(
            expect.objectContaining({ operation: 'withdraw', amount: tenTrx, options: {} }),
        );

        await broadcastStep(rendered, 'withdraw');
        await confirmStep(rendered, 'withdraw');

        expect(rendered.result.current.actions).toMatchObject({
            step: 'complete',
            submitted: { amount: '10' },
        });
    });

    it('plans a withdrawal anew when another batch unlocks while the page is open', async () => {
        const rendered = renderFlow({ flow: 'withdraw', position: withdrawablePosition(tenTrx) });

        await settle();
        await waitForQuote(rendered);

        act(() => {
            rendered.store.dispatch(syncPosition(withdrawablePosition(twentyTrx)));
        });

        expect(rendered.result.current.actions.canSubmit).toBe(false);

        await settle();
        await waitForQuote(rendered);

        expect(rendered.planOperation).toHaveBeenCalledTimes(2);
        expect(rendered.planOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ operation: 'withdraw', amount: twentyTrx }),
        );

        await broadcastStep(rendered, 'withdraw');

        expect(rendered.result.current.actions.submitted).toEqual({ amount: '20' });
    });

    it('keeps the result of a sent withdrawal when the position moves on from it', async () => {
        const rendered = renderFlow({ flow: 'withdraw', position: withdrawablePosition(tenTrx) });

        await settle();
        await waitForQuote(rendered);
        await broadcastStep(rendered, 'withdraw');

        // The chain confirms the withdrawal as another batch unlocks.
        act(() => {
            rendered.store.dispatch(syncPosition(withdrawablePosition(twentyTrx)));
            rendered.store.dispatch(
                stakingActions.stepConfirmed({
                    sessionKey: rendered.sessionKey,
                    stepId: 'withdraw',
                    txid: 'tx-withdraw',
                }),
            );
        });
        await settle();

        expect(rendered.planOperation).toHaveBeenCalledTimes(1);
        expect(rendered.result.current.actions).toMatchObject({
            step: 'complete',
            submitted: { amount: '10' },
        });
    });

    it('asks the device for the quote the page holds once the voting terms are accepted', async () => {
        mockRepresentatives = [
            { address: LUGANODES, name: 'Luganodes', url: 'https://luganodes.test', apr: 4 },
        ];

        const rendered = renderFlow({ flow: 'vote', isDeviceAvailable: true });

        setVotes(rendered, { [LUGANODES]: '600' });
        await settle();
        await waitForQuote(rendered);

        const quoteBeforeTerms = getQuoteId(rendered);

        let submit = Promise.resolve();

        await act(async () => {
            submit = rendered.result.current.actions.submitAction();
            await jest.advanceTimersByTimeAsync(0);
        });

        const terms = selectUserContextModalPayload(rendered.store.getState());

        if (terms?.type !== 'tron-vote-consent') {
            throw new Error('Expected the voting terms to be open');
        }

        // The vote is priced again while the terms are open, as on an account refresh.
        act(() => rendered.result.current.fees.retry());
        await settle();
        await waitFor(() => {
            expect(getQuoteId(rendered)).not.toBe(quoteBeforeTerms);
        });

        const quoteAfterTerms = getQuoteId(rendered);

        expect(quoteAfterTerms).not.toBeNull();

        await act(async () => {
            terms.decision.resolve(true);
            await submit;
        });

        expect(submitStakingStepThunk).toHaveBeenCalledTimes(1);
        expect(submitStakingStepThunk).toHaveBeenCalledWith({
            signRequest: expect.objectContaining({ quoteId: quoteAfterTerms }),
            feeLevel: 'normal',
        });
    });

    it('offers to price again after a compose failure, and shows no submit error for it', async () => {
        const rendered = renderFlow({
            flow: 'unstake',
            composeStep: mock(() => Promise.reject(new StakingAdapterError('compose-failed'))),
        });

        setAmount(rendered, '10');
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.fees.hasError).toBe(true);
        });

        expect(rendered.result.current.fees.hasFeeEstimateError).toBe(true);
        expect(rendered.result.current.actions.error).toBeNull();
        expect(rendered.result.current.actions.canSubmit).toBe(false);
    });

    it('tells an operation the product refuses from a fee it could not estimate', async () => {
        const rendered = renderFlow({
            flow: 'unstake',
            planOperation: mock(() =>
                Promise.reject(new StakingAdapterError('unstake-limit-reached')),
            ),
        });

        setAmount(rendered, '10');
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.fees.hasError).toBe(true);
        });

        expect(rendered.result.current.fees.hasFeeEstimateError).toBe(false);
        expect(rendered.result.current.actions.canSubmit).toBe(false);
    });

    it('shows the fee of a level the balance cannot pay as its estimate', async () => {
        const fee = amount('268000');
        const rendered = renderFlow({
            flow: 'unstake',
            composeStep: mock(() =>
                Promise.resolve(
                    mockComposedStakingStep({
                        feeLevels: mockStakingFeeLevels({
                            normal: mockStakingErrorFeeLevel({ fee }),
                        }),
                        unsignedTx: null,
                    }),
                ),
            ),
        });

        setAmount(rendered, '10');
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.fees.composedLevels?.normal).toMatchObject({
                type: 'error',
                error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
                estimatedTransaction: { type: 'final', fee },
            });
        });

        expect(rendered.result.current.actions.canSubmit).toBe(false);
    });

    it('gives the stake form the bounds of the product', async () => {
        const rendered = renderFlow();

        await settle();

        expect(rendered.result.current.amountBounds).toEqual({ min: oneTrx, max: maxStake });
        expect(rendered.result.current.fees.maxAmount).toBeNull();
    });

    it('names the most the balance freezes at the priced fee, which Max follows', async () => {
        const maxAfterFee = amount('99232000');
        const rendered = renderFlow({
            composeStep: mock(() =>
                Promise.resolve(
                    mockComposedStakingStep({
                        feeLevels: mockStakingFeeLevels({
                            normal: mockStakingErrorFeeLevel({
                                error: 'amount-above-maximum',
                                fee: amount('268000'),
                                max: maxAfterFee,
                            }),
                        }),
                        unsignedTx: null,
                    }),
                ),
            ),
        });

        setAmount(rendered, '99.5');
        await settle();
        await waitFor(() => {
            expect(rendered.result.current.fees.maxAmount).toBe(maxAfterFee);
        });
    });

    it('shows a failed signing as the submit error', async () => {
        const rendered = renderFlow({ flow: 'unstake' });

        setAmount(rendered, '10');
        await settle();
        await waitForQuote(rendered);

        const attempt = {
            sessionKey: rendered.sessionKey,
            stepId: 'unstake',
            attemptId: 'unstake-attempt',
        };

        act(() => {
            [
                stakingActions.stepSigning({ ...attempt, feeLevel: 'normal', signingStartedAt: 1 }),
                stakingActions.stepSignFailed({ ...attempt, code: 'composed-step-stale' }),
            ].forEach(action => rendered.store.dispatch(action));
        });

        expect(rendered.result.current.actions.error).toMatchObject({ kind: 'sign-failed' });
        expect(rendered.result.current.actions.isSubmitting).toBe(false);
    });

    it('plans again after a step failed on chain, and keeps the error until the next submit', async () => {
        const rendered = renderFlow({ flow: 'unstake' });

        setAmount(rendered, '10');
        await settle();
        await waitForQuote(rendered);
        await broadcastStep(rendered, 'unstake');
        act(() => {
            rendered.store.dispatch(
                stakingActions.stepFailed({
                    sessionKey: rendered.sessionKey,
                    stepId: 'unstake',
                    txid: 'tx-unstake',
                    error: { kind: 'confirmation-failed', code: null },
                }),
            );
        });
        await settle();
        await waitForQuote(rendered);

        expect(rendered.planOperation).toHaveBeenCalledTimes(2);
        expect(rendered.result.current.actions).toMatchObject({
            step: 'unstake',
            pendingTxid: null,
            error: { kind: 'confirmation-failed' },
        });

        await act(() => rendered.result.current.actions.submitAction());

        expect(rendered.result.current.actions.error).toBeNull();
    });
});

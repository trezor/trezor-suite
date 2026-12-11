/**
 * @jest-environment jsdom
 */
import { combineReducers } from '@reduxjs/toolkit';

import { type AnalyticsSharedEvents } from '@suite-common/analytics';
import { deviceInitialState } from '@suite-common/device';
import {
    StakingAdapterError,
    type StakingAmount,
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
} from '@suite-common/earn-staking-common/mocks';
import { messageSystemInitialState } from '@suite-common/message-system';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import {
    act,
    createTestCompositionRoot,
    renderHookWithStoreProvider,
    waitFor,
} from '@suite-common/test-utils';
import {
    blockchainInitialState,
    fetchAndUpdateAccountThunk,
    initialWalletSettingsState,
    stellarContractTokensInitialState,
    transactionsInitialState,
} from '@suite-common/wallet-core';
import type { FeesState } from '@suite-common/wallet-types';
import { mockGetTradedAccountKeys, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mockAnalytics } from '@trezor/analytics-uploader/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    STAKING_COMPOSE_DEBOUNCE_MS,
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
import type {
    SignStakingStepThunkDeps,
    SignStakingStepThunkState,
} from '../engine/signStakingStepThunk';
import { stakingReducer } from '../state/stakingReducer';
import { getStakingSessionKey } from '../state/stakingSessionKey';

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
}));

type HookState = PlanStakingOperationThunkState &
    ComposeStakingStepThunkState &
    SignStakingStepThunkState &
    BroadcastStakingStepThunkState &
    CancelStakingStepThunkState;
type HookDeps = ComposeStakingStepThunkDeps &
    SignStakingStepThunkDeps &
    BroadcastStakingStepThunkDeps;

const eth = mockStakingProductDescriptor();
const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });
const position = mockStakingPosition();
const oneEth = stakingAmountSchema.parse('1000000000000000000');
const twoEth = stakingAmountSchema.parse('2000000000000000000');
const composed = mockComposedStakingStep();
const sessionKey = getStakingSessionKey({
    accountKey: account.key,
    productId: eth.id,
    operation: 'stake',
});
const deviceState = {
    ...deviceInitialState,
    selectedDevice: mockSuiteDevice({ path: '1', state: { staticSessionId: 'mock@1:0' } }),
};
const feesState: FeesState = {
    [asNetworkSymbol('eth')]: {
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
};

const planFor = (amount: StakingAmount | null) =>
    mockStakingPlan({ amount, steps: [mockStakingStep({ id: 'stake', kind: 'stake' })] });

type RenderParams = Partial<UseStakingOperationParams> & {
    composeStep?: StakingProductAdapter['composeStep'];
};

const renderOperation = ({
    composeStep = mock(() => Promise.resolve(composed)),
    ...params
}: RenderParams = {}) => {
    const adapter = mockStakingProductAdapter({
        descriptor: eth,
        getPosition: mock(() => position),
        planOperation: mock(({ amount }) => Promise.resolve(planFor(amount))),
        composeStep,
        signStep: mock(() => Promise.resolve({ serializedTx: 'signed-stake', details: null })),
        broadcastStep: mock(() => Promise.resolve({ txid: 'tx-stake', pendingTransaction: null })),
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
                accounts: (state = [account]) => state,
                blockchain: (state = blockchainInitialState) => state,
                stellarContractTokens: (state = stellarContractTokensInitialState) => state,
                transactions: (state = transactionsInitialState) => state,
                settings: (state = initialWalletSettingsState) => state,
                fees: (state = feesState) => state,
            }),
            device: (state = deviceState) => state,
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
        (props: UseStakingOperationParams) => useStakingOperation(props),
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

    return { ...rendered, adapter, store: services.store };
};

type Rendered = ReturnType<typeof renderOperation>;

const waitForComposed = ({ result }: Rendered) =>
    waitFor(() => {
        expect(result.current.step?.status).toBe('composed');
    });

const settle = () => act(() => jest.advanceTimersByTimeAsync(STAKING_COMPOSE_DEBOUNCE_MS));

describe('useStakingOperation', () => {
    beforeEach(() => {
        jest.useFakeTimers();
        jest.spyOn(console, 'warn').mockImplementation(() => {});
        jest.mocked(fetchAndUpdateAccountThunk).mockClear();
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
            expect.objectContaining({ customFee: null, options: {} }),
        );
    });

    it('passes the custom fee and the step options to the compose', async () => {
        const customFee = { feePerUnit: '25', feeLimit: '220000' };
        const stepOptions = { votes: { TLuganodes: '3000000' } as never };
        const rendered = renderOperation({ customFee, stepOptions });

        await waitForComposed(rendered);

        expect(rendered.adapter.composeStep).toHaveBeenCalledWith(
            expect.objectContaining({ customFee, options: stepOptions }),
        );
        expect(rendered.result.current.step).toMatchObject({ options: stepOptions });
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

        expect(signed).toEqual({ serializedTx: 'signed-stake', details: null });
        expect(result.current.step?.status).toBe('signed');

        act(() => result.current.cancel());
        await waitFor(() => {
            expect(result.current.step?.status).toBe('composed');
        });
        expect(adapter.planOperation).toHaveBeenCalledTimes(1);

        await act(() => result.current.sign('normal'));

        expect(await act(() => result.current.broadcast())).toEqual({ txid: 'tx-stake' });
        expect(result.current.step).toBeNull();
        expect(result.current.session?.steps[0]).toMatchObject({
            status: 'done',
            txid: 'tx-stake',
        });

        act(() => result.current.discard());

        expect(store.getState().earn.staking.sessions[sessionKey]).toBeUndefined();
        expect(result.current.session).toBeNull();
    });

    it('keeps a compose failure on the step and composes again on retry', async () => {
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
                code: 'fee-estimate-failed',
            });
        });
        expect(result.current.step?.status).toBe('pending');
        expect(result.current.isComposing).toBe(false);
        expect(result.current.composedLevels).toBeNull();

        act(() => result.current.retry());

        await waitForComposed(rendered);

        expect(result.current.error).toBeNull();
    });
});

import { combineReducers } from '@reduxjs/toolkit';

import { events } from '@suite-common/analytics';
import {
    STAKING_COMPOSE_DEBOUNCE_MS,
    type StakingDep,
    getStakingSessionKey,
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
    type StakingOperation,
    type StakingProductAdapter,
    stakingAmountSchema,
} from '@suite-common/earn-staking-common';
import {
    mockComposedStakingStep,
    mockStakingErrorFeeLevel,
    mockStakingFeeLevels,
    mockStakingFinalFeeLevel,
    mockStakingPlan,
    mockStakingPosition,
    mockStakingProductAdapter,
    mockStakingProductDescriptor,
    mockStakingStep,
} from '@suite-common/earn-staking-common/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { formDraftReducer } from '@suite-common/wallet-core';
import { type FeesState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { getFormDraftKey } from '@suite-common/wallet-utils';
import { type NativeAnalyticsDep } from '@suite-native/analytics';
import { mockNativeAnalytics } from '@suite-native/analytics/mocks';
import {
    act,
    createStaticReducer,
    renderHookWithStoreProvider,
} from '@suite-native/test-utils-store';
import {
    prepareSendFormReducer,
    selectFeeLevels,
    transactionManagementActions,
} from '@suite-native/transaction-management';
import { mock } from '@trezor/dependency-injection';
import { isFinalPrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { mockActionType, mockReducer } from '@trezor/redux-utils/mocks';

import { useStakingFormOperation } from './useStakingFormOperation';
import { updateEarnSelectedFeeLevelThunk } from '../../thunks/earn/updateEarnSelectedFeeLevelThunk';
import { type EarnFormDraftPrefix } from '../../types';

let mockIsFocused = true;

jest.mock('@react-navigation/native', () => ({
    ...jest.requireActual('@react-navigation/native'),
    useIsFocused: () => mockIsFocused,
}));

jest.mock('@suite-common/wallet-core', () => ({
    ...jest.requireActual('@suite-common/wallet-core'),
    fetchAndUpdateAccountThunk: jest.fn(() => () => Promise.resolve()),
    updateFeeInfoThunk: jest.fn(() => () => Promise.resolve()),
    useFetchFeesOnce: jest.fn(),
    useRefetchFees: jest.fn(),
}));

const eth = asNetworkSymbol('eth');
const account = mockWalletAccount({ symbol: eth, availableBalance: '3000000000000000000' });
const descriptor = mockStakingProductDescriptor();
const oneEth = stakingAmountSchema.parse('1000000000000000000');
const twoEth = stakingAmountSchema.parse('2000000000000000000');

const fees = {
    [eth]: {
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
} as unknown as FeesState;

const rootReducer = combineReducers({
    // The store provider of the tests formats amounts from these.
    discreetMode: createStaticReducer({ isActive: false }),
    locale: createStaticReducer({ systemLocaleCode: 'en', appLocaleCode: 'system' }),
    wallet: combineReducers({
        settings: createStaticReducer({ localCurrency: 'usd', bitcoinAmountUnit: 0 }),
        accounts: createStaticReducer([account]),
        fees: createStaticReducer(fees),
        transactions: createStaticReducer({ transactions: {} }),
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
        NativeAnalyticsDep & { queryClient: ReturnType<typeof mockStakingQueryClient> };
};

type HookProps = Parameters<typeof useStakingFormOperation>[0];

type RenderParams = Partial<HookProps> & {
    hasPosition?: boolean;
    composeStep?: StakingProductAdapter['composeStep'];
};

const renderFormOperation = async ({
    hasPosition = false,
    composeStep = mock(() => Promise.resolve(mockComposedStakingStep())),
    ...props
}: RenderParams = {}) => {
    const planOperation = mock<StakingProductAdapter['planOperation']>(({ operation, amount }) =>
        Promise.resolve(
            mockStakingPlan({
                productId: descriptor.id,
                operation,
                amount,
                steps: [mockStakingStep()],
            }),
        ),
    );
    const adapter = mockStakingProductAdapter({ descriptor, planOperation, composeStep });
    const analytics = mockNativeAnalytics();

    const { services } = createTestCompositionRoot<HookDeps, TestState>({
        reducer: rootReducer,
        preloadedState: {
            ...rootReducer(undefined, { type: '@@init' }),
            earn: {
                staking: mockStakingState({
                    platform: 'mobile',
                    descriptors: [descriptor],
                    positions: hasPosition
                        ? {
                              [account.key]: [
                                  mockStakingPosition({
                                      productId: descriptor.id,
                                      operations: ['stake', 'unstake', 'withdraw'],
                                  }),
                              ],
                          }
                        : {},
                }),
            },
        },
        services: () => ({
            staking: mockStakingServices({
                stakingProductRepository: mockStakingProductRepository({
                    get: mock(() => adapter),
                }),
            }),
            queryClient: mockStakingQueryClient(),
            analytics,
        }),
    });

    const initialProps: HookProps = {
        accountKey: account.key,
        stakeType: 'stake',
        amount: oneEth,
        isEnabled: true,
        ...props,
    };

    const rendered = await renderHookWithStoreProvider(useStakingFormOperation, {
        services,
        initialProps,
    });

    return {
        ...rendered,
        initialProps,
        store: services.store,
        analytics,
        planOperation,
        composeStep,
    };
};

type Rendered = Awaited<ReturnType<typeof renderFormOperation>>;

const settle = () => act(() => jest.advanceTimersByTimeAsync(STAKING_COMPOSE_DEBOUNCE_MS));

const settleUntilReady = async ({ result }: Rendered) => {
    await settle();

    expect(result.current.isFeeReady).toBe(true);
};

const getSession = ({ store }: Rendered, operation: StakingOperation) =>
    selectStakingSession(
        store.getState(),
        getStakingSessionKey({ accountKey: account.key, productId: descriptor.id, operation }),
    );

const pickFeeLevel = ({ store, result }: Rendered, feeLevelLabel: 'low' | 'normal' | 'high') =>
    act(() =>
        store.dispatch(
            updateEarnSelectedFeeLevelThunk({
                accountKey: account.key,
                feeLevelLabel,
                formDraftKey: result.current.fees.formDraftKey,
            }),
        ),
    );

describe('useStakingFormOperation', () => {
    beforeEach(() => {
        mockIsFocused = true;
        jest.useFakeTimers();
        jest.spyOn(console, 'warn').mockImplementation(() => {});
    });

    afterEach(async () => {
        await act(() => jest.runOnlyPendingTimersAsync());
        jest.useRealTimers();
        jest.restoreAllMocks();
    });

    it('prices the stake of the form and gives the fee selector its levels', async () => {
        const rendered = await renderFormOperation();

        await settleUntilReady(rendered);

        expect(rendered.planOperation).toHaveBeenCalledWith(
            expect.objectContaining({ operation: 'stake', amount: oneEth }),
        );
        expect(selectFeeLevels(rendered.store.getState())).toMatchObject({
            low: { type: 'final', fee: '220000000000000' },
            normal: { type: 'final', fee: '462000000000000' },
            high: { type: 'final', fee: '660000000000000' },
        });
        expect(rendered.result.current.fees).toMatchObject({
            selectedFee: 'normal',
            isComposingFeeLevels: false,
            hasFeeEstimationError: false,
        });
        expect(rendered.result.current.feeInBaseUnits).toBe('462000000000000');
    });

    it.each<[EarnFormDraftPrefix, StakingOperation]>([
        ['unstake', 'unstake'],
        ['claim', 'withdraw'],
    ])(
        'runs a mobile %s as the %s of the product holding the position',
        async (stakeType, operation) => {
            const rendered = await renderFormOperation({
                stakeType,
                amount: stakeType === 'claim' ? null : oneEth,
                hasPosition: true,
            });

            await settleUntilReady(rendered);

            expect(rendered.planOperation).toHaveBeenCalledWith(
                expect.objectContaining({ operation }),
            );
            expect(getSession(rendered, operation)).toMatchObject({
                plan: { productId: descriptor.id, operation },
            });
        },
    );

    it('prepares nothing to unstake for an account without a position', async () => {
        const rendered = await renderFormOperation({ stakeType: 'unstake' });

        await settle();

        expect(rendered.planOperation).not.toHaveBeenCalled();
        expect(rendered.result.current.isFeeReady).toBe(false);
    });

    it('prices a changed amount anew and shows no fee of the earlier one meanwhile', async () => {
        const rendered = await renderFormOperation();

        await settleUntilReady(rendered);
        await rendered.rerender({ ...rendered.initialProps, amount: twoEth });

        expect(rendered.result.current.isFeeReady).toBe(false);
        expect(selectFeeLevels(rendered.store.getState())).toEqual({});

        await settleUntilReady(rendered);

        expect(rendered.planOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ amount: twoEth }),
        );
    });

    it('prepares nothing while the form has nothing valid to stake', async () => {
        const rendered = await renderFormOperation({ amount: null, isEnabled: false });

        await settle();

        expect(rendered.planOperation).not.toHaveBeenCalled();
        expect(rendered.result.current.fees.isComposingFeeLevels).toBe(false);
    });

    it('is ready at the level picked in the fee selector, without pricing again', async () => {
        const rendered = await renderFormOperation();

        await settleUntilReady(rendered);
        await pickFeeLevel(rendered, 'high');
        await settle();

        expect(rendered.result.current.fees.selectedFee).toBe('high');
        expect(rendered.result.current.feeInBaseUnits).toBe('660000000000000');
        expect(rendered.composeStep).toHaveBeenCalledTimes(1);
    });

    it('has the engine price a custom fee the fee selector confirmed', async () => {
        const customLevel = mockStakingFinalFeeLevel({
            fee: stakingAmountSchema.parse('9000000000000000'),
            totalSpent: stakingAmountSchema.parse('1009000000000000000'),
            feePerUnit: '30',
            feeLimit: '300000',
        });
        const composeStep = mock<StakingProductAdapter['composeStep']>(({ customFee }) =>
            Promise.resolve(
                mockComposedStakingStep({
                    feeLevels: mockStakingFeeLevels(
                        customFee === null ? {} : { custom: customLevel },
                    ),
                }),
            ),
        );
        const rendered = await renderFormOperation({ composeStep });

        await settleUntilReady(rendered);

        const preview = rendered.result.current.fees.getCustomFeeLevel?.({
            label: 'custom',
            blocks: -1,
            feePerUnit: '30',
            feeLimit: '300000',
        });

        if (!isFinalPrecomposedTransaction(preview)) throw new Error('Expected a priced preview');

        expect(preview.fee).toBe('9000000000000000');

        // What the selector does when the user confirms the custom fee it previewed.
        await act(async () => {
            rendered.store.dispatch(
                transactionManagementActions.storeCustomFeeLevel({ feeLevel: preview }),
            );
            await rendered.store.dispatch(
                updateEarnSelectedFeeLevelThunk({
                    accountKey: account.key,
                    feeLevelLabel: 'custom',
                    feePerUnit: '30',
                    feeLimit: '300000',
                    formDraftKey: rendered.result.current.fees.formDraftKey,
                }),
            );
        });

        expect(rendered.result.current.fees.selectedFee).toBe('custom');
        expect(rendered.result.current.isFeeReady).toBe(false);

        await settleUntilReady(rendered);

        expect(rendered.composeStep).toHaveBeenLastCalledWith(
            expect.objectContaining({ customFee: { feePerUnit: '30', feeLimit: '300000' } }),
        );
        expect(rendered.result.current.feeInBaseUnits).toBe('9000000000000000');
    });

    it('holds its quote while another screen covers the form', async () => {
        const rendered = await renderFormOperation();

        await settleUntilReady(rendered);

        mockIsFocused = false;
        await rendered.rerender({ ...rendered.initialProps, amount: twoEth });
        await settle();

        expect(rendered.planOperation).toHaveBeenCalledTimes(1);
        expect(getSession(rendered, 'stake')).toMatchObject({ plan: { amount: oneEth } });
        expect(selectFeeLevels(rendered.store.getState())).toMatchObject({
            normal: { type: 'final' },
        });
        expect(rendered.result.current.isFeeReady).toBe(false);
    });

    it('offers a retry when the operation cannot be priced, and reports it', async () => {
        const composeStep = mock<StakingProductAdapter['composeStep']>(() =>
            Promise.reject(new Error('backend down')),
        );
        const rendered = await renderFormOperation({ composeStep });

        await settle();
        expect(rendered.result.current.fees.hasFeeEstimationError).toBe(true);

        expect(rendered.result.current.isFeeReady).toBe(false);
        expect(rendered.analytics.report).toHaveBeenCalledWith({
            type: events.yieldInteractionEvent.name,
            payload: {
                element: 'fee-estimation-error-banner',
                value: 'stake',
                networkSymbol: eth,
                feeFailure: 'unexpected',
            },
        });

        composeStep.mockImplementation(() => Promise.resolve(mockComposedStakingStep()));
        await act(() => rendered.result.current.fees.retryFeeEstimation());
        await settleUntilReady(rendered);

        expect(rendered.result.current.fees.hasFeeEstimationError).toBe(false);
    });

    it('leaves a level the balance cannot pay to the fee selector, which names it', async () => {
        const composeStep = mock<StakingProductAdapter['composeStep']>(() =>
            Promise.resolve(
                mockComposedStakingStep({
                    feeLevels: mockStakingFeeLevels({ normal: mockStakingErrorFeeLevel() }),
                }),
            ),
        );
        const rendered = await renderFormOperation({ composeStep });

        await settle();
        expect(rendered.result.current.fees.isComposingFeeLevels).toBe(false);

        expect(rendered.result.current.fees.hasFeeEstimationError).toBe(false);
        expect(rendered.result.current.isFeeReady).toBe(false);
        expect(selectFeeLevels(rendered.store.getState()).normal).toMatchObject({
            type: 'error',
            error: 'AMOUNT_NOT_ENOUGH_CURRENCY_FEE',
        });
    });

    it('leaves nothing behind when the form is left', async () => {
        const rendered = await renderFormOperation();
        const formDraftKey = getFormDraftKey('stake', account.key);

        await settleUntilReady(rendered);

        expect(rendered.store.getState().wallet.formDrafts[formDraftKey]).toBeDefined();

        await rendered.unmount();
        await settle();

        const state = rendered.store.getState();

        expect(selectFeeLevels(state)).toEqual({});
        expect(state.wallet.formDrafts[formDraftKey]).toBeUndefined();
        expect(getSession(rendered, 'stake')).toBeNull();
    });
});

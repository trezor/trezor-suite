import '@suite-common/test-utils/globalOverrides';

import { type Reducer } from '@reduxjs/toolkit';
import { act, waitFor } from '@testing-library/react';

import { type StakingDep, stakingActions, stakingReducer } from '@suite-common/earn-staking';
import {
    mockStakingProductRepository,
    mockStakingQueryClient,
    mockStakingServices,
} from '@suite-common/earn-staking/mocks';
import { type StakingPosition } from '@suite-common/earn-staking-common';
import { mockStakingProductAdapter } from '@suite-common/earn-staking-common/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { formDraftActions } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mock } from '@trezor/dependency-injection';
import { fromEther, simulateUnstake } from '@trezor/network-ethereum-suite-common';
import { createDeferred } from '@trezor/utils';

import {
    adaAccount,
    adaEverstakeProduct,
    amount,
    createStakingTestState,
    ethAccount,
    ethProduct,
    mockPosition,
    solAccount,
    solProduct,
} from '#src/components/earn/staking/stakingTestState';
import { renderHookWithProviders, settlePendingUpdates } from '#src/support/test-utils/hooksHelper';

import { useWithdrawalForm } from './useWithdrawalForm';
import { type MockSuiteState } from '../../../mocks/mockInitialAppState';

// The staking operation of the form reaches the engine; the reads under test do not.
const mockUseStakingFormOperation = jest.fn();

jest.mock('./useStakingFormOperation', () => ({
    useStakingFormOperation: (params: unknown) => mockUseStakingFormOperation(params),
}));
jest.mock('@trezor/network-ethereum-suite-common', () => ({
    ...jest.requireActual('@trezor/network-ethereum-suite-common'),
    simulateUnstake: jest.fn().mockResolvedValue(null),
}));

const zeroBalances = {
    staked: amount('0'),
    pending: amount('0'),
    unstaking: amount('0'),
    withdrawable: amount('0'),
    rewards: amount('0'),
};

// The bounds of an unstake as every product answers them: up to the staked balance.
const stakingServices = () =>
    mockStakingServices({
        stakingProductRepository: mockStakingProductRepository({
            get: mock(() =>
                mockStakingProductAdapter({
                    getAmountBounds: mock(({ position }) => ({
                        min: amount('1'),
                        max: position?.balances.staked ?? amount('0'),
                    })),
                }),
            ),
        }),
    });

const renderForm = (account: Account, position: StakingPosition | null) => {
    const { services } = createTestCompositionRoot<{ services: StakingDep }, MockSuiteState>({
        preloadedState: createStakingTestState({
            accounts: [account],
            positions: position === null ? {} : { [account.key]: [position] },
        }),
        services: () => ({ staking: stakingServices() }),
    });

    return renderHookWithProviders(services, () => useWithdrawalForm({ account }), {
        queryClient: mockStakingQueryClient(),
    });
};

const stakedEthPosition = (staked: string) =>
    mockPosition(ethProduct.id, {
        balances: { ...zeroBalances, staked: amount(staked) },
        operations: ['stake', 'unstake'],
    });

// The position syncs must reach the staking slice; the rest of the state stays.
const renderFormWithPositionSync = (staked: string) => {
    const initialState = createStakingTestState({
        accounts: [ethAccount],
        positions: { [ethAccount.key]: [stakedEthPosition(staked)] },
    });
    const reducer: Reducer<MockSuiteState> = (state = initialState, action) => ({
        ...state,
        earn: { ...state.earn, staking: stakingReducer(state.earn.staking, action) },
    });
    const { services } = createTestCompositionRoot<{ services: StakingDep }, MockSuiteState>({
        preloadedState: initialState,
        reducer,
        services: () => ({ staking: stakingServices() }),
    });
    const rendered = renderHookWithProviders(
        services,
        () => useWithdrawalForm({ account: ethAccount }),
        { queryClient: mockStakingQueryClient() },
    );

    const syncStakedBalance = (nextStaked: string) =>
        act(() => {
            services.store.dispatch(
                stakingActions.positionsSynced({
                    accountKey: ethAccount.key,
                    positions: [stakedEthPosition(nextStaked)],
                    transactions: {},
                }),
            );
        });

    return { ...rendered, syncStakedBalance };
};

// Records the drafts the form stores; the state itself stays as it was.
const renderFormWithDrafts = () => {
    const initialState = createStakingTestState({
        accounts: [ethAccount],
        positions: { [ethAccount.key]: [stakedEthPosition('2000000000000000000')] },
    });
    const storedDrafts: unknown[] = [];
    const reducer: Reducer<MockSuiteState> = (state = initialState, action) => {
        if (formDraftActions.storeDraft.match(action)) storedDrafts.push(action.payload.formDraft);

        return state;
    };
    const { services } = createTestCompositionRoot<{ services: StakingDep }, MockSuiteState>({
        preloadedState: initialState,
        reducer,
        services: () => ({ staking: stakingServices() }),
    });
    const rendered = renderHookWithProviders(
        services,
        () => useWithdrawalForm({ account: ethAccount }),
        { queryClient: mockStakingQueryClient() },
    );

    return { ...rendered, storedDrafts };
};

const DRAFT_SAVE_DELAY_MS = 200;

describe('useWithdrawalForm', () => {
    beforeEach(() => {
        mockUseStakingFormOperation.mockReset().mockReturnValue({
            composedLevels: undefined,
            selectedFee: 'normal',
            feeInfo: undefined,
            changeFeeLevel: jest.fn(),
            isComposing: false,
            hasComposeError: false,
            retryPreparation: jest.fn(),
            canSubmit: false,
            isCustomFeeValid: true,
            isSubmitting: false,
            submit: jest.fn(),
            discard: jest.fn(),
        });
    });

    it('unstakes a typed amount from the product that holds the position', async () => {
        const { result } = renderForm(ethAccount, stakedEthPosition('2000000000000000000'));

        await act(() => result.current.setRatioAmount(4));

        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({
                productId: ethProduct.id,
                operation: 'unstake',
                amount: '500000000000000000',
                isEnabled: true,
            }),
        );

        await settlePendingUpdates();
    });

    it('plans no unstake above the staked balance', async () => {
        const { result } = renderForm(ethAccount, stakedEthPosition('2000000000000000000'));

        await act(() => result.current.onCryptoAmountChange('2.5'));

        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ isEnabled: false }),
        );

        await settlePendingUpdates();
    });

    it('unstakes a Cardano delegation whole, without an amount', async () => {
        renderForm(
            adaAccount,
            mockPosition(adaEverstakeProduct.id, {
                balances: { ...zeroBalances, staked: amount('102000000') },
                operations: ['unstake'],
            }),
        );

        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({
                productId: adaEverstakeProduct.id,
                operation: 'unstake',
                amount: null,
                isEnabled: true,
            }),
        );

        await settlePendingUpdates();
    });

    it('lets an Ethereum position unstake its staked balance, restaked rewards included', async () => {
        const { result } = renderForm(
            ethAccount,
            mockPosition(ethProduct.id, {
                balances: {
                    ...zeroBalances,
                    staked: amount('2012000000000000000'),
                    rewards: amount('12000000000000000'),
                },
                operations: ['stake', 'unstake'],
            }),
        );

        expect(result.current.unstakableBalance).toBe('2.012');
        expect(result.current.amountLimits).toEqual({
            currency: 'eth',
            maxCrypto: '2.012',
            maxFiat: '6036.00',
        });
        expect(result.current.getValues('cryptoInput')).toBe('2.012');

        await settlePendingUpdates();
    });

    it('lets a Solana position unstake its active stake', async () => {
        const { result } = renderForm(
            solAccount,
            mockPosition(solProduct.id, {
                balances: { ...zeroBalances, staked: amount('2500000000') },
                operations: ['stake', 'unstake'],
            }),
        );

        expect(result.current.unstakableBalance).toBe('2.5');
        expect(result.current.amountLimits.maxCrypto).toBe('2.5');

        await settlePendingUpdates();
    });

    it('lets a Cardano delegation unstake the delegated balance, reward balance included', async () => {
        const { result } = renderForm(
            adaAccount,
            mockPosition(adaEverstakeProduct.id, {
                lockup: 'liquid',
                balances: {
                    ...zeroBalances,
                    staked: amount('100056398'),
                    rewards: amount('56398'),
                },
                operations: ['unstake', 'claim', 'vote'],
            }),
        );

        expect(result.current.unstakableBalance).toBe('100.056398');
        expect(result.current.isCardanoBalanceEmpty).toBe(false);

        await settlePendingUpdates();
    });

    it('blocks a Cardano unstake while nothing is spendable, whatever the reward balance', async () => {
        const { result } = renderForm(
            { ...adaAccount, availableBalance: '0', formattedBalance: '0' },
            mockPosition(adaEverstakeProduct.id, {
                lockup: 'liquid',
                balances: { ...zeroBalances, staked: amount('56398'), rewards: amount('56398') },
                operations: ['unstake', 'claim', 'vote'],
            }),
        );

        expect(result.current.unstakableBalance).toBe('0.056398');
        expect(result.current.isCardanoBalanceEmpty).toBe(true);

        await settlePendingUpdates();
    });

    it('offers nothing to unstake without a position', async () => {
        const { result } = renderForm(ethAccount, null);

        expect(result.current.unstakableBalance).toBe('0');
        expect(result.current.amountLimits.maxCrypto).toBe('0');

        await settlePendingUpdates();
    });

    it('keeps a typed amount when the account object updates with the same values', async () => {
        const position = mockPosition(ethProduct.id, {
            balances: { ...zeroBalances, staked: amount('2000000000000000000') },
            operations: ['stake', 'unstake'],
        });
        const { services } = createTestCompositionRoot<{ services: StakingDep }, MockSuiteState>({
            preloadedState: createStakingTestState({
                accounts: [ethAccount],
                positions: { [ethAccount.key]: [position] },
            }),
            services: () => ({ staking: stakingServices() }),
        });
        const { result, rerender } = renderHookWithProviders(services, useWithdrawalForm, {
            queryClient: mockStakingQueryClient(),
            initialProps: { account: ethAccount },
        });

        await act(() => result.current.setRatioAmount(4));
        expect(result.current.getValues('cryptoInput')).toBe('0.5');

        rerender({ account: { ...ethAccount } });

        expect(result.current.getValues('cryptoInput')).toBe('0.5');
    });

    it('keeps a typed amount when the staked balance changes', async () => {
        const { result, syncStakedBalance } = renderFormWithPositionSync('2000000000000000000');

        await act(() => result.current.setRatioAmount(4));
        expect(result.current.getValues('cryptoInput')).toBe('0.5');

        await syncStakedBalance('2010000000000000000');

        expect(result.current.unstakableBalance).toBe('2.01');
        expect(result.current.getValues('cryptoInput')).toBe('0.5');
        expect(result.current.getValues('outputs.0.amount')).toBe('0.5');
    });

    it('follows the staked balance while nothing was typed', async () => {
        const { result, syncStakedBalance } = renderFormWithPositionSync('2000000000000000000');

        await syncStakedBalance('3000000000000000000');

        expect(result.current.getValues('cryptoInput')).toBe('3');
        expect(result.current.getValues('outputs.0.amount')).toBe('3');
    });

    describe('instant Ethereum unstake estimate', () => {
        type UnstakeEstimate = Awaited<ReturnType<typeof simulateUnstake>>;

        const mockSimulateUnstake = jest.mocked(simulateUnstake);
        const position = stakedEthPosition('2000000000000000000');

        afterEach(() => {
            mockSimulateUnstake.mockReset().mockResolvedValue(null);
        });

        it('clears the old estimate while the new simulation runs, even if it fails', async () => {
            const pendingEstimate = createDeferred<UnstakeEstimate>();
            const estimatesByAmount = new Map([
                ['2', Promise.resolve(fromEther('0.75').toEther())],
                ['0.5', pendingEstimate.promise],
                ['1', Promise.resolve(fromEther('0.25').toEther())],
            ]);
            mockSimulateUnstake.mockImplementation(
                ({ amount: requestedAmount }) =>
                    estimatesByAmount.get(requestedAmount) ?? Promise.resolve(null),
            );
            const { result } = renderForm(ethAccount, position);

            await waitFor(() => expect(result.current.approximatedInstantEthAmount).toBe('0.75'));

            await act(() => result.current.setRatioAmount(4));

            expect(result.current.approximatedInstantEthAmount).toBeNull();

            await waitFor(() =>
                expect(mockSimulateUnstake).toHaveBeenCalledWith(
                    expect.objectContaining({ amount: '0.5' }),
                ),
            );
            await act(() => pendingEstimate.reject(new Error('execution reverted')));
            expect(result.current.approximatedInstantEthAmount).toBeNull();

            await act(() => result.current.setRatioAmount(2));

            await waitFor(() => expect(result.current.approximatedInstantEthAmount).toBe('0.25'));
        });

        it('estimates nothing for an amount the position cannot unstake, and again once it can', async () => {
            mockSimulateUnstake.mockResolvedValue(fromEther('0.75').toEther());
            const { result } = renderForm(ethAccount, position);

            await waitFor(() => expect(result.current.approximatedInstantEthAmount).toBe('0.75'));

            await act(() => result.current.onCryptoAmountChange('2.5'));
            expect(result.current.approximatedInstantEthAmount).toBeNull();

            mockSimulateUnstake.mockResolvedValue(fromEther('0.5').toEther());
            await act(() => result.current.onCryptoAmountChange('1'));

            await waitFor(() => expect(result.current.approximatedInstantEthAmount).toBe('0.5'));
        });

        it('keeps the estimate for the latest amount when an older simulation finishes late', async () => {
            const previousEstimate = fromEther('0.75').toEther();
            const pendingEstimate = createDeferred<UnstakeEstimate>();
            mockSimulateUnstake.mockImplementation(({ amount: requestedAmount }) =>
                requestedAmount === '2'
                    ? pendingEstimate.promise
                    : Promise.resolve(fromEther('0.25').toEther()),
            );
            const { result } = renderForm(ethAccount, position);

            await waitFor(() =>
                expect(mockSimulateUnstake).toHaveBeenCalledWith(
                    expect.objectContaining({ amount: '2' }),
                ),
            );
            await act(() => result.current.setRatioAmount(2));

            await waitFor(() => expect(result.current.approximatedInstantEthAmount).toBe('0.25'));

            await act(() => pendingEstimate.resolve(previousEstimate));

            expect(result.current.approximatedInstantEthAmount).toBe('0.25');
        });
    });

    it('sets a ratio of the staked balance', async () => {
        const { result } = renderForm(
            ethAccount,
            mockPosition(ethProduct.id, {
                balances: { ...zeroBalances, staked: amount('2000000000000000000') },
                operations: ['stake', 'unstake'],
            }),
        );

        await act(() => result.current.setRatioAmount(4));

        expect(result.current.getValues('cryptoInput')).toBe('0.5');
    });

    describe('draft', () => {
        beforeEach(() => jest.useFakeTimers());
        afterEach(() => jest.useRealTimers());

        const typeAmountAndWait = async (
            result: ReturnType<typeof renderFormWithDrafts>['result'],
        ) => {
            await act(() => result.current.onCryptoAmountChange('1'));
            act(() => {
                jest.advanceTimersByTime(DRAFT_SAVE_DELAY_MS);
            });
        };

        it('keeps a typed amount', async () => {
            const { result, storedDrafts } = renderFormWithDrafts();

            await typeAmountAndWait(result);

            expect(storedDrafts.at(-1)).toMatchObject({ cryptoInput: '1' });
        });

        it('keeps nothing while the custom fee of the form is invalid', async () => {
            mockUseStakingFormOperation.mockReturnValue({
                ...mockUseStakingFormOperation(),
                isCustomFeeValid: false,
            });

            const { result, storedDrafts } = renderFormWithDrafts();

            await typeAmountAndWait(result);

            expect(storedDrafts).toEqual([]);
        });
    });
});

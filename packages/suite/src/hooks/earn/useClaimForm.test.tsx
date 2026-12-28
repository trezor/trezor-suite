import '@suite-common/test-utils/globalOverrides';

import { type StakingDep } from '@suite-common/earn-staking';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import { type StakingPosition } from '@suite-common/earn-staking-common';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type Account } from '@suite-common/wallet-types';

import {
    ZERO_BALANCES,
    adaAccount,
    adaFiveBinariesProduct,
    amount,
    createStakingTestState,
    ethAccount,
    ethProduct,
    mockPosition,
    solAccount,
    solProduct,
} from '#src/components/earn/staking/stakingTestState';
import { renderHookWithProviders } from '#src/support/test-utils/hooksHelper';

import { useClaimForm } from './useClaimForm';
import { type MockSuiteState } from '../../../mocks/mockInitialAppState';

// The staking operation of the form reaches the engine; what the form asks of it does not.
const mockUseStakingFormOperation = jest.fn();

jest.mock('./useStakingFormOperation', () => ({
    useStakingFormOperation: (params: unknown) => mockUseStakingFormOperation(params),
}));

const renderForm = (account: Account, position: StakingPosition | null) => {
    const { services } = createTestCompositionRoot<{ services: StakingDep }, MockSuiteState>({
        preloadedState: createStakingTestState({
            accounts: [account],
            positions: position === null ? {} : { [account.key]: [position] },
        }),
        services: () => ({ staking: mockStakingServices() }),
    });

    return renderHookWithProviders(services, () => useClaimForm({ account }), {
        queryClient: mockStakingQueryClient(),
    });
};

describe('useClaimForm', () => {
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
            isSubmitting: false,
            submit: jest.fn(),
            discard: jest.fn(),
        });
    });

    it('withdraws the unstaked principal of an Ethereum position, without an amount', () => {
        const { result } = renderForm(
            ethAccount,
            mockPosition(ethProduct.id, {
                balances: { ...ZERO_BALANCES, withdrawable: amount('500000000000000000') },
                operations: ['stake', 'withdraw'],
            }),
        );

        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({
                productId: ethProduct.id,
                operation: 'withdraw',
                amount: null,
                isEnabled: true,
            }),
        );
        expect(result.current.operation).toBe('withdraw');
    });

    it('claims the rewards of a Cardano delegation from the product that holds it', () => {
        const { result } = renderForm(
            adaAccount,
            mockPosition(adaFiveBinariesProduct.id, {
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount('100056398'),
                    rewards: amount('56398'),
                },
                operations: ['unstake', 'claim', 'vote'],
            }),
        );

        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({
                productId: adaFiveBinariesProduct.id,
                operation: 'claim',
                amount: null,
                isEnabled: true,
            }),
        );
        expect(result.current.productId).toBe(adaFiveBinariesProduct.id);
    });

    it('plans nothing while the position does not offer the claim', () => {
        renderForm(
            solAccount,
            mockPosition(solProduct.id, {
                balances: { ...ZERO_BALANCES, staked: amount('1000000000') },
                operations: ['stake', 'unstake'],
            }),
        );

        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ operation: 'withdraw', isEnabled: false }),
        );
    });

    it('plans nothing for an account without a position', () => {
        renderForm(solAccount, null);

        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ isEnabled: false }),
        );
    });
});

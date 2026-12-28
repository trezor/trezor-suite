import '@suite-common/test-utils/globalOverrides';

import { act } from '@testing-library/react';

import { type StakingDep } from '@suite-common/earn-staking';
import { mockStakingQueryClient, mockStakingServices } from '@suite-common/earn-staking/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { CARDANO_EVERSTAKE_DREP } from '@suite-common/wallet-constants';
import { type Account } from '@suite-common/wallet-types';
import { mockCardanoStakingAccount } from '@suite-common/wallet-types/mocks';

import {
    ZERO_BALANCES,
    adaEverstakeProduct,
    amount,
    createStakingTestState,
    mockPosition,
} from '#src/components/earn/staking/stakingTestState';
import { renderHookWithProviders } from '#src/support/test-utils/hooksHelper';

import { useChangeDelegateForm } from './useChangeDelegateForm';
import { type MockSuiteState } from '../../../mocks/mockInitialAppState';

// The staking operation of the form reaches the engine; what the form asks of it does not.
const mockUseStakingFormOperation = jest.fn();

jest.mock('../earn/useStakingFormOperation', () => ({
    useStakingFormOperation: (params: unknown) => mockUseStakingFormOperation(params),
}));

const KEY_DREP_ID = 'drep1yfpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsqdglp';

// A key delegated to an Everstake pool that lets the Everstake DRep vote.
const everstakeVoter = mockCardanoStakingAccount('everstake');

type RenderParams = {
    account?: Account;
    drep?: string;
};

const renderForm = ({ account = everstakeVoter, drep }: RenderParams = {}) => {
    const { services } = createTestCompositionRoot<{ services: StakingDep }, MockSuiteState>({
        preloadedState: createStakingTestState({
            accounts: [account],
            positions: {
                [account.key]: [
                    mockPosition(adaEverstakeProduct.id, {
                        balances: { ...ZERO_BALANCES, staked: amount('100000000') },
                        operations: ['unstake', 'vote'],
                    }),
                ],
            },
        }),
        services: () => ({ staking: mockStakingServices() }),
    });

    return renderHookWithProviders(services, () => useChangeDelegateForm({ account, drep }), {
        queryClient: mockStakingQueryClient(),
    });
};

describe('useChangeDelegateForm', () => {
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

    it('opens on the vote the key has, which is no change to plan', () => {
        const { result } = renderForm();

        expect(result.current.votingOption).toEqual({ type: 'current' });
        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({
                productId: adaEverstakeProduct.id,
                operation: 'vote',
                amount: null,
                isEnabled: false,
            }),
        );
    });

    it('plans a vote for the DRep the user picks', () => {
        const { result } = renderForm();

        act(() => result.current.setVotingOption({ type: 'abstain' }));

        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({
                operation: 'vote',
                options: { drep: 'drep_always_abstain' },
                isEnabled: true,
            }),
        );
        expect(result.current.isCurrentDelegate).toBe(false);
    });

    it('plans no vote for the DRep the key already delegates to', () => {
        const { result } = renderForm();

        act(() => result.current.setVotingOption({ type: 'everstake' }));

        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ isEnabled: false }),
        );
        expect(result.current.isCurrentDelegate).toBe(true);

        act(() =>
            result.current.setVotingOption({
                type: 'another_drep',
                drepId: CARDANO_EVERSTAKE_DREP.bech32,
            }),
        );

        expect(result.current.isCurrentDelegate).toBe(true);
    });

    it('plans no vote for a DRep id that is not valid', () => {
        const { result } = renderForm();

        act(() => result.current.setVotingOption({ type: 'another_drep', drepId: 'drep1abc' }));

        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ isEnabled: false }),
        );
        expect(result.current.isCurrentDelegate).toBe(false);
    });

    it('returns to the vote a cancelled signing was made for', () => {
        const { result } = renderForm({ drep: KEY_DREP_ID });

        expect(result.current.votingOption).toEqual({ type: 'another_drep', drepId: KEY_DREP_ID });
        expect(mockUseStakingFormOperation).toHaveBeenLastCalledWith(
            expect.objectContaining({ options: { drep: KEY_DREP_ID }, isEnabled: true }),
        );
    });
});

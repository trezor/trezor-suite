import '@suite-common/test-utils/globalOverrides';

import { type PropsWithChildren, useEffect } from 'react';

import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { type FeesProps } from '@suite/fees';
import { messages } from '@suite/intl';
import { stakingActions } from '@suite-common/earn-staking';
import { type StakingPosition } from '@suite-common/earn-staking-common';
import { type Account } from '@suite-common/wallet-types';
import { MOCK_CARDANO_EVERSTAKE_POOL } from '@suite-common/wallet-types/mocks';
import {
    type PrecomposedLevels,
    type PrecomposedTransactionFinal,
} from '@trezor/network-module-suite-common-types';

import {
    ZERO_BALANCES,
    adaAccount,
    adaEverstakeProduct,
    amount,
    createStakingTestState,
    ethAccount,
    ethProduct,
    mockPosition,
    renderStakingTestComponent,
    solAccount,
    solProduct,
} from '#src/components/earn/staking/stakingTestState';

import { EarnClaimModal } from './EarnClaimModal';

// The staking operation of the form reaches the engine; what the modal shows of it does not.
const mockUseStakingFormOperation = jest.fn();
const mockDiscard = jest.fn();
const mockFees = jest.fn<null, [FeesProps]>(() => null);

jest.mock('#src/hooks/earn/useStakingFormOperation', () => ({
    useStakingFormOperation: (params: unknown) => mockUseStakingFormOperation(params),
}));
jest.mock('@suite/fees', () => ({
    ...jest.requireActual('@suite/fees'),
    Fees: (props: FeesProps) => mockFees(props),
}));
jest.mock(
    '#src/components/suite/modals/ReduxModal/UserContextModal/SolanaStakingLimitBanner',
    () => ({
        SolanaStakingLimitBanner: () => null,
    }),
);
jest.mock('@suite/form', () => ({
    Form: ({ children }: PropsWithChildren) => <form>{children}</form>,
}));

const renderModal = (
    account: Account,
    position: StakingPosition,
    disabledFeatures: readonly string[] = [],
) =>
    renderStakingTestComponent(<EarnClaimModal account={account} />, {
        state: createStakingTestState({
            accounts: [account],
            positions: { [account.key]: [position] },
            disabledFeatures,
        }),
    });

const ABSTAIN_DREP_ID = 'drep_always_abstain';

// An Everstake delegation that votes to abstain: with a DRep delegated, the product offers the claim.
const mockCardanoPosition = (overrides: Partial<StakingPosition> = {}) =>
    mockPosition(adaEverstakeProduct.id, {
        lockup: 'liquid',
        balances: {
            ...ZERO_BALANCES,
            staked: amount('100056398'),
            rewards: amount('56398'),
        },
        operations: ['unstake', 'claim', 'vote'],
        details: {
            kind: 'cardano-delegation',
            poolId: MOCK_CARDANO_EVERSTAKE_POOL,
            drep: { id: ABSTAIN_DREP_ID, hasScript: false },
            voteDelegation: { kind: 'abstain', drepId: ABSTAIN_DREP_ID },
        },
        ...overrides,
    });

const withdrawableSolPosition = () =>
    mockPosition(solProduct.id, {
        balances: {
            ...ZERO_BALANCES,
            staked: amount('1000000000'),
            withdrawable: amount('1500000000'),
        },
        operations: ['stake', 'unstake', 'withdraw'],
    });

const FINAL_LEVEL: PrecomposedTransactionFinal = {
    type: 'final',
    fee: '5000',
    feePerByte: '0',
    bytes: 0,
    totalSpent: '5000',
    max: undefined,
    inputs: [],
    outputs: [],
    outputsPermutation: [],
};

type FormOperationParams = {
    isEnabled: boolean;
};

// The engine composes, and lets the form submit, only what the form enabled.
const mockFormOperation = (composedLevels: PrecomposedLevels | undefined) =>
    mockUseStakingFormOperation.mockImplementation(({ isEnabled }: FormOperationParams) => ({
        composedLevels: isEnabled ? composedLevels : undefined,
        selectedFee: 'normal',
        feeInfo: undefined,
        changeFeeLevel: jest.fn(),
        isComposing: false,
        hasComposeError: false,
        retryPreparation: jest.fn(),
        canSubmit: isEnabled && composedLevels?.normal?.type === 'final',
        isSubmitting: false,
        submit: jest.fn(),
        discard: mockDiscard,
    }));

type RefusedFormOperationParams = {
    methods: { setError: (field: 'cryptoInput', error: { type: string; message: string }) => void };
};

// A level error the engine names lands on the form, as the glue hook puts it there.
const useRefusedFormOperation = ({ methods: { setError } }: RefusedFormOperationParams) => {
    useEffect(() => {
        setError('cryptoInput', { type: 'compose', message: 'Not enough ETH' });
    }, [setError]);

    return {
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
        discard: mockDiscard,
    };
};

describe('EarnClaimModal', () => {
    beforeEach(() => {
        mockDiscard.mockReset();
        mockFees.mockClear();
        mockUseStakingFormOperation.mockReset();
        mockFormOperation({ normal: FINAL_LEVEL });
    });

    it('claims the unstaked principal of an Ethereum position', async () => {
        renderModal(
            ethAccount,
            mockPosition(ethProduct.id, {
                balances: {
                    ...ZERO_BALANCES,
                    staked: amount('1000000000000000000'),
                    withdrawable: amount('500000000000000000'),
                },
                operations: ['stake', 'unstake', 'withdraw'],
            }),
        );

        expect(
            await screen.findByTestId('@staking/claim-modal/amount-with-symbol'),
        ).toHaveTextContent('0.5 ETH');
    });

    it('updates an open Solana claim after the claimable stake disappears', async () => {
        const { store } = renderModal(solAccount, withdrawableSolPosition());

        expect(
            await screen.findByTestId('@staking/claim-modal/amount-with-symbol'),
        ).toHaveTextContent('1.5 SOL');
        expect(screen.getByTestId('@staking/claim-modal/continue-button')).toBeEnabled();

        act(() => {
            store.dispatch(
                stakingActions.positionsSynced({
                    accountKey: solAccount.key,
                    positions: [],
                    transactions: {},
                }),
            );
        });

        expect(screen.getByTestId('@staking/claim-modal/amount-with-symbol')).toHaveTextContent(
            '0 SOL',
        );
        expect(screen.getByTestId('@staking/claim-modal/continue-button')).toBeDisabled();
        expect(
            await screen.findByText(messages.TR_STAKE_SOL_NOTHING_TO_CLAIM.defaultMessage),
        ).toBeVisible();
    });

    it('claims the reward balance of a Cardano delegation', async () => {
        renderModal(adaAccount, mockCardanoPosition());

        expect(
            await screen.findByTestId('@modal/claim/rewards-amount-with-symbol'),
        ).toHaveTextContent('0.056398 ADA');
        expect(screen.queryByTestId('@modal/claim/drep-delegation-banner')).toBeNull();
    });

    it('offers no fee to pick on Cardano, where the fee is the one the network sets', async () => {
        renderModal(adaAccount, mockCardanoPosition());

        await screen.findByTestId('@modal/claim/rewards-amount-with-symbol');

        expect(mockFees.mock.lastCall?.[0].isAdjustable).toBe(false);
    });

    it('lets the fee of a Solana claim follow the rule of its network', async () => {
        renderModal(solAccount, withdrawableSolPosition());

        await screen.findByTestId('@staking/claim-modal/amount-with-symbol');

        expect(mockFees.mock.lastCall?.[0].isAdjustable).toBe(true);
    });

    it('asks for a DRep delegation while the position withholds the reward withdrawal', async () => {
        renderModal(
            adaAccount,
            mockCardanoPosition({
                operations: ['vote'],
                warnings: [{ code: 'missing-drep' }],
                details: {
                    kind: 'cardano-delegation',
                    poolId: MOCK_CARDANO_EVERSTAKE_POOL,
                    drep: null,
                    voteDelegation: null,
                },
            }),
        );

        expect(await screen.findByTestId('@modal/claim/drep-delegation-banner')).toBeVisible();
        expect(screen.getByTestId('@staking/claim-modal/continue-button')).toBeDisabled();
    });

    it('warns that the network fee exceeds the Cardano rewards', async () => {
        mockFormOperation({ normal: { ...FINAL_LEVEL, fee: '170000' } });
        renderModal(adaAccount, mockCardanoPosition());

        expect(await screen.findByTestId('@modal/claim/fee-warning-banner')).toBeVisible();
    });

    it('names what the engine refused to compose', async () => {
        mockUseStakingFormOperation.mockImplementation(useRefusedFormOperation);
        renderModal(
            ethAccount,
            mockPosition(ethProduct.id, {
                balances: { ...ZERO_BALANCES, withdrawable: amount('500000000000000000') },
                operations: ['stake', 'withdraw'],
            }),
        );

        expect(await screen.findByText('Not enough ETH')).toBeVisible();
        expect(screen.getByTestId('@staking/claim-modal/continue-button')).toBeDisabled();
    });

    it('disables a claim the message system switched off', async () => {
        renderModal(solAccount, withdrawableSolPosition(), ['sol.staking.claim']);

        expect(await screen.findByTestId('@staking/claim-modal/continue-button')).toBeDisabled();
    });

    it('discards the staking session when cancelled', async () => {
        renderModal(solAccount, withdrawableSolPosition());

        await userEvent.click(await screen.findByText(messages.TR_CANCEL.defaultMessage));

        expect(mockDiscard).toHaveBeenCalledTimes(1);
    });
});

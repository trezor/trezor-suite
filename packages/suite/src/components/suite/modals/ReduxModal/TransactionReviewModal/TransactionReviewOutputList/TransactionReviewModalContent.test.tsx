import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import { type FormState, type TronStakingFormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';

import {
    TRON_DETAILS,
    TRX,
    ZERO_BALANCES,
    amount,
    createStakingTestState,
    mockPosition,
    renderStakingTestComponent,
    trxProduct,
} from '#src/components/earn/staking/stakingTestState';

import { TransactionReviewModalContent } from './TransactionReviewModalContent';

// The outputs are not what these tests are about, and they read services of their own.
jest.mock('./TransactionReviewOutputList', () => ({
    TransactionReviewOutputList: () => null,
}));

const UNLOCKED_NOTE = '@modal/tron-unstake-unlocked-note';

const account = mockWalletAccount(
    { symbol: TRX, availableBalance: '100000000' },
    { networkType: 'tron', misc: { tronResources: {} } },
);

const precomposedTx: PrecomposedTransactionFinal = {
    type: 'final',
    fee: '0',
    feePerByte: '1000',
    totalSpent: '10000000',
    bytes: 0,
    inputs: [],
    outputs: [],
    outputsPermutation: [],
};

const toReviewForm = (tronStaking: TronStakingFormState): FormState => ({
    outputs: [],
    feePerUnit: '0',
    feeLimit: '',
    options: ['broadcast'],
    tronStaking,
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
});

// A position with 300 TRX that has finished unlocking.
const position = mockPosition(trxProduct.id, {
    balances: {
        ...ZERO_BALANCES,
        staked: amount('1000000000'),
        withdrawable: amount('300000000'),
    },
    operations: ['stake', 'unstake', 'vote', 'withdraw'],
    details: TRON_DETAILS,
});

const renderContent = (tronStaking: TronStakingFormState) =>
    renderStakingTestComponent(
        <TransactionReviewModalContent
            account={account}
            precomposedTx={precomposedTx}
            precomposedForm={toReviewForm(tronStaking)}
            isSending={false}
            onTryAgain={() => {}}
            reviewStep={0}
            areDetailsVisible={false}
            hasTxReviewExpired={false}
            deadline={0}
        />,
        {
            state: createStakingTestState({
                accounts: [account],
                positions: { [account.key]: [position] },
            }),
        },
    );

describe('TransactionReviewModalContent', () => {
    it('says what a Tron unstake returns of the amount that has finished unlocking', () => {
        renderContent({ kind: 'unstake', resource: 'energy' });

        expect(screen.getByTestId(UNLOCKED_NOTE)).toHaveTextContent('300 TRX');
    });

    it('says nothing of it in the review of a Tron freeze', () => {
        renderContent({ kind: 'freeze', resource: 'energy' });

        expect(screen.queryByTestId(UNLOCKED_NOTE)).not.toBeInTheDocument();
    });
});

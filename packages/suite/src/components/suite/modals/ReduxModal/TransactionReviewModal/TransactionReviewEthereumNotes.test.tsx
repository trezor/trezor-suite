import '@suite-common/test-utils/globalOverrides';

import { screen } from '@testing-library/react';

import {
    mockStakingSession,
    mockStakingSigningStep,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import { type SignedStakingStepDetails } from '@suite-common/earn-staking-common';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { type GeneralPrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TransactionReviewEthereumNotes } from './TransactionReviewEthereumNotes';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const getEthereumAccount = () => {
    const account = mockWalletAccount({ symbol: asNetworkSymbol('eth') });

    if (account.networkType !== 'ethereum') throw new Error('Expected an Ethereum account');

    return account;
};

const account = getEthereumAccount();

const tx: GeneralPrecomposedTransactionFinal = {
    type: 'final',
    fee: '462000000000000',
    feePerByte: '2.1',
    feeLimit: '220000',
    totalSpent: '1000462000000000000',
    bytes: 0,
    inputs: [],
    outputs: [],
    outputsPermutation: [],
};

const renderNotes = (details: SignedStakingStepDetails | null) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            ...mockInitialAppState,
            earn: {
                staking: mockStakingState({
                    sessions: [
                        mockStakingSession({
                            accountKey: account.key,
                            steps: [mockStakingSigningStep({ details })],
                        }),
                    ],
                }),
            },
        },
    });

    renderWithProviders(services, <TransactionReviewEthereumNotes account={account} tx={tx} />);
};

describe('TransactionReviewEthereumNotes', () => {
    it('shows the nonce the signing of the staking step under review resolved', () => {
        renderNotes({ kind: 'ethereum', nonce: '7' });

        expect(screen.getByTestId('@modal/header/nonce/value').textContent).toBe('7');
    });

    it('shows no nonce until the signing of the staking step resolved one', () => {
        renderNotes(null);

        expect(screen.queryByTestId('@modal/header/nonce')).toBeNull();
        expect(screen.getByTestId('@modal/header/gas-limit/value').textContent).toBe('220000');
    });
});

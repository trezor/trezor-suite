import '@suite-common/test-utils/globalOverrides';

import {
    mockStakingSession,
    mockStakingSigningStep,
    mockStakingState,
} from '@suite-common/earn-staking/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { retryStakingSigningThunk } from '#src/actions/wallet/staking/submitStakingStepThunk';
import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TransactionReviewModal } from './TransactionReviewModal';
import { type TransactionReviewModalBodyProps } from './TransactionReviewModalBody';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

const mockBody = jest.fn<null, [TransactionReviewModalBodyProps]>(() => null);
const mockAbortRetry = jest.fn();

jest.mock('./TransactionReviewModalBody', () => ({
    TransactionReviewModalBody: (props: TransactionReviewModalBodyProps) => mockBody(props),
}));
// The retry stays under way, as it does while it checks the device.
jest.mock('#src/actions/wallet/staking/submitStakingStepThunk', () => ({
    retryStakingSigningThunk: jest.fn(
        () => () => Object.assign(new Promise(() => {}), { abort: mockAbortRetry }),
    ),
}));

const account = mockWalletAccount({ symbol: asNetworkSymbol('sol') });
const signingStep = mockStakingSigningStep({ feeLevel: 'normal' });
const session = mockStakingSession({ accountKey: account.key, steps: [signingStep] });

const renderModal = (sessions = [session]) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: {
            ...mockInitialAppState,
            wallet: { ...mockInitialAppState.wallet, accounts: [account] },
            earn: { staking: mockStakingState({ sessions }) },
        },
    });

    renderWithProviders(services, <TransactionReviewModal type="sign-transaction" />);

    const body = mockBody.mock.lastCall?.[0];

    if (body === undefined) throw new Error('The review body was not rendered');

    return body;
};

describe('TransactionReviewModal', () => {
    beforeEach(() => jest.clearAllMocks());

    it('signs the staking step under review again on a retry', () => {
        const { review, tryAgainSignTx } = renderModal();

        tryAgainSignTx();

        expect(review.source).toBe('staking');
        expect(retryStakingSigningThunk).toHaveBeenCalledWith({
            sessionKey: session.key,
            feeLevel: 'normal',
        });
    });

    it('stops a retry still under way when the review is closed', () => {
        const { tryAgainSignTx, cancelSignTx } = renderModal();

        tryAgainSignTx();

        expect(mockAbortRetry).not.toHaveBeenCalled();

        cancelSignTx();

        expect(mockAbortRetry).toHaveBeenCalledTimes(1);
    });

    it('retries nothing while no transaction of Suite is in review', () => {
        const { review, tryAgainSignTx } = renderModal([]);

        tryAgainSignTx();

        expect(review.source).toBe('send');
        expect(retryStakingSigningThunk).not.toHaveBeenCalled();
    });
});

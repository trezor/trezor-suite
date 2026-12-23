import '@suite-common/test-utils/globalOverrides';

import { useState } from 'react';

import { act, fireEvent, screen } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { initialMetadataState } from '@suite/metadata';
import { mockNetworkIcon } from '@suite-common/networks/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { DEFAULT_PAYMENT } from '@suite-common/wallet-constants';
import { type Account } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { mock } from '@trezor/dependency-injection';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { type Deferred, createDeferred } from '@trezor/utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TransactionReviewModalBody } from './TransactionReviewModalBody';
import { type TransactionReview } from './utils';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../mocks/mockInitialAppState';

// The outputs are not what these tests are about, and they read services of their own.
jest.mock('./TransactionReviewOutputList/TransactionReviewModalContent', () => ({
    TransactionReviewModalContent: () => null,
}));

type ReviewDecision = Deferred<boolean, string | number | undefined>;

const solAccount = mockWalletAccount({ symbol: asNetworkSymbol('sol') });
const ethAccount = mockWalletAccount({ symbol: asNetworkSymbol('eth') });

type StakingReviewParams = {
    account: Account;
    isSignatureHeld?: boolean;
};

const getStakingReview = ({
    account,
    isSignatureHeld,
}: StakingReviewParams): TransactionReview => ({
    source: 'staking',
    txInfoState: {
        precomposedTx: {
            type: 'final',
            fee: '5000',
            feePerByte: '1',
            totalSpent: '1000005000',
            bytes: 0,
            inputs: [],
            outputs: [],
            outputsPermutation: [],
            createdTimestamp: Date.now(),
        },
        precomposedForm: {
            stakeType: 'stake',
            cryptoInput: '1',
            fiatInput: '',
            outputs: [{ ...DEFAULT_PAYMENT, address: account.descriptor, amount: '1' }],
            options: ['broadcast'],
            selectedFee: 'normal',
            feePerUnit: '',
            feeLimit: '',
            isCoinControlEnabled: false,
            hasCoinControlBeenOpened: false,
            selectedUtxos: [],
        },
        serializedTx: { tx: 'signed-stake', symbol: account.symbol },
        accountKey: account.key,
        isSignatureHeld,
    },
});

type ReopenableReviewProps = StakingReviewParams & {
    decisions: [ReviewDecision, ReviewDecision];
};

// The review a failed push opens again: the modal stays mounted and gets a new decision.
const ReopenableReview = ({ account, isSignatureHeld, decisions }: ReopenableReviewProps) => {
    const [isReopened, setIsReopened] = useState(false);
    const review = getStakingReview({ account, isSignatureHeld });

    return (
        <>
            <button data-testid="reopen" onClick={() => setIsReopened(true)} />
            <TransactionReviewModalBody
                decision={decisions[isReopened ? 1 : 0]}
                review={review}
                account={account}
                tryAgainSignTx={mock()}
                cancelSignTx={mock()}
                precomposedForm={review.txInfoState.precomposedForm}
            />
        </>
    );
};

const renderReview = (
    { account, isSignatureHeld }: StakingReviewParams = { account: solAccount },
) => {
    const decisions: ReopenableReviewProps['decisions'] = [createDeferred(), createDeferred()];
    const analytics = mockDesktopAnalytics(mock<DesktopAnalyticsDep['analytics']['report']>());

    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep>,
        MockSuiteState
    >({
        preloadedState: {
            ...mockInitialAppState,
            metadata: initialMetadataState,
            device: {
                ...mockInitialAppState.device,
                selectedDevice: mockSuiteDevice({ connected: true, available: true }),
            },
        },
        services: () => ({ analytics }),
    });

    renderWithProviders(
        { ...services, networks: { networkIcon: mockNetworkIcon() } },
        <ReopenableReview
            account={account}
            isSignatureHeld={isSignatureHeld}
            decisions={decisions}
        />,
    );

    return { decisions, report: analytics.report };
};

const send = () => act(() => fireEvent.click(screen.getByTestId('@modal/send')));

describe('TransactionReviewModalBody', () => {
    it('sends the same signature again from a review a failed push opened again', async () => {
        const { decisions } = renderReview();

        send();

        await expect(decisions[0].promise).resolves.toBe(true);
        expect(screen.queryByTestId('@modal/send/spinner')).not.toBeNull();

        act(() => fireEvent.click(screen.getByTestId('reopen')));

        expect(screen.queryByTestId('@modal/send/spinner')).toBeNull();

        send();

        await expect(decisions[1].promise).resolves.toBe(true);
    });

    it.each([solAccount, ethAccount])(
        'cannot be closed while it sends a $symbol staking transaction',
        account => {
            renderReview({ account });

            expect(screen.queryByTestId('@confirm-on-device/close-button')).not.toBeNull();

            send();

            expect(screen.queryByTestId('@confirm-on-device/close-button')).toBeNull();
            expect(screen.queryByTestId('@modal/send/spinner')).not.toBeNull();

            act(() => fireEvent.click(screen.getByTestId('reopen')));

            expect(screen.queryByTestId('@confirm-on-device/close-button')).not.toBeNull();
        },
    );

    it('sends nothing from a review kept after its signature was given up', async () => {
        const { decisions, report } = renderReview({ account: solAccount, isSignatureHeld: true });

        expect(screen.getByTestId('@modal/send')).toBeDisabled();

        send();

        expect(report).not.toHaveBeenCalled();
        await expect(
            Promise.race([decisions[0].promise, Promise.resolve('undecided')]),
        ).resolves.toBe('undecided');
    });

    it('reports a signature as sent once, however often it is sent', () => {
        const { report } = renderReview();

        send();
        act(() => fireEvent.click(screen.getByTestId('reopen')));
        send();

        const sentReports = report.mock.calls.filter(
            ([event]) => event.type === 'transaction-created',
        );

        expect(sentReports).toHaveLength(1);
    });
});

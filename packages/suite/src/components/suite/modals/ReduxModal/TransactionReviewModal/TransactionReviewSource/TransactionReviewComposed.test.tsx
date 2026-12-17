import '@suite-common/test-utils/globalOverrides';

import { fireEvent, screen } from '@testing-library/react';

import { type DesktopAnalyticsDep } from '@suite/analytics';
import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { mockSuiteDevice } from '@suite-common/suite-types/mocks';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type FormState, type TransactionReviewOutput } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { constructTransactionReviewOutputs } from '@suite-common/wallet-utils';
import { mock } from '@trezor/dependency-injection';
import { type PrecomposedTransactionFinal } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { type WithServices } from '@trezor/redux-utils';
import { createDeferred } from '@trezor/utils';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TransactionReviewComposed } from './TransactionReviewComposed';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../mocks/mockInitialAppState';
import { TransactionReviewModalBottomContent } from '../TransactionReviewOutputList/TransactionReviewModalBottomContent';

// The rows are the device's screens, which this test sets directly.
jest.mock('@suite-common/wallet-utils', () => ({
    ...jest.requireActual('@suite-common/wallet-utils'),
    constructTransactionReviewOutputs: jest.fn(),
}));

const symbol = asNetworkSymbol('eth');
const account = mockWalletAccount({ symbol });

const precomposedForm: FormState = {
    outputs: [],
    feePerUnit: '20',
    feeLimit: '21000',
    options: ['broadcast'],
    isCoinControlEnabled: false,
    hasCoinControlBeenOpened: false,
    selectedUtxos: [],
};

type RenderReviewParams = {
    source: 'send' | 'yield';
    tokenSymbol?: string;
    rows?: TransactionReviewOutput[];
};

const renderReview = ({ source, tokenSymbol, rows = [] }: RenderReviewParams) => {
    jest.mocked(constructTransactionReviewOutputs).mockReturnValue(rows);

    const precomposedTx: PrecomposedTransactionFinal = {
        type: 'final',
        fee: '420000',
        feePerByte: '20',
        feeLimit: '21000',
        totalSpent: '420000',
        bytes: 0,
        inputs: [],
        outputs: [{ address: 'private-recipient', amount: '123456' }],
        outputsPermutation: [0],
        ...(tokenSymbol ? { token: mockAccountToken({ symbol: tokenSymbol }) } : {}),
    };
    const analytics = mockDesktopAnalytics(mock<DesktopAnalyticsDep['analytics']['report']>());
    const { services } = createTestCompositionRoot<
        WithServices<DesktopAnalyticsDep>,
        MockSuiteState
    >({
        preloadedState: {
            ...mockInitialAppState,
            device: { ...mockInitialAppState.device, selectedDevice: mockSuiteDevice() },
            wallet: {
                ...mockInitialAppState.wallet,
                accounts: [account],
                send: { ...mockInitialAppState.wallet.send, accountKey: account.key },
                stablecoinYield: {
                    ...mockInitialAppState.wallet.stablecoinYield,
                    txReview: source === 'yield' ? { precomposedTx } : {},
                },
            },
        },
        services: () => ({ analytics }),
    });
    renderWithProviders(
        services,
        <TransactionReviewComposed
            source={source}
            precomposedTx={precomposedTx}
            precomposedForm={precomposedForm}
            serializedTx={{ tx: 'private-signed-tx', symbol }}
            ethereumNonce={undefined}
            decision={createDeferred<boolean, string | number | undefined>()}
            cancelSignTx={() => undefined}
        >
            <TransactionReviewModalBottomContent />
        </TransactionReviewComposed>,
    );

    fireEvent.click(screen.getByTestId('@modal/send'));

    return analytics.report;
};

describe('Transaction review analytics of a composed transaction', () => {
    it.each(['USDT', 'WETH', undefined])(
        'reports the yield transaction token %s even when device review outputs omit it',
        tokenSymbol => {
            const report = renderReview({ source: 'yield', tokenSymbol });

            expect(report).toHaveBeenCalledTimes(1);
            expect(report).toHaveBeenCalledWith({
                type: 'transaction-created',
                payload: expect.objectContaining({ txType: 'yield', tokens: tokenSymbol ?? '' }),
            });
            expect(JSON.stringify(report.mock.calls)).not.toContain('private-');
        },
    );

    it('reports the token symbols of the review rows for a regular send', () => {
        const report = renderReview({
            source: 'send',
            rows: ['USDT', 'USDC'].map(tokenSymbol => ({
                type: 'amount',
                value: '123456',
                token: mockAccountToken({ symbol: tokenSymbol }),
            })),
        });

        expect(report).toHaveBeenCalledWith({
            type: 'transaction-created',
            payload: expect.objectContaining({ txType: undefined, tokens: 'USDT,USDC' }),
        });
    });
});

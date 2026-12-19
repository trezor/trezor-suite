import '@suite-common/test-utils/globalOverrides';

import { screen, within } from '@testing-library/react';

import { messages } from '@suite/intl';
import { createTestCompositionRoot } from '@suite-common/test-utils';
import { type TransactionReviewTotal } from '@suite-common/transaction-review';

import { renderWithProviders } from '#src/support/test-utils/hooksHelper';

import { TransactionReviewTotalOutput } from './TransactionReviewTotalOutput';
import {
    type MockSuiteState,
    mockInitialAppState,
} from '../../../../../../../mocks/mockInitialAppState';
import { mockTransactionReviewContext } from '../../../../../../../mocks/mockTransactionReviewContext';
import { TransactionReviewContext } from '../TransactionReviewContext/TransactionReviewContext';

const renderTotalOutput = (total: TransactionReviewTotal) => {
    const { services } = createTestCompositionRoot<void, MockSuiteState>({
        preloadedState: mockInitialAppState,
    });

    renderWithProviders(
        services,
        <TransactionReviewContext.Provider value={mockTransactionReviewContext()}>
            <TransactionReviewTotalOutput total={total} state="active" />
        </TransactionReviewContext.Provider>,
    );
};

const headline = (id: string) =>
    within(screen.getByTestId(`@modal/output-${id}`)).getByTestId('@modal/output-headline');

describe('TransactionReviewTotalOutput', () => {
    it('labels each line by what its amount is', () => {
        renderTotalOutput({
            title: 'totalIncludingFee',
            lines: [
                { id: 'total', kind: 'totalAmount', value: '101000' },
                { id: 'fee', kind: 'includingFee', value: '1000' },
            ],
        });

        expect(
            screen.getByText(messages.TR_TOTAL_INCLUDING_FEE.defaultMessage),
        ).toBeInTheDocument();
        expect(headline('total')).toHaveTextContent(messages.TR_TOTAL_AMOUNT.defaultMessage);
        expect(headline('fee')).toHaveTextContent(messages.TR_INCLUDING_FEE.defaultMessage);
    });

    it('names the Tron resource the stake is for', () => {
        renderTotalOutput({
            title: 'summary',
            lines: [{ id: 'resource', kind: 'tronResource', resource: 'energy' }],
        });

        expect(
            within(screen.getByTestId('@modal/output-resource')).getByTestId('@modal/output-value'),
        ).toHaveTextContent(messages.TR_TRON_ENERGY.defaultMessage);
    });
});

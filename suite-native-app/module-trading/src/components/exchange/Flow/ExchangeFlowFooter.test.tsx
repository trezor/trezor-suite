import { renderWithBasicProvider, screen } from '@suite-native/test-utils';

import { ExchangeFlowFooter } from './ExchangeFlowFooter';
import { type ExchangeFlowFooterState } from '../../../hooks/exchange/useExchangeFlowFooter';

function mockFooter(name: string) {
    return (props: Record<string, unknown>) => {
        const { Text: MockText } = jest.requireActual('react-native');

        return <MockText>{`${name} ${JSON.stringify(props)}`}</MockText>;
    };
}

jest.mock('../ExchangePreview', () => ({ ExchangePreviewFooter: mockFooter('preview') }));
jest.mock('../Approval/ApprovalButton', () => ({ ApprovalButton: mockFooter('approval') }));
jest.mock('../Confirmation/ExchangeConfirmationFooter', () => ({
    ExchangeConfirmationFooter: mockFooter('confirming'),
}));

describe('ExchangeFlowFooter', () => {
    it.each([
        {
            state: {
                type: 'preview',
                isContinueDisabled: true,
                isContinueLoading: false,
                onSignTransactionNavigation: jest.fn(),
            },
            expectedText: 'preview {"isContinueDisabled":true,"isContinueLoading":false}',
        },
        {
            state: { type: 'approval', isReady: true, isDisabled: false, flowType: 'revoke' },
            expectedText: 'approval {"isReady":true,"isDisabled":false,"flowType":"revoke"}',
        },
        {
            state: {
                type: 'confirming',
                flowType: 'approve',
                isFailed: false,
                forceStatus: jest.fn(),
                approvalTxid: null,
                transactionStatus: { isConfirmed: false, isFailed: false, isPending: true },
            },
            expectedText: 'confirming {"flowType":"approve"}',
        },
    ] satisfies { state: ExchangeFlowFooterState; expectedText: string }[])(
        'renders the $state.type footer',
        async ({ state, expectedText }) => {
            await renderWithBasicProvider(<ExchangeFlowFooter state={state} />);

            expect(screen.getByText(expectedText)).toBeOnTheScreen();
        },
    );
});

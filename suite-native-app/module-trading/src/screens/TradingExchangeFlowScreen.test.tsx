import { type ReactNode } from 'react';
import { Text } from 'react-native';

import { type ExchangeFlowStepParams } from '@suite-native/navigation';
import { fireEvent } from '@suite-native/test-utils';

import {
    TradingExchangeFlowScreen,
    type TradingExchangeFlowScreenProps,
} from './TradingExchangeFlowScreen';
import { renderWithTradingProvider } from '../test-utils/tradingTestUtils';
import { type ExchangeFlowGoToStep } from '../utils/exchange/exchangeFlowSteps';

const NEXT_STEP: ExchangeFlowStepParams = { type: 'approval', isAfterRevoke: true };

type MockStepProps = Record<string, unknown> & { goToStep?: ExchangeFlowGoToStep };

function mockStep(name: string) {
    return ({ goToStep, ...props }: MockStepProps) => (
        <Text onPress={() => goToStep?.(NEXT_STEP)}>{`${name} ${JSON.stringify(props)}`}</Text>
    );
}

jest.mock('../components/exchange/Flow/ExchangeFlowPreviewStep', () => ({
    ExchangeFlowPreviewStep: mockStep('preview'),
}));
jest.mock('../components/exchange/Flow/ExchangeFlowApprovalStep', () => ({
    ExchangeFlowApprovalStep: mockStep('approval'),
}));
jest.mock('../components/exchange/Flow/ExchangeFlowRevokeStep', () => ({
    ExchangeFlowRevokeStep: mockStep('revoke'),
}));
jest.mock('../components/exchange/Flow/ExchangeFlowConfirmingStep', () => ({
    ExchangeFlowConfirmingStep: mockStep('confirming'),
}));

jest.mock('../components/exchange/Flow/ExchangeFlowStepsLayout', () => ({
    ExchangeFlowStepsLayout: ({
        approvalStatus,
        currentStep,
        children,
    }: {
        approvalStatus?: string;
        currentStep: string;
        children: ReactNode;
    }) => {
        const { Text: MockText } = jest.requireActual('react-native');

        return (
            <>
                <MockText>{`layout ${currentStep} ${approvalStatus}`}</MockText>
                {children}
            </>
        );
    },
}));

jest.mock('../hooks/general/useClearTradingStateOnUnmount', () => ({
    useClearTradingStateOnUnmount: jest.fn(),
}));

const mockSetParams = jest.fn();

describe('TradingExchangeFlowScreen', () => {
    const renderScreen = (step: ExchangeFlowStepParams) =>
        renderWithTradingProvider(
            <TradingExchangeFlowScreen
                navigation={
                    {
                        setParams: mockSetParams,
                    } as unknown as TradingExchangeFlowScreenProps['navigation']
                }
                route={{ params: { step } } as TradingExchangeFlowScreenProps['route']}
            />,
            { tradeType: 'exchange' },
        );

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it.each([
        {
            step: { type: 'preview', isApproved: true },
            expectedText: 'preview {}',
        },
        {
            step: { type: 'approval', shouldIncreaseLimit: true, isAfterRevoke: false },
            expectedText: 'approval {"shouldIncreaseLimit":true,"isAfterRevoke":false}',
        },
        {
            step: { type: 'revoke', shouldIncreaseLimit: true },
            expectedText: 'revoke {"shouldIncreaseLimit":true}',
        },
        {
            step: { type: 'confirming', flowType: 'revoke-and-approve' },
            expectedText: 'confirming {"flowType":"revoke-and-approve"}',
        },
    ] satisfies { step: ExchangeFlowStepParams; expectedText: string }[])(
        'should render the $step.type step',
        async ({ step, expectedText }) => {
            const { getByText } = await renderScreen(step);

            expect(getByText(expectedText)).toBeOnTheScreen();
        },
    );

    it.each(['preview', 'confirming'] as const)(
        'should switch the step of the screen from the %s step',
        async type => {
            const step: ExchangeFlowStepParams =
                type === 'preview' ? { type } : { type, flowType: 'approve' };
            const { getByText } = await renderScreen(step);

            fireEvent.press(getByText(new RegExp(`^${type}`)));

            expect(mockSetParams).toHaveBeenCalledWith({ step: NEXT_STEP });
        },
    );

    it.each([
        {
            step: { type: 'preview', isApproved: true },
            expectedText: 'layout preview needs_approval',
        },
        {
            step: { type: 'approval', shouldIncreaseLimit: true },
            expectedText: 'layout approval needs_increase',
        },
        {
            step: { type: 'revoke' },
            expectedText: 'layout revoke revoke_only',
        },
        {
            step: { type: 'confirming', flowType: 'revoke-and-approve' },
            expectedText: 'layout revoke needs_revoke',
        },
    ] satisfies { step: ExchangeFlowStepParams; expectedText: string }[])(
        'should lay out the $step.type step',
        async ({ step, expectedText }) => {
            const { getByText } = await renderScreen(step);

            expect(getByText(expectedText)).toBeOnTheScreen();
        },
    );
});

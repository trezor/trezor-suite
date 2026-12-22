import { Text } from 'react-native';

import { type ExchangeFlowStepParams } from '@suite-native/navigation';
import { fireEvent, renderWithBasicProvider } from '@suite-native/test-utils';

import {
    TradingExchangeFlowScreen,
    type TradingExchangeFlowScreenProps,
} from './TradingExchangeFlowScreen';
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

jest.mock('../hooks/general/useClearTradingStateOnUnmount', () => ({
    useClearTradingStateOnUnmount: jest.fn(),
}));

const mockSetParams = jest.fn();

describe('TradingExchangeFlowScreen', () => {
    const renderScreen = (step: ExchangeFlowStepParams) =>
        renderWithBasicProvider(
            <TradingExchangeFlowScreen
                navigation={
                    {
                        setParams: mockSetParams,
                    } as unknown as TradingExchangeFlowScreenProps['navigation']
                }
                route={{ params: { step } } as TradingExchangeFlowScreenProps['route']}
            />,
        );

    beforeEach(() => {
        jest.clearAllMocks();
    });

    it.each([
        {
            step: { type: 'preview', isApproved: true },
            expectedText: 'preview {"isApproved":true}',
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
});

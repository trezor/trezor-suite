import { useCallback } from 'react';
import { useSelector } from 'react-redux';

import { selectTradingExchangeSelectedQuote } from '@suite-common/trading';
import { type ExchangeFlowStepParams, type TradingStackRoutes } from '@suite-native/navigation';
import { selectExchangeFlowApprovalStatus } from '@suite-native/trading-state';
import { type TradingStackScreenProps } from '@suite-native/trading-types';
import { exhaustive } from '@trezor/type-utils';

import { ExchangeFlowApprovalStep } from '../components/exchange/Flow/ExchangeFlowApprovalStep';
import { ExchangeFlowConfirmingStep } from '../components/exchange/Flow/ExchangeFlowConfirmingStep';
import { ExchangeFlowPreviewStep } from '../components/exchange/Flow/ExchangeFlowPreviewStep';
import { ExchangeFlowRevokeStep } from '../components/exchange/Flow/ExchangeFlowRevokeStep';
import { ExchangeFlowStepsLayout } from '../components/exchange/Flow/ExchangeFlowStepsLayout';
import { useClearTradingStateOnUnmount } from '../hooks/general/useClearTradingStateOnUnmount';
import {
    type ExchangeFlowGoToStep,
    getExchangeFlowCurrentStep,
    getExchangeFlowStatus,
} from '../utils/exchange/exchangeFlowSteps';
import { hasPreapprovedLimit } from '../utils/exchange/quotesUtils';

export type TradingExchangeFlowScreenProps =
    TradingStackScreenProps<TradingStackRoutes.TradingExchangeFlow>;

type ExchangeFlowStepContentProps = {
    step: ExchangeFlowStepParams;
    goToStep: ExchangeFlowGoToStep;
};

const ExchangeFlowStepContent = ({ step, goToStep }: ExchangeFlowStepContentProps) => {
    switch (step.type) {
        case 'preview':
            return <ExchangeFlowPreviewStep goToStep={goToStep} />;
        case 'approval':
            return (
                <ExchangeFlowApprovalStep
                    shouldIncreaseLimit={step.shouldIncreaseLimit}
                    isAfterRevoke={step.isAfterRevoke}
                />
            );
        case 'revoke':
            return <ExchangeFlowRevokeStep shouldIncreaseLimit={step.shouldIncreaseLimit} />;
        case 'confirming':
            return <ExchangeFlowConfirmingStep flowType={step.flowType} goToStep={goToStep} />;
        default:
            return exhaustive(step);
    }
};

export const TradingExchangeFlowScreen = ({
    navigation,
    route: { params },
}: TradingExchangeFlowScreenProps) => {
    const { step } = params;
    const storedStatus = useSelector(selectExchangeFlowApprovalStatus);
    const quote = useSelector(selectTradingExchangeSelectedQuote);

    useClearTradingStateOnUnmount();

    const goToStep = useCallback(
        (nextStep: ExchangeFlowStepParams) => navigation.setParams({ step: nextStep }),
        [navigation],
    );

    return (
        <ExchangeFlowStepsLayout
            approvalStatus={getExchangeFlowStatus({
                step,
                storedStatus,
                hasPreapprovedLimit: hasPreapprovedLimit(quote),
            })}
            currentStep={getExchangeFlowCurrentStep(step)}
        >
            <ExchangeFlowStepContent step={step} goToStep={goToStep} />
        </ExchangeFlowStepsLayout>
    );
};

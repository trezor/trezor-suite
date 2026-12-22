import { useCallback } from 'react';

import { type ExchangeFlowStepParams, type TradingStackRoutes } from '@suite-native/navigation';
import { type TradingStackScreenProps } from '@suite-native/trading-types';
import { exhaustive } from '@trezor/type-utils';

import { ExchangeFlowApprovalStep } from '../components/exchange/Flow/ExchangeFlowApprovalStep';
import { ExchangeFlowConfirmingStep } from '../components/exchange/Flow/ExchangeFlowConfirmingStep';
import { ExchangeFlowPreviewStep } from '../components/exchange/Flow/ExchangeFlowPreviewStep';
import { ExchangeFlowRevokeStep } from '../components/exchange/Flow/ExchangeFlowRevokeStep';
import { useClearTradingStateOnUnmount } from '../hooks/general/useClearTradingStateOnUnmount';

export type TradingExchangeFlowScreenProps =
    TradingStackScreenProps<TradingStackRoutes.TradingExchangeFlow>;

export const TradingExchangeFlowScreen = ({
    navigation,
    route: { params },
}: TradingExchangeFlowScreenProps) => {
    const { step } = params;

    useClearTradingStateOnUnmount();

    const goToStep = useCallback(
        (nextStep: ExchangeFlowStepParams) => navigation.setParams({ step: nextStep }),
        [navigation],
    );

    switch (step.type) {
        case 'preview':
            return <ExchangeFlowPreviewStep isApproved={step.isApproved} goToStep={goToStep} />;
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

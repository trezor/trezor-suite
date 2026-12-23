import { ExchangeFlowSwapStepContent } from './ExchangeFlowSwapStepContent';
import { useExchangeFlowFooter } from '../../../hooks/exchange/useExchangeFlowFooter';
import { useExchangePreviewStep } from '../../../hooks/exchange/useExchangePreviewStep';
import { type ExchangeFlowGoToStep } from '../../../utils/exchange/exchangeFlowSteps';

export type ExchangeFlowPreviewStepProps = {
    goToStep: ExchangeFlowGoToStep;
};

export const ExchangeFlowPreviewStep = ({ goToStep }: ExchangeFlowPreviewStepProps) => {
    const {
        quote,
        errorString,
        isConfirmingTrade,
        handleConfirmTrade,
        handleBridgeSpeedChange,
        onSignTransactionNavigation,
    } = useExchangePreviewStep({
        onApprovalRequired: () => goToStep({ type: 'approval' }),
    });

    useExchangeFlowFooter({
        type: 'preview',
        isContinueDisabled: !!errorString,
        isContinueLoading: isConfirmingTrade,
        onSignTransactionNavigation,
    });

    return (
        <ExchangeFlowSwapStepContent
            quote={quote}
            txnErrorString={errorString}
            onSignTransactionNavigation={onSignTransactionNavigation}
            onSlippageConfirmed={handleConfirmTrade}
            onBridgeSpeedChange={handleBridgeSpeedChange}
            isConfirmingTrade={isConfirmingTrade}
        />
    );
};

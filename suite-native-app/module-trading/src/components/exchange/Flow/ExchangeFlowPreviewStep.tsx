import { useSelector } from 'react-redux';

import { Footer } from '@suite-native/trading-provider-utils';
import { selectExchangeFlowApprovalStatus } from '@suite-native/trading-state';

import { ExchangeFlowKycPolicyBanner } from './ExchangeFlowKycPolicyBanner';
import { ExchangeFlowScreenHeader } from './ExchangeFlowScreenHeader';
import { ExchangeFlowStepsLayout } from './ExchangeFlowStepsLayout';
import { ExchangeFlowSwapStepContent } from './ExchangeFlowSwapStepContent';
import { useExchangePreviewStep } from '../../../hooks/exchange/useExchangePreviewStep';
import { type ExchangeFlowGoToStep } from '../../../utils/exchange/exchangeFlowSteps';
import { ExchangePreviewFooter } from '../ExchangePreview';

export type ExchangeFlowPreviewStepProps = {
    isApproved?: boolean;
    goToStep: ExchangeFlowGoToStep;
};

export const ExchangeFlowPreviewStep = ({ isApproved, goToStep }: ExchangeFlowPreviewStepProps) => {
    // The status stored on quote selection covers the approval steps done before the swap.
    const flowApprovalStatus =
        useSelector(selectExchangeFlowApprovalStatus) ??
        (isApproved ? 'needs_approval' : undefined);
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

    return (
        <ExchangeFlowStepsLayout
            approvalStatus={flowApprovalStatus}
            currentStep="preview"
            header={<ExchangeFlowScreenHeader closeActionType="close" />}
            footer={
                <ExchangePreviewFooter
                    isContinueDisabled={!!errorString}
                    isContinueLoading={isConfirmingTrade}
                    onSignTransactionNavigation={onSignTransactionNavigation}
                />
            }
            belowCards={
                <>
                    <ExchangeFlowKycPolicyBanner exchange={quote?.exchange} />
                    <Footer />
                </>
            }
        >
            <ExchangeFlowSwapStepContent
                quote={quote}
                txnErrorString={errorString}
                onSignTransactionNavigation={onSignTransactionNavigation}
                onSlippageConfirmed={handleConfirmTrade}
                onBridgeSpeedChange={handleBridgeSpeedChange}
                isConfirmingTrade={isConfirmingTrade}
            />
        </ExchangeFlowStepsLayout>
    );
};

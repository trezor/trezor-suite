import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { TradingStackRoutes } from '@suite-native/navigation';
import { Footer } from '@suite-native/trading-provider-utils';
import { selectExchangeFlowApprovalStatus } from '@suite-native/trading-state';
import { type TradingStackScreenProps } from '@suite-native/trading-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { ExchangePreviewFooter } from '../components/exchange/ExchangePreview';
import { ExchangeFlowKycPolicyBanner } from '../components/exchange/Flow/ExchangeFlowKycPolicyBanner';
import { ExchangeFlowScreenHeader } from '../components/exchange/Flow/ExchangeFlowScreenHeader';
import { ExchangeFlowStepsLayout } from '../components/exchange/Flow/ExchangeFlowStepsLayout';
import { ExchangeFlowSwapStepContent } from '../components/exchange/Flow/ExchangeFlowSwapStepContent';
import { useExchangePreviewStep } from '../hooks/exchange/useExchangePreviewStep';
import { clearTradingStateThunk } from '../thunks';

export type TradingExchangePreviewScreenProps =
    TradingStackScreenProps<TradingStackRoutes.TradingExchangePreview>;

export const TradingExchangePreviewScreen = ({
    navigation,
    route: { params },
}: TradingExchangePreviewScreenProps) => {
    const { isApproved } = params;
    // The status stored on quote selection covers the approval steps done before the swap.
    const flowApprovalStatus =
        useSelector(selectExchangeFlowApprovalStatus) ??
        (isApproved ? 'needs_approval' : undefined);
    const { dispatch } = useServices(injectDispatch);
    const {
        quote,
        errorString,
        isConfirmingTrade,
        handleConfirmTrade,
        handleBridgeSpeedChange,
        onSignTransactionNavigation,
    } = useExchangePreviewStep({
        onApprovalRequired: () =>
            navigation.navigate(TradingStackRoutes.TradingExchangeApproval, {}),
    });

    useEffect(
        () => () => {
            dispatch(clearTradingStateThunk());
        },
        [dispatch],
    );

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

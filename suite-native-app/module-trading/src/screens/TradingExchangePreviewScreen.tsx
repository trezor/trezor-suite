import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { selectSelectedDeviceKey } from '@suite-common/device';
import { Box, Card, VStack } from '@suite-native/atoms';
import { Screen, TradingStackRoutes } from '@suite-native/navigation';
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
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { quote, errorString, handleConfirmTrade, onSignTransactionNavigation } =
        useExchangePreviewStep({
            onApprovalRequired: () =>
                navigation.navigate(TradingStackRoutes.TradingExchangeApproval, {}),
            deviceKey: selectedDeviceKey,
        });

    useEffect(
        () => () => {
            dispatch(clearTradingStateThunk());
        },
        [dispatch],
    );

    const footer = (
        <ExchangePreviewFooter
            isContinueDisabled={!!errorString}
            onSignTransactionNavigation={onSignTransactionNavigation}
        />
    );

    const content = (
        <ExchangeFlowSwapStepContent
            deviceKey={selectedDeviceKey}
            quote={quote}
            txnErrorString={errorString}
            onSignTransactionNavigation={onSignTransactionNavigation}
            onSlippageConfirmed={handleConfirmTrade}
        />
    );

    if (flowApprovalStatus) {
        return (
            <ExchangeFlowStepsLayout
                approvalStatus={flowApprovalStatus}
                currentStep="preview"
                header={<ExchangeFlowScreenHeader closeActionType="close" />}
                footer={footer}
                belowCards={
                    <>
                        <ExchangeFlowKycPolicyBanner exchange={quote?.exchange} />
                        <Footer />
                    </>
                }
            >
                {content}
            </ExchangeFlowStepsLayout>
        );
    }

    return (
        <Screen header={<ExchangeFlowScreenHeader closeActionType="close" />} footer={footer}>
            {/* A swap without an approval is a single step, so it has no stepper. */}
            <VStack spacing="sp16" flex={1}>
                <Card noPadding>
                    <Box paddingTop="sp16">{content}</Box>
                </Card>
                <ExchangeFlowKycPolicyBanner exchange={quote?.exchange} />
                <Footer />
            </VStack>
        </Screen>
    );
};

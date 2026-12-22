import { useCallback, useEffect, useEffectEvent, useRef } from 'react';
import { useSelector } from 'react-redux';

import {
    selectTradingExchangeSelectedQuote,
    tradingExchangeActions,
    useTradingCoinSymbol,
    useTradingExchangeWatchApproval,
} from '@suite-common/trading';
import { sendFormActions, useAllowanceTxTracking } from '@suite-common/wallet-core';
import { Translation } from '@suite-native/intl';
import { type ExchangeConfirmingFlowType } from '@suite-native/navigation';
import { useExchangeAnalyticsStepReport } from '@suite-native/trading-analytics';
import { useTransactionStatusOverride } from '@suite-native/trading-debug';
import {
    selectExchangeFlowApprovalStatus,
    selectExchangeSelectedSendAccount,
} from '@suite-native/trading-state';
import { useNavigationRemoveInterceptorAlert } from '@suite-native/transaction-management';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { ExchangeFlowApproveStepContent } from './ExchangeFlowApproveStepContent';
import { ExchangeFlowIncreaseStepContent } from './ExchangeFlowIncreaseStepContent';
import { ExchangeFlowRevokeStepContent } from './ExchangeFlowRevokeStepContent';
import { ExchangeFlowScreenHeader } from './ExchangeFlowScreenHeader';
import { ExchangeFlowStepsLayout } from './ExchangeFlowStepsLayout';
import { useCloseTradingFlow } from '../../../hooks/general/useCloseTradingFlow';
import {
    type ExchangeFlowGoToStep,
    getExchangeConfirmingStepStatus,
} from '../../../utils/exchange/exchangeFlowSteps';
import { hasPreapprovedLimit } from '../../../utils/exchange/quotesUtils';
import { LimitInfoRow } from '../Approval/LimitInfoRow';
import { ConfirmationQuoteDebugView } from '../Confirmation/ConfirmationQuoteDebugView';
import { ExchangeConfirmationFooter } from '../Confirmation/ExchangeConfirmationFooter';
import { ExchangeConfirmationStepRows } from '../Confirmation/ExchangeConfirmationStepRows';

export type ExchangeFlowConfirmingStepProps = {
    flowType: ExchangeConfirmingFlowType;
    goToStep: ExchangeFlowGoToStep;
};

export const ExchangeFlowConfirmingStep = ({
    flowType,
    goToStep,
}: ExchangeFlowConfirmingStepProps) => {
    const { dispatch } = useServices(injectDispatch);
    const sendAccount = useSelector(selectExchangeSelectedSendAccount);
    const activeQuote = useSelector(selectTradingExchangeSelectedQuote);
    const accountKey = sendAccount?.key ?? null;
    const approvalSendTxHash = activeQuote?.approvalSendTxHash;
    const flowApprovalStatus = useSelector(selectExchangeFlowApprovalStatus);
    const coinSymbol = useTradingCoinSymbol(activeQuote?.send);
    const reportToAnalytics = useExchangeAnalyticsStepReport(
        flowType === 'approve' ? 'approval-confirming' : 'revoke-confirming',
    );

    const hasNavigatedRef = useRef(false);

    const {
        status: originalStatus,
        approvalTxid,
        setApprovalTxid,
    } = useAllowanceTxTracking({ accountKey });

    const reportVisit = useEffectEvent(() => {
        reportToAnalytics('visit');
    });
    useEffect(() => {
        reportVisit();
    }, []);

    useEffect(() => {
        if (approvalSendTxHash) {
            setApprovalTxid(approvalSendTxHash);
        }
    }, [approvalSendTxHash, setApprovalTxid]);

    const { status, forceStatus } = useTransactionStatusOverride(originalStatus);

    const { isConfirmed, isFailed: isTxFailed } = status;

    const isFailed = isTxFailed || activeQuote?.status === 'ERROR';

    const closeTradingFlow = useCloseTradingFlow();
    const handleRemoveConfirmed = useCallback(() => {
        dispatch(tradingExchangeActions.saveSelectedQuote(undefined));
        reportToAnalytics('cancel');
        closeTradingFlow();
    }, [dispatch, closeTradingFlow, reportToAnalytics]);

    useNavigationRemoveInterceptorAlert({
        shouldPrevent: !isFailed,
        onRemoveConfirmed: handleRemoveConfirmed,
        alertOptions: {
            description:
                flowType === 'approve' ? (
                    <Translation id="moduleTrading.tradingConfirmationScreen.approvalPendingAlert" />
                ) : (
                    <Translation id="moduleTrading.tradingConfirmationScreen.revocationPendingAlert" />
                ),
        },
    });

    useTradingExchangeWatchApproval({
        account: sendAccount,
        isEnabled: isConfirmed && flowType !== 'revoke',
    });

    useEffect(() => {
        if (!activeQuote || hasNavigatedRef.current || !isConfirmed) {
            return;
        }

        if (flowType === 'revoke') {
            hasNavigatedRef.current = true;
            dispatch(sendFormActions.dispose());
            dispatch(tradingExchangeActions.saveSelectedQuote(undefined));
            closeTradingFlow();
            reportToAnalytics('continue');

            return;
        }

        if (activeQuote.status === 'CONFIRM') {
            hasNavigatedRef.current = true;
            dispatch(sendFormActions.dispose());
            goToStep({ type: 'preview', isApproved: true });
            reportToAnalytics('continue');

            return;
        }

        if (activeQuote.status === 'APPROVAL_REQ') {
            hasNavigatedRef.current = true;
            dispatch(sendFormActions.dispose());
            dispatch(
                tradingExchangeActions.saveSelectedQuote({
                    ...activeQuote,
                    approvalSendTxHash: undefined,
                    approvalType: undefined,
                }),
            );
            goToStep({ type: 'approval', isAfterRevoke: flowType === 'revoke-and-approve' });
            reportToAnalytics('continue');
        }
    }, [
        activeQuote,
        flowType,
        isConfirmed,
        dispatch,
        closeTradingFlow,
        goToStep,
        reportToAnalytics,
    ]);

    const stepStatus = getExchangeConfirmingStepStatus({
        flowType,
        shouldIncreaseLimit: hasPreapprovedLimit(activeQuote),
    });
    const flowStatus =
        stepStatus === 'revoke_only' ? stepStatus : (flowApprovalStatus ?? stepStatus);

    return (
        <ExchangeFlowStepsLayout
            approvalStatus={flowStatus}
            currentStep={flowType === 'approve' ? 'approval' : 'revoke'}
            header={<ExchangeFlowScreenHeader closeActionType="close" />}
            footer={!isFailed && <ExchangeConfirmationFooter flowType={flowType} />}
            belowCards={
                <ConfirmationQuoteDebugView
                    forceStatus={forceStatus}
                    approvalTxid={approvalTxid}
                    transactionStatus={status}
                />
            }
        >
            {(stepStatus === 'revoke_only' || stepStatus === 'needs_revoke') && (
                <ExchangeFlowRevokeStepContent coinSymbol={coinSymbol} isCompact>
                    <ExchangeConfirmationStepRows txid={approvalTxid} isFailed={isFailed} />
                </ExchangeFlowRevokeStepContent>
            )}
            {stepStatus === 'needs_increase' && (
                <ExchangeFlowIncreaseStepContent
                    coinSymbol={coinSymbol}
                    isCompact
                    limitRow={<LimitInfoRow testID="ExchangeApproval/LimitPicker" isCompact />}
                >
                    <ExchangeConfirmationStepRows txid={approvalTxid} isFailed={isFailed} />
                </ExchangeFlowIncreaseStepContent>
            )}
            {stepStatus === 'needs_approval' && (
                <ExchangeFlowApproveStepContent
                    coinSymbol={coinSymbol}
                    isCompact
                    limitRow={<LimitInfoRow testID="ExchangeApproval/LimitPicker" isCompact />}
                >
                    <ExchangeConfirmationStepRows txid={approvalTxid} isFailed={isFailed} />
                </ExchangeFlowApproveStepContent>
            )}
        </ExchangeFlowStepsLayout>
    );
};

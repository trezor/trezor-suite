import { useEffect, useRef } from 'react';
import { useSelector } from 'react-redux';

import type { DexApprovalType, ExchangeTrade } from 'invity-api';

import {
    type TradingRootState,
    selectTradingCoinSymbolByCryptoId,
    selectTradingExchangeSelectedQuote,
    tradingExchangeActions,
} from '@suite-common/trading';
import { DEFAULT_BACK_NAVIGATION_ACTIONS, useOnNavigationRemove } from '@suite-native/navigation';
import { useExchangeAnalyticsStepReport } from '@suite-native/trading-analytics';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useApprovalFlow } from './useApprovalFlow';
import { useEvmApprovalFees } from './useEvmApprovalFees';

export type ExchangeApprovalStepVariant = 'approve' | 'revoke';

type UseExchangeApprovalStepParams = {
    variant: ExchangeApprovalStepVariant;
    isAfterRevoke?: boolean;
};

const getStepApprovalType = (
    quote: ExchangeTrade,
    { variant, isAfterRevoke }: UseExchangeApprovalStepParams,
): DexApprovalType => {
    if (variant === 'revoke') {
        return 'ZERO';
    }

    // When arriving from a revoke-and-approve flow the quote still carries approvalType: 'ZERO'
    // from the revoke step. Reset it to 'MINIMAL' so we sign an approval, not another revoke.
    if (!quote.approvalType || isAfterRevoke) {
        return 'MINIMAL';
    }

    return quote.approvalType;
};

export const useExchangeApprovalStep = ({
    variant,
    isAfterRevoke,
}: UseExchangeApprovalStepParams) => {
    const { dispatch } = useServices(injectDispatch);
    const reportToAnalytics = useExchangeAnalyticsStepReport(
        variant === 'revoke' ? 'revoke-preview' : 'approval-preview',
    );

    const quote = useSelector(selectTradingExchangeSelectedQuote);

    const {
        isReady: isFlowReady,
        isConfirming,
        error: confirmError,
        confirmApproval,
        onApprovalTypeChange,
    } = useApprovalFlow();

    const coinSymbol = useSelector((state: TradingRootState) =>
        selectTradingCoinSymbolByCryptoId(state, quote?.send),
    );

    const {
        fee,
        isLoading: isComposingFees,
        error: feeError,
        isFeeUnavailable,
    } = useEvmApprovalFees({
        approvalTypeOverride: variant === 'revoke' ? 'ZERO' : undefined,
    });

    const isLoading = isConfirming || isComposingFees;
    const error = confirmError || feeError;
    const isReady = !isLoading && !error && fee !== undefined;

    const hasConfirmedRef = useRef(false);

    useEffect(() => {
        if (hasConfirmedRef.current) {
            return;
        }

        if (!quote) {
            console.error('No quote to confirm approval');

            return;
        }

        if (!isFlowReady) {
            return;
        }

        hasConfirmedRef.current = true;

        const approvalType = getStepApprovalType(quote, { variant, isAfterRevoke });
        const quoteWithType =
            quote.approvalType === approvalType
                ? quote
                : ({ ...quote, approvalType } satisfies ExchangeTrade);

        if (quoteWithType !== quote) {
            dispatch(tradingExchangeActions.saveSelectedQuote(quoteWithType));
        }

        confirmApproval(quoteWithType);

        reportToAnalytics('visit');
    }, [quote, isFlowReady, variant, isAfterRevoke, dispatch, confirmApproval, reportToAnalytics]);

    useOnNavigationRemove({
        actionTypes: DEFAULT_BACK_NAVIGATION_ACTIONS,
        onRemoveAttempt: () => {
            dispatch(tradingExchangeActions.saveSelectedQuote(undefined));
            reportToAnalytics('cancel');
        },
    });

    const onApprovalTypeChangeWithAnalytics = (approvalType: DexApprovalType) => {
        onApprovalTypeChange(approvalType);
        reportToAnalytics(`value_change`);
    };

    return {
        quote,
        coinSymbol,
        isReady,
        isDisabled: !!error || isFeeUnavailable,
        onApprovalTypeChange: onApprovalTypeChangeWithAnalytics,
    };
};

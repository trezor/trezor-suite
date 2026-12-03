import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { useSelector, useStore } from 'react-redux';

import { useNetInfo } from '@react-native-community/netinfo';
import { useFocusEffect } from '@react-navigation/native';
import { type ExchangeBridgeSpeed } from 'invity-api';

import {
    type TradingRootState,
    exchangeThunks,
    hasEip712SignData,
    isFinalStatus,
    selectTradingExchangeFormStep,
    selectTradingExchangeSelectedQuote,
} from '@suite-common/trading';
import { useAlert } from '@suite-native/alerts';
import { VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { Screen, TradingStackRoutes } from '@suite-native/navigation';
import { useExchangeAnalyticsStepReport } from '@suite-native/trading-analytics';
import { Footer } from '@suite-native/trading-provider-utils';
import {
    selectExchangeSelectedReceiveAccount,
    selectExchangeSelectedSendAccount,
} from '@suite-native/trading-state';
import { type TradingStackScreenProps } from '@suite-native/trading-types';
import { useSubscribeForSolanaBlockUpdates } from '@suite-native/transaction-management';
import { useServices } from '@trezor/dependency-injection';
import { useDebounce } from '@trezor/react-utils';
import { injectDispatch } from '@trezor/redux-utils';

import {
    ExchangePreviewFooter,
    ExchangePreviewScreenHeader,
    ExchangePreviewView,
} from '../components/exchange/ExchangePreview';
import { useExchangeFlow } from '../hooks/exchange/useExchangeFlow';
import { useCloseTradingFlow } from '../hooks/general/useCloseTradingFlow';
import { clearTradingStateThunk } from '../thunks';
import { getReceiveAccountAddressText } from '../utils/general/receiveAccountUtils';

export type TradingExchangePreviewScreenProps =
    TradingStackScreenProps<TradingStackRoutes.TradingExchangePreview>;

export const TradingExchangePreviewScreen = ({
    navigation,
    route: { params },
}: TradingExchangePreviewScreenProps) => {
    const { isApproved } = params;
    const { showAlert } = useAlert();
    const closeTradingFlow = useCloseTradingFlow();
    const { dispatch } = useServices(injectDispatch);
    const debounce = useDebounce();
    const { isInternetReachable } = useNetInfo();
    const quote = useSelector(selectTradingExchangeSelectedQuote);
    const fromAccount = useSelector(selectExchangeSelectedSendAccount);
    const toAccount = useSelector(selectExchangeSelectedReceiveAccount);
    const hasRequestedTradeConfirmation = useRef(false);

    const reportToAnalytics = useExchangeAnalyticsStepReport('transaction-preview');
    const reportVisit = useEffectEvent(() => {
        reportToAnalytics('visit');
    });
    useEffect(() => {
        reportVisit();
    }, []);

    useSubscribeForSolanaBlockUpdates(fromAccount ?? null);

    const { txnErrorString, confirmTrade, abortConfirmTrade, composeTradingTransaction } =
        useExchangeFlow();
    const store = useStore<TradingRootState>();

    const [isConfirmationErrorRequested, setIsConfirmationErrorRequested] =
        useState<boolean>(false);
    const [isConfirmingTrade, setIsConfirmingTrade] = useState(false);

    const isFinalized = isFinalStatus('exchange', quote?.status);

    const handleConfirmTrade = useCallback(async () => {
        const currentQuote = selectTradingExchangeSelectedQuote(store.getState());
        const addressText = getReceiveAccountAddressText(toAccount);

        if (!addressText) {
            console.warn('receiveAddress is not defined', currentQuote);
            setIsConfirmingTrade(false);

            return;
        }
        setIsConfirmingTrade(true);
        try {
            const success = await confirmTrade({
                receiveAddress: addressText,
                trade: currentQuote,
                approvalFlow: false,
                nextStep: () => {},
            });

            if (success) {
                const currentFormStep = selectTradingExchangeFormStep(store.getState());
                if (currentFormStep !== 'SIGN_DATA') {
                    await composeTradingTransaction();
                }
            }
            setIsConfirmingTrade(false);
        } catch (e) {
            setIsConfirmingTrade(false);
            debounce(() => {
                setIsConfirmationErrorRequested(true);
            });

            console.error('Failed to confirm trade', e);
        }
    }, [confirmTrade, debounce, composeTradingTransaction, store, toAccount]);

    const handleBridgeSpeedChange = async (bridgeSpeed: ExchangeBridgeSpeed) => {
        setIsConfirmingTrade(true);
        const result = await dispatch(exchangeThunks.setBridgeSpeedThunk({ bridgeSpeed }));

        if (!exchangeThunks.setBridgeSpeedThunk.fulfilled.match(result)) {
            setIsConfirmingTrade(false);

            return;
        }

        await handleConfirmTrade();
    };

    const onSignTransactionNavigation = useCallback(() => {
        hasRequestedTradeConfirmation.current = false;
        reportToAnalytics('continue');
    }, [reportToAnalytics]);

    useFocusEffect(
        useCallback(() => {
            if (!hasRequestedTradeConfirmation.current && !isFinalized) {
                hasRequestedTradeConfirmation.current = true;

                handleConfirmTrade();
            }
        }, [handleConfirmTrade, isFinalized]),
    );

    useEffect(() => {
        if (quote?.status === 'APPROVAL_REQ') {
            navigation.navigate(TradingStackRoutes.TradingExchangeApproval, {});
        }
    }, [navigation, quote?.status]);

    // clear trading state on unmount
    useEffect(
        () => () => {
            abortConfirmTrade();
            dispatch(clearTradingStateThunk());
        },
        [abortConfirmTrade, dispatch],
    );

    useEffect(() => {
        if (isConfirmationErrorRequested) {
            const description =
                isInternetReachable === false ? (
                    <Translation id="moduleTrading.error.deviceOfflineDescription" />
                ) : undefined;

            showAlert({
                title: (
                    <Translation id="moduleTrading.tradingExchangePreviewScreen.confirmationAlertTitle" />
                ),
                description,
                primaryButtonTitle: <Translation id="generic.buttons.tryAgain" />,
                primaryButtonColorProps: { intent: 'critical', priority: 'primary' },
                onPressPrimaryButton: () => {
                    handleConfirmTrade();
                    reportToAnalytics('retry');
                },
                secondaryButtonTitle: <Translation id="generic.buttons.cancel" />,
                secondaryButtonColorProps: { intent: 'critical', priority: 'secondary' },
                onPressSecondaryButton: () => {
                    closeTradingFlow();
                    reportToAnalytics('cancel');
                },
            });
            setIsConfirmationErrorRequested(false);
        }
    }, [
        handleConfirmTrade,
        isConfirmationErrorRequested,
        isInternetReachable,
        closeTradingFlow,
        showAlert,
        reportToAnalytics,
    ]);

    // EIP-712 signing has no on-chain transaction, so fee composition errors
    // (e.g. insufficient gas) are irrelevant.
    const errorString = hasEip712SignData(quote) ? null : (txnErrorString ?? quote?.error);

    return (
        <Screen
            header={<ExchangePreviewScreenHeader />}
            footer={
                <ExchangePreviewFooter
                    isContinueDisabled={!!errorString}
                    onSignTransactionNavigation={onSignTransactionNavigation}
                />
            }
        >
            <VStack spacing="sp16" flex={1}>
                <ExchangePreviewView
                    quote={quote}
                    txnErrorString={errorString}
                    onSignTransactionNavigation={onSignTransactionNavigation}
                    onSlippageConfirmed={handleConfirmTrade}
                    onBridgeSpeedChange={handleBridgeSpeedChange}
                    isConfirmingTrade={isConfirmingTrade}
                    isApproved={isApproved}
                />
                <Footer />
            </VStack>
        </Screen>
    );
};

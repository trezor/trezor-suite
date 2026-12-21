import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { injectDesktopApi } from '@suite/desktop-app-api';
import { gotoThunk } from '@suite/router';
import {
    buyThunks,
    getBuyTradeFromQuote,
    selectSelectedBuyQuote,
    selectSelectedBuyReceiveAccount,
    selectSubmittedBuyReceive,
    selectTradingBuyAccountKey,
    selectTradingBuyIsLoading,
    tradingBuyActions,
} from '@suite-common/trading';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { isDesktop } from '@trezor/env-utils';
import { injectDispatch } from '@trezor/redux-utils';

import { leaveTradingFlowThunk } from '../../../tradingFlow/tradingFlowThunks';
import { submitRequestForm } from '../../../utils/submitRequestForm';
import { createBuyTradeLink } from '../utils/createBuyTradeLink';

export const useBuyConfirm = () => {
    const { desktopApi, analytics, dispatch } = useServices(
        injectDesktopApi,
        injectDesktopAnalytics,
        injectDispatch,
    );

    const quote = useSelector(selectSelectedBuyQuote);
    const receive = useSelector(selectSubmittedBuyReceive);
    const isLoading = useSelector(selectTradingBuyIsLoading);
    const accountKey = useSelector(selectTradingBuyAccountKey);
    const account = useSelector(
        (state: AccountsRootState) => selectAccountByKey(state, accountKey) ?? undefined,
    );
    const receiveAccount = useSelector(selectSelectedBuyReceiveAccount);

    const isReady = !!quote && !!receive?.address && !!account;

    useEffect(() => {
        if (!isReady) {
            dispatch(
                leaveTradingFlowThunk({
                    fallback: { routeName: 'wallet-trading-buy' },
                }),
            );
        }
    }, [isReady, dispatch]);

    const confirmTrade = async () => {
        if (!isReady) {
            return;
        }

        const tradeAccount = receiveAccount ?? account;
        const returnUrl = await createBuyTradeLink(
            { desktopApi },
            {
                paymentId: quote.paymentId,
                account: tradeAccount,
            },
        );

        const processResponseData: Parameters<
            typeof buyThunks.confirmTradeThunk
        >[0]['processResponseData'] = response => {
            const form = response.tradeForm?.form;

            if (form) {
                submitRequestForm(
                    { desktopApi },
                    form.formMethod,
                    form.formAction,
                    form.formTarget || '_self',
                    form.fields,
                );
            }

            if (isDesktop()) {
                if (response.trade.paymentId) {
                    dispatch(tradingBuyActions.saveTransactionId(response.trade.paymentId));
                }

                dispatch(gotoThunk({ routeName: 'wallet-trading-buy-detail' }));
            }
        };

        const triggerAnalyticsTradeConfirmation = () => {
            analytics.report({
                type: events.tradeConfirmTradeEvent.name,
                payload: { action: 'buy' },
            });
        };

        return dispatch(
            buyThunks.confirmTradeThunk({
                selection: {
                    quote: getBuyTradeFromQuote(quote),
                    receive,
                },
                returnUrl,
                account: tradeAccount,
                processResponseData,
                triggerAnalyticsTradeConfirmation,
            }),
        ).unwrap();
    };

    return {
        hasQuote: !!quote && !!receive,
        confirmTrade,
        isConfirmDisabled: isLoading || !isReady,
    };
};

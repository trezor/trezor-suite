import {
    type CreateTradeSignatureRequestExchange,
    type CreateTradeSignatureRequestSell,
    type ExchangeTradeSigned,
    type SellFiatTradeSigned,
} from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { type PROTO } from '@trezor/connect';
import { getSlip44ByPath, validatePath } from '@trezor/connect-common';
import { type GeneralPrecomposedTransaction } from '@trezor/network-module-suite-common-types';
import { type WithServices, createThunk } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { type GetNonceThunkState, getNonceThunk } from './getNonce';
import {
    type GetPaymentRequestOutputsThunkState,
    getPaymentRequestOutputsThunk,
} from './getPaymentRequestOutputs';
import { type GetPurchaseAddressThunkState, getPurchaseAddressThunk } from './getPurchaseAddress';
import { type GetRefundAddressThunkState, getRefundAddressThunk } from './getRefundAddress';
import { TRADING_THUNK_PREFIX } from '../../constants';
import { getCachedTradingExchangeProviders } from '../../queries/catalogs/useTradingExchangeCatalogQuery';
import { getCachedTradingCoinSymbol } from '../../queries/catalogs/useTradingInfoCatalogQuery';
import { getCachedTradingSellProvider } from '../../queries/catalogs/useTradingSellCatalogQuery';
import { type TradingRootState } from '../../reducers/tradingCommonReducer';
import {
    selectTradingExchangeReceiveAccountKey,
    selectTradingExchangeReceiveAddress,
    selectTradingExchangeSelectedQuote,
    selectTradingSellSelectedQuote,
    selectTradingTradeApiKey,
} from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import { type TradingError, type TradingTradeSellExchangeType } from '../../types';
import { cryptoIdToNetwork } from '../../utils';
import {
    tradingExchangeCreatePaymentRequest,
    tradingSellCreatePaymentRequest,
} from '../../utils/signature/signatureUtils';
import { validatePaymentRequestSignature } from '../../utils/signature/validatePaymentRequest';
import { toTradingError } from '../../utils/tradingErrorUtils';

type CreateSignatureThunkProps = {
    type: TradingTradeSellExchangeType;
    account: Account;
    composedLevels: GeneralPrecomposedTransaction;
    formattedMaxAmount: string | undefined;
    destinationTag?: string;
};

export type CreatePaymentRequestsThunkState = AccountsRootState &
    GetNonceThunkState &
    GetPaymentRequestOutputsThunkState &
    GetPurchaseAddressThunkState &
    GetRefundAddressThunkState &
    TradingRootState;

export type CreatePaymentRequestsThunkDeps = WithServices<QueryClientDep>;

export const createPaymentRequestsThunk = createThunk<
    PROTO.PaymentRequest[],
    CreateSignatureThunkProps,
    {
        rejectValue: TradingError;
        state: CreatePaymentRequestsThunkState;
        extra: CreatePaymentRequestsThunkDeps;
    }
>(
    `${TRADING_THUNK_PREFIX}/createPaymentRequests`,
    async (
        { type, account, composedLevels, formattedMaxAmount, destinationTag },
        { dispatch, getState, fulfillWithValue, rejectWithValue, extra },
    ) => {
        try {
            const { mac: macRefund, path: pathRefund } = await dispatch(
                getRefundAddressThunk({ account }),
            ).unwrap();
            const nonce = await dispatch(getNonceThunk()).unwrap();

            if (!('outputs' in composedLevels)) {
                return rejectWithValue({
                    type: 'sign-tx-error',
                    code: 'payment-requests-failed',
                });
            }

            switch (type) {
                case 'exchange': {
                    const quote = selectTradingExchangeSelectedQuote(getState());
                    const providers = getCachedTradingExchangeProviders(extra.services.queryClient);
                    const receiveDisplaySymbol = getCachedTradingCoinSymbol(
                        extra.services.queryClient,
                        quote?.receive,
                    );

                    const receiveAccountKey = selectTradingExchangeReceiveAccountKey(getState());
                    const receiveAddress = selectTradingExchangeReceiveAddress(getState());
                    const receiveAccount = selectAccountByKey(getState(), receiveAccountKey);
                    const sendNetwork = cryptoIdToNetwork(quote?.send);

                    if (
                        !quote?.orderId ||
                        receiveAddress === undefined ||
                        !receiveAccount ||
                        !receiveDisplaySymbol ||
                        !sendNetwork
                    ) {
                        return rejectWithValue({
                            type: 'sign-tx-error',
                            code: 'payment-requests-failed',
                        });
                    }

                    const { mac: macPurchase, path: pathPurchase } = await dispatch(
                        getPurchaseAddressThunk({
                            account: receiveAccount,
                            address: receiveAddress,
                        }),
                    ).unwrap();

                    const outputs = await dispatch(
                        getPaymentRequestOutputsThunk({
                            account,
                            network: sendNetwork,
                            composedLevels,
                            destinationTag,
                        }),
                    ).unwrap();

                    const sendSlip44 = getSlip44ByPath(validatePath(pathRefund));
                    const receiveSlip44 = getSlip44ByPath(validatePath(pathPurchase));

                    const tradeApiKey = selectTradingTradeApiKey(getState(), quote.orderId);
                    const trade = await tradeApi.getSignedTrade<
                        ExchangeTradeSigned,
                        CreateTradeSignatureRequestExchange
                    >(
                        {
                            type: 'exchange',
                            id: quote.orderId,
                            nonce,
                            sendSlip44,
                            receiveSlip44,
                            outputs,
                        },
                        tradeApiKey,
                    );

                    const provider = trade?.exchange ? providers?.[trade.exchange] : undefined;
                    const sendStringAmount = formattedMaxAmount ?? trade?.sendStringAmount;

                    if (!provider || !trade || !sendStringAmount) {
                        return rejectWithValue({
                            type: 'sign-tx-error',
                            code: 'payment-requests-failed',
                        });
                    }

                    const paymentRequest = tradingExchangeCreatePaymentRequest({
                        trade,
                        provider,
                        macPurchase,
                        pathPurchase,
                        macRefund,
                        pathRefund,
                        nonce,
                        receiveSlip44,
                        receiveDisplaySymbol,
                        sendStringAmount,
                        sendTokenDecimals: composedLevels.token?.decimals,
                    });

                    if (!paymentRequest) {
                        return rejectWithValue({
                            type: 'sign-tx-error',
                            code: 'payment-requests-failed',
                        });
                    }

                    validatePaymentRequestSignature({
                        paymentRequest,
                        sendSlip44,
                        outputs,
                        sentAsset: {
                            network: sendNetwork.symbol,
                            isToken: !!composedLevels.token,
                        },
                    });

                    return fulfillWithValue([paymentRequest]);
                }
                case 'sell': {
                    const quote = selectTradingSellSelectedQuote(getState());

                    if (!quote?.paymentId || !quote.cryptoCurrency) {
                        return rejectWithValue({
                            type: 'sign-tx-error',
                            code: 'payment-requests-failed',
                        });
                    }

                    const sendNetwork = cryptoIdToNetwork(quote.cryptoCurrency);
                    if (!sendNetwork) {
                        return rejectWithValue({
                            type: 'sign-tx-error',
                            code: 'payment-requests-failed',
                        });
                    }

                    const sendDisplaySymbol = getCachedTradingCoinSymbol(
                        extra.services.queryClient,
                        quote.cryptoCurrency,
                    );

                    if (!sendDisplaySymbol) {
                        return rejectWithValue({
                            type: 'sign-tx-error',
                            code: 'payment-requests-failed',
                        });
                    }

                    const memoAmount = formattedMaxAmount ?? quote.cryptoStringAmount;
                    const memoText = `Selling ${memoAmount} ${sendDisplaySymbol} for ${quote.fiatStringAmount} ${quote.fiatCurrency}`;

                    const outputs = await dispatch(
                        getPaymentRequestOutputsThunk({
                            account,
                            network: sendNetwork,
                            composedLevels,
                            destinationTag,
                        }),
                    ).unwrap();

                    const sendSlip44 = getSlip44ByPath(validatePath(pathRefund));

                    const tradeApiKey = selectTradingTradeApiKey(getState(), quote.orderId);
                    const trade = await tradeApi.getSignedTrade<
                        SellFiatTradeSigned,
                        CreateTradeSignatureRequestSell
                    >(
                        {
                            type: 'sell',
                            id: quote.paymentId,
                            sendSlip44,
                            nonce,
                            outputs,
                            memoText,
                        },
                        tradeApiKey,
                    );

                    const provider = getCachedTradingSellProvider(
                        extra.services.queryClient,
                        trade?.exchange,
                    );
                    const sendStringAmount = formattedMaxAmount ?? trade?.cryptoStringAmount;

                    if (!provider || !trade || !sendStringAmount) {
                        return rejectWithValue({
                            type: 'sign-tx-error',
                            code: 'payment-requests-failed',
                        });
                    }

                    const paymentRequest = tradingSellCreatePaymentRequest({
                        trade,
                        provider,
                        macRefund,
                        pathRefund,
                        nonce,
                        memoText,
                        sendStringAmount,
                        sendTokenDecimals: composedLevels.token?.decimals,
                    });

                    if (!paymentRequest) {
                        return rejectWithValue({
                            type: 'sign-tx-error',
                            code: 'payment-requests-failed',
                        });
                    }

                    validatePaymentRequestSignature({
                        paymentRequest,
                        sendSlip44,
                        outputs,
                        sentAsset: {
                            network: sendNetwork.symbol,
                            isToken: !!composedLevels.token,
                        },
                    });

                    return fulfillWithValue([paymentRequest]);
                }

                default:
                    throw exhaustive(type);
            }
        } catch (error) {
            // `unwrap` rethrows a sub-thunk's trading error, which is kept over the fallback.
            return rejectWithValue(
                toTradingError(error, { type: 'sign-tx-error', code: 'payment-requests-failed' }),
            );
        }
    },
);

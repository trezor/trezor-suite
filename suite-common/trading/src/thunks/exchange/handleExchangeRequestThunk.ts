import { type ExchangeTrade, type ExchangeTradeQuoteRequest } from 'invity-api';

import { type AddressValidatorDep, injectAddressValidator } from '@suite-common/networks';
import { type QueryClientDep } from '@suite-common/react-query';
import { type Network } from '@suite-common/wallet-config';
import { type AccountsRootState, selectAccountByKey } from '@suite-common/wallet-core';
import { convertAmountSubunitsToUnits } from '@suite-common/wallet-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { TRADING_EXCHANGE_THUNK_PREFIX } from '../../constants';
import { getCachedTradingCoinSymbol } from '../../queries/catalogs/useTradingInfoCatalogQuery';
import { tradingExchangeActions } from '../../reducers/exchangeReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import { selectTradingExchangeQuotesRequest } from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import {
    type HandleExchangeRequestThunkProps,
    type MinimalExchangeFormProps,
    type TradingExchangeType,
} from '../../types';
import { addIdsToQuotes, getNetworkDecimalsWithFallback } from '../../utils';
import { exchangeUtils } from '../../utils/exchange/exchangeUtils';
import { isReceiveAddressCoherent } from '../../utils/exchange/receiveAddressCoherence';

type GetQuotesRequest = {
    requestData: ExchangeTradeQuoteRequest;
    signal: AbortSignal | null;
};

const getQuotesRequest = ({ requestData, signal }: GetQuotesRequest) =>
    tradeApi.getExchangeQuotes(requestData, signal);

type GetQuoteRequestData = {
    formValues: MinimalExchangeFormProps;
    network: Network;
    shouldSendInSats: boolean | undefined;
    isDexOnly?: boolean;
};

export const getQuoteRequestData = ({
    formValues,
    network,
    shouldSendInSats,
    isDexOnly,
}: GetQuoteRequestData): ExchangeTradeQuoteRequest | undefined => {
    const { outputs, receiveCryptoSelect, sendCryptoSelect, receiveAddress, fromAddress } =
        formValues;
    const decimals = getNetworkDecimalsWithFallback(network.symbol);

    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const firstOutput: (typeof outputs)[number] = outputs[0];
    const unformattedOutputAmount = firstOutput.amount ?? '';
    const sendStringAmount =
        unformattedOutputAmount && shouldSendInSats
            ? convertAmountSubunitsToUnits(unformattedOutputAmount, decimals)
            : unformattedOutputAmount;

    if (
        !receiveCryptoSelect?.id ||
        !sendCryptoSelect?.id ||
        !sendStringAmount ||
        Number(sendStringAmount) === 0
    ) {
        return undefined;
    }

    const request: ExchangeTradeQuoteRequest = {
        receive: receiveCryptoSelect.id,
        send: sendCryptoSelect.id,
        sendStringAmount,
        dex: isDexOnly ? 'exclusively' : 'enable',
        receiveAddress,
        fromAddress,
    };

    return request;
};

export type HandleExchangeRequestThunkState = AccountsRootState & TradingRootState;

export type HandleExchangeRequestThunkDeps = WithServices<
    { networks: AddressValidatorDep } & QueryClientDep
>;

export const handleExchangeRequestThunk = createThunk<
    ExchangeTrade[],
    HandleExchangeRequestThunkProps,
    {
        rejectValue: string;
        state: HandleExchangeRequestThunkState;
        extra: HandleExchangeRequestThunkDeps;
    }
>(
    `${TRADING_EXCHANGE_THUNK_PREFIX}/handleRequest`,
    async (
        {
            formValues,
            network,
            shouldSendInSats,
            composeRequestCallback,
            resolveFromAddress,
            isDexOnly,
        },
        { dispatch, getState, fulfillWithValue, rejectWithValue, signal, extra },
    ) => {
        const formRequestData = getQuoteRequestData({
            formValues,
            network,
            shouldSendInSats,
            isDexOnly,
        });

        if (!formRequestData) {
            dispatch(tradingActions.stopRefetchQuotes());

            return rejectWithValue('Invalid request data');
        }

        const { receiveAccountKey } = formValues;
        const receiveAccount = receiveAccountKey
            ? selectAccountByKey(getState(), receiveAccountKey)
            : undefined;

        if (
            !isReceiveAddressCoherent({
                addressValidator: injectAddressValidator(extra.services).addressValidator,
                receiveAddress: formRequestData.receiveAddress,
                receiveCryptoId: formRequestData.receive,
                receiveAccountKey,
                receiveAccountSymbol: receiveAccount?.symbol,
            })
        ) {
            dispatch(tradingActions.stopRefetchQuotes());

            return rejectWithValue('Invalid request data');
        }

        const resolvedFromAddress = await resolveFromAddress?.();

        if (signal.aborted) {
            dispatch(tradingActions.stopRefetchQuotes());

            return rejectWithValue('Request was aborted');
        }

        const requestData: ExchangeTradeQuoteRequest = resolvedFromAddress
            ? { ...formRequestData, fromAddress: resolvedFromAddress }
            : formRequestData;

        const currentQuotesRequest = selectTradingExchangeQuotesRequest(getState());
        if (currentQuotesRequest && requestData.receive !== currentQuotesRequest.receive) {
            dispatch(tradingExchangeActions.clearQuotes());
        }

        let allQuotes: ExchangeTrade[];
        let requestSucceeded = false;
        try {
            allQuotes = (await getQuotesRequest({ requestData, signal })) ?? [];
            requestSucceeded = true;
        } finally {
            if (!requestSucceeded) {
                dispatch(tradingActions.stopRefetchQuotes());
            }
        }

        if (signal.aborted) {
            dispatch(tradingActions.stopRefetchQuotes());

            return rejectWithValue('Request was aborted');
        }

        if (!Array.isArray(allQuotes) || allQuotes.length === 0) {
            dispatch(tradingActions.stopRefetchQuotes());
            dispatch(tradingExchangeActions.saveQuotes([]));

            return fulfillWithValue([]);
        }

        const currency =
            getCachedTradingCoinSymbol(extra.services.queryClient, requestData.send) ??
            requestData.send;
        const limits = exchangeUtils.getAmountLimits({ quotes: allQuotes, currency });

        const successQuotes = addIdsToQuotes<TradingExchangeType>(
            exchangeUtils.getSuccessQuotesOrdered(allQuotes),
            'exchange',
        );

        dispatch(tradingExchangeActions.setAmountLimits(limits));
        dispatch(tradingExchangeActions.saveQuotes(successQuotes));
        dispatch(tradingExchangeActions.saveQuoteRequest(requestData));

        const { setMaxOutputId } = formValues;

        // compose transaction only when is not computed from max balance
        // max balance has to be computed before request
        const shouldComposeRequest = setMaxOutputId === undefined && !limits;

        if (shouldComposeRequest) {
            composeRequestCallback();
        }

        dispatch(tradingActions.setRefetchQuotesTimestamp(Date.now()));

        return fulfillWithValue(successQuotes);
    },
);

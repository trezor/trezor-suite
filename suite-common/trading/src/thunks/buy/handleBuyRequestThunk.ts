import { type BuyTrade, type BuyTradeQuoteRequest } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type Network } from '@suite-common/wallet-config';
import { convertAmountSubunitsToUnits } from '@suite-common/wallet-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { TRADING_BUY_THUNK_PREFIX } from '../../constants';
import { getCachedTradingCoinSymbol } from '../../queries/catalogs/useTradingInfoCatalogQuery';
import { tradingBuyActions } from '../../reducers/buyReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import { selectTradingBuyQuotesRequest } from '../../selectors/tradingSelectors';
import { tradeApi } from '../../tradeApi';
import type { HandleBuyRequestThunkProps, TradingBuyFormProps } from '../../types';
import { getNetworkDecimalsWithFallback } from '../../utils';
import { processBuyQuotes } from '../../utils/buy/processBuyQuotes';
import { isCountrySubdivisionEmpty } from '../../utils/countryUtils';

type GetQuotesRequest = {
    requestData: BuyTradeQuoteRequest;
    signal: AbortSignal | null;
};

const getQuotesRequest = ({ requestData, signal }: GetQuotesRequest) =>
    tradeApi.getBuyQuotes(requestData, signal);

type GetQuoteRequestData = {
    formValues: TradingBuyFormProps;
    quotesRequest: BuyTradeQuoteRequest | undefined;
    network: Network;
    shouldSendInSats: boolean | undefined;
};

const getQuoteRequestData = ({
    formValues,
    quotesRequest,
    network,
    shouldSendInSats,
}: GetQuoteRequestData): BuyTradeQuoteRequest | undefined => {
    const {
        fiatInput,
        cryptoInput,
        currencySelect,
        cryptoSelect,
        countrySelect,
        amountInCrypto,
        countrySubdivisionSelect,
    } = formValues;

    const decimals = getNetworkDecimalsWithFallback(network.symbol);
    const cryptoStringAmount =
        cryptoInput && shouldSendInSats
            ? convertAmountSubunitsToUnits(cryptoInput, decimals)
            : cryptoInput;

    const request = {
        wantCrypto: amountInCrypto,
        fiatCurrency: currencySelect
            ? currencySelect?.value.toUpperCase()
            : (quotesRequest?.fiatCurrency ?? ''),
        receiveCurrency: cryptoSelect?.id ?? quotesRequest?.receiveCurrency,
        country: countrySelect?.value ?? quotesRequest?.country,
        fiatStringAmount: fiatInput ?? quotesRequest?.fiatStringAmount,
        cryptoStringAmount: cryptoStringAmount ?? quotesRequest?.cryptoStringAmount,
        receiveAddress: formValues.receiveAddress,
    };

    // no need to fetch quotes if amount is not set
    if ((!request.fiatStringAmount && !request.cryptoStringAmount) || !request.receiveCurrency) {
        return undefined;
    }

    // do not fetch quotes until subdivision is set when country has subdivisions
    if (isCountrySubdivisionEmpty(request.country, countrySubdivisionSelect?.value)) {
        return undefined;
    }

    return {
        ...request,
        subdivision: countrySubdivisionSelect?.value,
    };
};

export type HandleBuyRequestThunkState = TradingRootState;

export type HandleBuyRequestThunkDeps = WithServices<QueryClientDep>;

export const handleBuyRequestThunk = createThunk<
    BuyTrade[],
    HandleBuyRequestThunkProps | BuyTradeQuoteRequest,
    {
        rejectValue: string;
        state: HandleBuyRequestThunkState;
        extra: HandleBuyRequestThunkDeps;
    }
>(
    `${TRADING_BUY_THUNK_PREFIX}/handleRequest`,
    async (input, { dispatch, getState, fulfillWithValue, rejectWithValue, signal, extra }) => {
        const requestData =
            'formValues' in input
                ? getQuoteRequestData({
                      ...input,
                      quotesRequest: selectTradingBuyQuotesRequest(getState()),
                  })
                : input;

        if (!requestData) {
            dispatch(tradingActions.stopRefetchQuotes());

            return rejectWithValue('Invalid request data');
        }

        const allQuotes = (await getQuotesRequest({ requestData, signal })) ?? [];

        if (signal.aborted) {
            dispatch(tradingActions.stopRefetchQuotes());

            return rejectWithValue('Request was aborted');
        }

        if (!Array.isArray(allQuotes) || allQuotes.length === 0) {
            dispatch(tradingActions.stopRefetchQuotes());

            const quotesSuccess: BuyTrade[] = [];
            dispatch(tradingBuyActions.setAmountLimits(undefined));
            dispatch(tradingBuyActions.saveQuotes(quotesSuccess));
            dispatch(tradingBuyActions.saveQuoteRequest(requestData));

            return fulfillWithValue(quotesSuccess);
        }

        const { quotes: quotesSuccess, amountLimits } = processBuyQuotes({
            quotes: allQuotes,
            request: requestData,
            cryptoCurrencyLabel:
                getCachedTradingCoinSymbol(
                    extra.services.queryClient,
                    requestData.receiveCurrency,
                ) ?? requestData.receiveCurrency,
        });

        dispatch(tradingBuyActions.saveQuotes(quotesSuccess));
        dispatch(tradingBuyActions.setAmountLimits(amountLimits));
        dispatch(tradingBuyActions.saveQuoteRequest(requestData));
        dispatch(tradingActions.setRefetchQuotesTimestamp(Date.now()));

        return fulfillWithValue(quotesSuccess);
    },
);

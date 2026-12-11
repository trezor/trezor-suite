import { type SellFiatTrade, type SellFiatTradeQuoteRequest } from 'invity-api';

import { type QueryClientDep } from '@suite-common/react-query';
import { type Network } from '@suite-common/wallet-config';
import { convertAmountSubunitsToUnits } from '@suite-common/wallet-utils';
import { type WithServices, createThunk } from '@trezor/redux-utils';

import { TRADING_DEFAULT_SELL_FLOWS, TRADING_SELL_THUNK_PREFIX } from '../../constants';
import { getCachedTradingCoinSymbol } from '../../queries/catalogs/useTradingInfoCatalogQuery';
import { tradingSellActions } from '../../reducers/sellReducer';
import { type TradingRootState, tradingActions } from '../../reducers/tradingCommonReducer';
import { tradeApi } from '../../tradeApi';
import {
    type HandleSellRequestThunkProps,
    type MinimalSellFormProps,
    type TradingSellType,
} from '../../types';
import {
    addIdsToQuotes,
    filterQuotesAccordingTags,
    getNetworkDecimalsWithFallback,
    tradingGetSuccessQuotes,
} from '../../utils';
import { isCountrySubdivisionEmpty } from '../../utils/countryUtils';
import { sellUtils } from '../../utils/sell/sellUtils';

type GetQuotesRequest = {
    requestData: SellFiatTradeQuoteRequest;
    signal: AbortSignal | null;
};

const getQuotesRequest = ({ requestData, signal }: GetQuotesRequest) =>
    tradeApi.getSellQuotes(requestData, signal);

type GetQuoteRequestData = {
    formValues: MinimalSellFormProps;
    network: Network;
    shouldSendInSats: boolean | undefined;
};

const getQuoteRequestData = ({
    formValues,
    network,
    shouldSendInSats,
}: GetQuoteRequestData): SellFiatTradeQuoteRequest | null => {
    const { outputs, countrySelect, sendCryptoSelect, amountInCrypto } = formValues;
    const decimals = getNetworkDecimalsWithFallback(network.symbol);

    // @ts-expect-error: indexing with noUncheckedIndexedAccess
    const firstOutput: (typeof outputs)[number] = outputs[0];
    const fiatStringAmount = firstOutput.fiat;
    const unformattedOutputAmount = firstOutput.amount;
    const cryptoStringAmount =
        unformattedOutputAmount && shouldSendInSats
            ? convertAmountSubunitsToUnits(unformattedOutputAmount, decimals)
            : unformattedOutputAmount;
    const currencySelect = firstOutput.currency;

    if (
        (!fiatStringAmount && (!cryptoStringAmount || Number(cryptoStringAmount) === 0)) ||
        !currencySelect?.value ||
        !sendCryptoSelect
    ) {
        return null;
    }

    const request = {
        amountInCrypto,
        cryptoCurrency: sendCryptoSelect.id,
        fiatCurrency: currencySelect.value.toUpperCase(),
        country: countrySelect.value,
        subdivision: formValues.countrySubdivisionSelect?.value,
        cryptoStringAmount,
        fiatStringAmount,
        flows: TRADING_DEFAULT_SELL_FLOWS,
    };

    // Do not fetch quotes until subdivision is set when country has subdivisions.
    if (isCountrySubdivisionEmpty(request.country, formValues.countrySubdivisionSelect?.value)) {
        return null;
    }

    return request;
};

export type HandleSellRequestThunkState = TradingRootState;

export type HandleSellRequestThunkDeps = WithServices<QueryClientDep>;

export const handleSellRequestThunk = createThunk<
    SellFiatTrade[],
    HandleSellRequestThunkProps,
    {
        rejectValue: string;
        state: HandleSellRequestThunkState;
        extra: HandleSellRequestThunkDeps;
    }
>(
    `${TRADING_SELL_THUNK_PREFIX}/handleRequest`,
    async (
        { formValues, network, shouldSendInSats, composeRequestCallback },
        { dispatch, fulfillWithValue, rejectWithValue, signal, extra },
    ) => {
        const requestData = getQuoteRequestData({
            formValues,
            network,
            shouldSendInSats,
        });

        if (!requestData) {
            dispatch(tradingActions.stopRefetchQuotes());

            return rejectWithValue('Invalid request data');
        }

        let allQuotes: SellFiatTrade[];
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

            const quotesSuccess: SellFiatTrade[] = [];
            dispatch(tradingSellActions.setAmountLimits(undefined));
            dispatch(tradingSellActions.saveQuotes(quotesSuccess));
            dispatch(tradingSellActions.saveQuoteRequest(requestData));

            return fulfillWithValue(quotesSuccess);
        }

        const currency =
            getCachedTradingCoinSymbol(extra.services.queryClient, requestData.cryptoCurrency) ??
            requestData.cryptoCurrency;
        const limits = sellUtils.getAmountLimits({
            request: requestData,
            quotes: allQuotes,
            currency,
        });

        const quotesDefault = filterQuotesAccordingTags<TradingSellType>(
            addIdsToQuotes<TradingSellType>(allQuotes, 'sell'),
        );
        // without errors
        const successQuotes = tradingGetSuccessQuotes<TradingSellType>(quotesDefault);

        dispatch(tradingSellActions.saveQuotes(successQuotes));
        dispatch(tradingSellActions.saveQuoteRequest(requestData));
        dispatch(tradingSellActions.setAmountLimits(limits));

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

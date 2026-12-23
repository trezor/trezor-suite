import { createHash } from 'crypto';
import type {
    BuyListResponse,
    BuyTrade,
    BuyTradeFormResponse,
    BuyTradeQuoteRequest,
    BuyTradeQuoteResponse,
    BuyTradeRequest,
    BuyTradeResponse,
    ConfirmExchangeTradeRequest,
    CreateTradeSignatureRequestExchange,
    CreateTradeSignatureRequestSell,
    ExchangeListResponse,
    ExchangeTrade,
    ExchangeTradeQuoteRequest,
    ExchangeTradeQuoteResponse,
    ExchangeTradeSigned,
    SellFiatTrade,
    SellFiatTradeQuoteRequest,
    SellFiatTradeQuoteResponse,
    SellFiatTradeRequest,
    SellFiatTradeResponse,
    SellFiatTradeSigned,
    SellListResponse,
    SellVoucherTradeQuoteRequest,
    SellVoucherTradeRequest,
} from 'invity-api';

import { getOsName, getSuiteVersion, isDesktop, isNative } from '@trezor/env-utils';

import {
    type TradeServerEnvironment,
    type TradeServers,
    type TradingInfoResponse,
    type TradingOTC,
    type TradingPaymentMethodType,
    type TradingTradeType,
    type TradingType,
    type TradingWatchTradeResponsePropsMap,
} from './types';
import { parseBtcSwapComposeTemplate } from './utils/exchange/btcSwapComposeTemplateSchema';

type BodyType =
    | BuyTrade
    | ExchangeTradeQuoteRequest
    | ConfirmExchangeTradeRequest
    | ExchangeTrade
    | BuyTradeQuoteRequest
    | BuyTradeRequest
    | SellVoucherTradeQuoteRequest
    | SellVoucherTradeRequest
    | SellFiatTradeRequest;

type SignalType = AbortSignal | null | undefined;

class TradeApi {
    readonly SERVERS: TradeServers = {
        production: 'https://exchange.trezor.io',
        staging: 'https://staging-exchange.trezor.io',
        dev: 'https://dev-exchange.trezor.io',
        localhost: 'http://localhost:3330',
    };

    private getServerEnvironment: () => TradeServerEnvironment | undefined = () => undefined;

    // info service
    private readonly INFO = '/api/info';
    // SLIP24 - sign trade
    private readonly TRADE_SIGN = '/api/sign-trade';

    // exchange service
    private readonly EXCHANGE_LIST = '/api/v3/exchange/list';
    private readonly EXCHANGE_QUOTES = '/api/v3/exchange/quotes';
    private readonly EXCHANGE_DO_TRADE = '/api/v3/exchange/trade';
    private readonly EXCHANGE_WATCH_TRADE = '/api/v3/exchange/watch/{{counter}}';

    // buy service
    private readonly BUY_LIST = '/api/v3/buy/list';
    private readonly BUY_QUOTES = '/api/v3/buy/quotes';
    private readonly BUY_DO_TRADE = '/api/v3/buy/trade';
    private readonly BUY_GET_TRADE_FORM = '/api/v3/buy/tradeform';
    private readonly BUY_WATCH_TRADE = '/api/v3/buy/watch/{{counter}}';

    // sell service
    private readonly SELL_LIST = '/api/v3/sell/list';
    private readonly SELL_FIAT_QUOTES = '/api/v3/sell/fiat/quotes';
    private readonly SELL_FIAT_DO_TRADE = '/api/v3/sell/fiat/trade';
    private readonly SELL_FIAT_CONFIRM = '/api/v3/sell/fiat/confirm';
    private readonly SELL_FIAT_WATCH_TRADE = '/api/v3/sell/fiat/watch/{{counter}}';

    // otc service
    private readonly OTC_INFO = '/api/v2/otc';

    private static apiKey: string | undefined;

    private getApiKey() {
        if (!TradeApi.apiKey) {
            throw Error('apiKey not created');
        }

        return TradeApi.apiKey;
    }

    getApiServerUrl() {
        return this.SERVERS[this.getServerEnvironment() ?? 'production'];
    }

    getCurrentApiKey() {
        return TradeApi.apiKey;
    }

    setApiKey(apiKey: string) {
        TradeApi.apiKey = apiKey;
    }

    createAnonymousApiKey(anonymousId: string) {
        TradeApi.apiKey = createHash('sha256').update(anonymousId).digest('hex');
    }

    setServerEnvironmentGetter(getServerEnvironment: () => TradeServerEnvironment | undefined) {
        this.getServerEnvironment = getServerEnvironment;
    }

    private getSuiteTraceHeader(apiKey: string) {
        return createHash('sha256').update(apiKey).digest('hex');
    }

    private getOptionAPIHeader() {
        if (isNative()) return 'X-SuiteN-Api';
        if (isDesktop()) return 'X-SuiteA-Api';

        return 'X-SuiteW-Api';
    }

    private options(
        body: BodyType = {},
        method = 'POST',
        apiHeaderValue?: string,
        signal?: SignalType,
    ): RequestInit {
        const apiHeader = this.getOptionAPIHeader();
        const apiKey = apiHeaderValue || this.getApiKey();

        return {
            method,
            mode: 'cors',
            headers: {
                [apiHeader]: apiKey,
                'X-Trace-Id': this.getSuiteTraceHeader(apiKey),
                'X-Suite-Version': getSuiteVersion(),
                'X-Suite-Platform': getOsName(),
                ...(method === 'POST' && {
                    'Cache-Control': 'no-cache',
                    'Content-Type': 'application/json',
                }),
            },
            ...(method === 'POST' && {
                body: JSON.stringify(body),
            }),
            signal,
        };
    }

    private async request(
        url: string,
        body: BodyType = {},
        method = 'POST',
        apiHeaderValue?: string,
        signal?: SignalType,
    ): Promise<any> {
        const finalUrl = `${this.getApiServerUrl()}${url}`;
        const opts = this.options(body, method, apiHeaderValue, signal);

        return await fetch(finalUrl, opts).then(response => {
            if (response.ok) {
                return response
                    .json()
                    .then(json => json)
                    .catch(error => {
                        throw Error(`Not possible to parse response ${error.message}`);
                    });
            }

            return response
                .json()
                .then(output => {
                    if (output.error) {
                        return output;
                    }
                    throw Error(`Request rejected with status ${response.status}`);
                })
                .catch(error => {
                    throw Error(`Not possible to parse response ${error.message}`);
                });
        });
    }

    getInfo = async (): Promise<TradingInfoResponse> => {
        const response = await this.request(this.INFO, {}, 'GET');

        return {
            ...response,
            config: {
                btcSwapComposeTemplate: parseBtcSwapComposeTemplate(
                    response.config?.btcSwapComposeTemplate,
                ),
            },
        };
    };

    getExchangeList = (): Promise<ExchangeListResponse> =>
        this.request(this.EXCHANGE_LIST, {}, 'GET');

    getExchangeQuotes = async (
        params: ExchangeTradeQuoteRequest,
        signal?: SignalType,
    ): Promise<ExchangeTrade[] | undefined> => {
        try {
            const response: ExchangeTradeQuoteResponse = await this.request(
                this.EXCHANGE_QUOTES,
                params,
                'POST',
                undefined,
                signal,
            );

            return response;
        } catch (error) {
            if (error.name === 'AbortError') return;

            console.error('[getExchangeQuotes]', error);
        }
    };

    doExchangeTrade = async (
        tradeRequest: ConfirmExchangeTradeRequest,
        signal?: SignalType,
    ): Promise<ExchangeTrade> => {
        try {
            const response: ExchangeTrade = await this.request(
                this.EXCHANGE_DO_TRADE,
                tradeRequest,
                'POST',
                undefined,
                signal,
            );

            return response;
        } catch (error) {
            console.error('[doExchangeTrade]', error);

            return { error: error.toString(), exchange: tradeRequest.trade.exchange };
        }
    };

    getBuyList = (): Promise<BuyListResponse> => this.request(this.BUY_LIST, {}, 'GET');

    getBuyQuotes = async (
        params: BuyTradeQuoteRequest,
        signal?: SignalType,
    ): Promise<BuyTradeQuoteResponse | undefined> => {
        try {
            const response: BuyTradeQuoteResponse = await this.request(
                this.BUY_QUOTES,
                params,
                'POST',
                undefined,
                signal,
            );

            return response;
        } catch (error) {
            if (error.name === 'AbortError') return;

            console.error('[getBuyQuotes]', error);
        }
    };

    private fetchQuotes = async <TQuote>(
        url: string,
        params: BodyType,
        signal?: SignalType,
    ): Promise<TQuote[]> => {
        const response: TQuote[] | Record<string, unknown> = await this.request(
            url,
            params,
            'POST',
            undefined,
            signal,
        );

        if (Array.isArray(response)) {
            return response;
        }

        // The endpoint can also return an empty object when there are no offers.
        if (response && typeof response === 'object' && Object.keys(response).length === 0) {
            return [];
        }

        throw new Error(`Invalid quotes response from ${url}`);
    };

    fetchBuyQuotes = (
        params: BuyTradeQuoteRequest,
        signal?: SignalType,
    ): Promise<BuyTradeQuoteResponse> =>
        this.fetchQuotes<BuyTrade>(this.BUY_QUOTES, params, signal);

    doBuyTrade = async (tradeRequest: BuyTradeRequest): Promise<BuyTradeResponse> => {
        try {
            const response: BuyTradeResponse = await this.request(
                this.BUY_DO_TRADE,
                tradeRequest,
                'POST',
            );

            return response;
        } catch (error) {
            console.error('[doBuyTrade]', error);

            return { trade: { error: error.toString(), exchange: tradeRequest.trade.exchange } };
        }
    };

    getBuyTradeForm = async (tradeRequest: BuyTradeRequest): Promise<BuyTradeFormResponse> => {
        try {
            const response: BuyTradeFormResponse = await this.request(
                this.BUY_GET_TRADE_FORM,
                tradeRequest,
                'POST',
            );

            return response;
        } catch (error) {
            console.error('[getBuyTradeForm]', error);

            return { error: error.toString() };
        }
    };

    getSellList = (): Promise<SellListResponse> => this.request(this.SELL_LIST, {}, 'GET');

    fetchSellQuotes = (
        params: SellFiatTradeQuoteRequest,
        signal?: SignalType,
    ): Promise<SellFiatTradeQuoteResponse> =>
        this.fetchQuotes<SellFiatTrade>(this.SELL_FIAT_QUOTES, params, signal);

    getSellQuotes = async (
        params: SellFiatTradeQuoteRequest,
        signal?: SignalType,
    ): Promise<SellFiatTrade[] | undefined> => {
        try {
            const response: SellFiatTradeQuoteResponse = await this.request(
                this.SELL_FIAT_QUOTES,
                params,
                'POST',
                undefined,
                signal,
            );

            return response;
        } catch (error) {
            if (error.name === 'AbortError') return;

            console.error('[getSellQuotes]', error);
        }
    };

    doSellTrade = async (tradeRequest: SellFiatTradeRequest): Promise<SellFiatTradeResponse> => {
        try {
            const response: SellFiatTradeResponse = await this.request(
                this.SELL_FIAT_DO_TRADE,
                tradeRequest,
                'POST',
            );

            return response;
        } catch (error) {
            console.error('[doSellTrade]', error);

            return { trade: { error: error.toString(), exchange: tradeRequest.trade.exchange } };
        }
    };

    doSellConfirm = async (trade: SellFiatTrade, apiKey?: string): Promise<SellFiatTrade> => {
        try {
            const response: SellFiatTrade = await this.request(
                this.SELL_FIAT_CONFIRM,
                trade,
                'POST',
                apiKey,
            );

            return response;
        } catch (error) {
            console.error('[doSellConfirm]', error);

            return { error: error.toString(), exchange: trade.exchange };
        }
    };

    getCoinLogoUrl(coin: string): string {
        return `${this.getApiServerUrl()}/images/coins/suite/${coin}.svg`;
    }

    getProviderLogoUrl(logo: string): string {
        return `${this.getApiServerUrl()}/images/exchange/${logo}`;
    }

    getPaymentMethodUrl(paymentMethod: TradingPaymentMethodType): string {
        return `${this.getApiServerUrl()}/images/paymentMethods/suite/${paymentMethod}.svg`;
    }

    private getWatchTradeData = (tradeType: TradingType) => {
        const tradesData = {
            exchange: {
                url: this.EXCHANGE_WATCH_TRADE,
                logPrefix: '[watchExchangeTrade]',
            },
            buy: {
                url: this.BUY_WATCH_TRADE,
                logPrefix: '[watchBuyTrade]',
            },

            sell: {
                url: this.SELL_FIAT_WATCH_TRADE,
                logPrefix: '[watchSellFiatTrade]',
            },
        };

        return tradesData[tradeType];
    };

    watchTrade = async <T extends TradingType>(
        tradeData: TradingTradeType,
        tradeType: TradingType,
        counter: number,
        apiKey?: string,
    ): Promise<TradingWatchTradeResponsePropsMap[T]> => {
        const tradesData = this.getWatchTradeData(tradeType);

        try {
            const response: TradingWatchTradeResponsePropsMap[T] = await this.request(
                tradesData.url.replace('{{counter}}', counter.toString()),
                tradeData,
                'POST',
                apiKey,
            );

            return response;
        } catch (error) {
            console.error(tradesData.logPrefix, error);

            return { error: error.toString() };
        }
    };

    getOTCData = async (): Promise<TradingOTC | undefined> => {
        try {
            const response = await this.request(this.OTC_INFO, {}, 'GET');

            if (response) {
                return response;
            }
        } catch (error) {
            console.error('[getOTCData]', error);
        }
    };

    getSignedTrade = async <
        T extends SellFiatTradeSigned | ExchangeTradeSigned,
        P extends CreateTradeSignatureRequestSell | CreateTradeSignatureRequestExchange,
    >(
        params: P,
        apiKey?: string,
    ): Promise<T | undefined> => {
        try {
            const response = await this.request(this.TRADE_SIGN, params, 'POST', apiKey);

            if (response) {
                return response;
            }
        } catch (error) {
            console.error('[getSignedTrade]', error);
        }
    };
}

export const tradeApi = new TradeApi();

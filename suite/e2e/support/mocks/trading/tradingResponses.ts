import { CDPSession, Page } from '@playwright/test';
import type {
    BuyListResponse,
    BuyProviderInfo,
    BuyTrade,
    ExchangeListResponse,
    ExchangeProviderInfo,
    ExchangeTrade,
    InfoResponse,
    SellFiatTrade,
    SellListResponse,
    SellProviderInfo,
} from 'invity-api';

import { tradeEndpoint } from '../../../fixtures/trading';

// A trade is created mid-test on demand; the list loads with the page.
const TRADE_TIMEOUT = 90_000;
const LIST_TIMEOUT = 30_000;

// Live responses of the trading API, one group per flow, read off the wire rather than from
// checked-in fixtures - live values differ between runs, and a stale provider list fails hard on
// whichever provider happens to win an offer. Only observes - it never routes, so it cannot
// collide with the routes the trading mock installs. Armed when the fixture is created, so no
// test has to arm anything before the click that triggers the request.
type FlowResponses<TTrade, TList, TProvider> = {
    /** The latest live trade of this flow - read it only after the UI shows the trade you created. */
    trade(): Promise<Required<TTrade>>;
    /** The full `list` response - providers plus, for buy/sell, the geo-detected extras. */
    list(): Promise<TList>;
    /** One provider's entry in the live list, found by its internal name. */
    provider(exchange: string): Promise<TProvider>;
    /** The display name of one provider in the live list. */
    companyName(exchange: string): Promise<string>;
    /**
     * The given provider when the live list offers it, otherwise the first one it offers.
     * Only providers passing `isEligible` are considered.
     */
    preferredProvider(
        exchange: string,
        isEligible?: (provider: TProvider) => boolean,
    ): Promise<TProvider>;
};

export type TradingResponses = {
    /** The coin info, which every trading view and the token actions wait for. */
    info(): Promise<InfoResponse>;
    buy: FlowResponses<BuyTrade, BuyListResponse, BuyProviderInfo>;
    sell: FlowResponses<SellFiatTrade, SellListResponse, SellProviderInfo>;
    swap: FlowResponses<ExchangeTrade, ExchangeListResponse, ExchangeProviderInfo>;
};

type ObservedResponse<T> = { get(): Promise<T> };

const observeJsonResponse = <T>(page: Page, cdp: CDPSession, endpoint: string, timeout: number) => {
    let latest: { body: T } | { error: Error } | undefined;
    let resolveFirstArrival!: () => void;
    const firstArrival = new Promise<void>(resolve => {
        resolveFirstArrival = resolve;
    });

    let requestId: string | undefined;
    cdp.on('Network.responseReceived', event => {
        if (event.response.url === endpoint) {
            requestId = event.requestId;
        }
    });

    page.on('response', async response => {
        if (response.url() !== endpoint) return;

        try {
            await response.finished();
            const { body } = await cdp.send('Network.getResponseBody', { requestId: requestId! });

            if (!response.ok()) {
                throw new Error(`${response.status()} - ${body}`);
            }

            latest = { body: JSON.parse(body) as T };
        } catch (error) {
            latest = { error: new Error(`Live response from ${endpoint} failed: ${error}`) };
        }
        resolveFirstArrival();
    });

    const get = async () => {
        let timer: ReturnType<typeof setTimeout>;
        const timedOut = new Promise<never>((_, reject) => {
            timer = setTimeout(
                () => reject(new Error(`No response from ${endpoint} within ${timeout}ms`)),
                timeout,
            );
        });

        try {
            await Promise.race([firstArrival, timedOut]);
        } finally {
            clearTimeout(timer!);
        }

        if ('error' in latest!) {
            throw latest.error;
        }

        return latest!.body;
    };

    return { get };
};

const createFlowResponses = <
    TTrade,
    TList,
    TProvider extends { name: string; companyName: string },
>(
    page: Page,
    cdp: CDPSession,
    endpoints: { trade: string; list: string },
    unwrapTrade: (body: unknown) => Required<TTrade>,
    selectProviders: (list: TList) => TProvider[],
): FlowResponses<TTrade, TList, TProvider> => {
    const tradeResponse: ObservedResponse<unknown> = observeJsonResponse(
        page,
        cdp,
        endpoints.trade,
        TRADE_TIMEOUT,
    );
    const listResponse: ObservedResponse<TList> = observeJsonResponse(
        page,
        cdp,
        endpoints.list,
        LIST_TIMEOUT,
    );

    const provider = async (exchange: string) => {
        const providers = selectProviders(await listResponse.get());
        const found = providers.find(item => item.name === exchange);

        if (!found) {
            throw new Error(
                `Provider "${exchange}" is not in the live list from ${endpoints.list}. Available: ${providers
                    .map(item => item.name)
                    .join(', ')}`,
            );
        }

        return found;
    };

    const preferredProvider = async (
        exchange: string,
        isEligible: (provider: TProvider) => boolean = () => true,
    ) => {
        const providers = selectProviders(await listResponse.get()).filter(isEligible);
        const found = providers.find(item => item.name === exchange) ?? providers[0];

        if (!found) {
            throw new Error(
                `The live list from ${endpoints.list} offers no eligible provider (preferred "${exchange}").`,
            );
        }

        return found;
    };

    return {
        trade: async () => unwrapTrade(await tradeResponse.get()),
        list: () => listResponse.get(),
        provider,
        companyName: async exchange => (await provider(exchange)).companyName,
        preferredProvider,
    };
};

// Buy and sell wrap both the trade and the providers in an envelope, swap returns them bare.
const unwrapBareTrade = <T>(body: unknown) => body as Required<T>;
const unwrapTradeEnvelope = <T>(body: unknown) => (body as { trade: Required<T> }).trade;

export const observeTradingResponses = async (page: Page): Promise<TradingResponses> => {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Network.enable', { maxResourceBufferSize: 100_000_000 });

    const infoResponse: ObservedResponse<InfoResponse> = observeJsonResponse(
        page,
        cdp,
        tradeEndpoint.info,
        LIST_TIMEOUT,
    );

    return {
        info: () => infoResponse.get(),
        buy: createFlowResponses(
            page,
            cdp,
            { trade: tradeEndpoint.buyTrade, list: tradeEndpoint.buyList },
            unwrapTradeEnvelope<BuyTrade>,
            (list: BuyListResponse) => list.providers,
        ),
        sell: createFlowResponses(
            page,
            cdp,
            { trade: tradeEndpoint.sellTrade, list: tradeEndpoint.sellList },
            unwrapTradeEnvelope<SellFiatTrade>,
            (list: SellListResponse) => list.providers,
        ),
        swap: createFlowResponses(
            page,
            cdp,
            { trade: tradeEndpoint.swapTrade, list: tradeEndpoint.swapList },
            unwrapBareTrade<ExchangeTrade>,
            (list: ExchangeListResponse) => list,
        ),
    };
};

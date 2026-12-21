import { type BuyTrade, type BuyTradeQuoteRequest } from 'invity-api';

import { BigNumber } from '@trezor/utils';
import { z } from '@trezor/zod';

import { tradeApi } from '../../tradeApi';
import { type TradingAmountLimitProps } from '../../types';
import { getBuyQuoteShortfall } from '../../utils/buy/buyQuoteShortfallUtils';
import { getTradingCoinInfoByCryptoId } from '../../utils/infoUtils';
import { type BuyCatalog } from '../catalogs/useBuyCatalogQuery';
import { type TradingInfoCatalog } from '../catalogs/useTradingInfoCatalogQuery';

declare const rawBuyQuote: unique symbol;
export type RawBuyQuote = { readonly [rawBuyQuote]: true };

export type BuyQuote = NonNullable<ReturnType<typeof mapBuyQuote>>;
export type BuyQuoteProvider = BuyQuote['provider'];
export type BuyQuotePaymentMethod = BuyQuote['paymentMethod'];

export type TradingBuyQuotesResult = {
    quotes: BuyQuote[];
    amountLimits: TradingAmountLimitProps | undefined;
};

type MapBuyQuoteParams = {
    raw: BuyTrade;
    request: BuyTradeQuoteRequest;
    buyCatalog: BuyCatalog;
    infoCatalog: TradingInfoCatalog;
};

const requiredText = z.string().regex(/\S/);
const displayName = requiredText.optional().catch(undefined);

const positiveAmount = z.string().refine(value => {
    const amount = new BigNumber(value);

    return amount.isFinite() && amount.gt(0);
});

const buyTradeSchema = z.object({
    exchange: requiredText,
    paymentId: requiredText,
    paymentMethod: requiredText,
    paymentMethodName: displayName,
    fiatStringAmount: positiveAmount,
    fiatCurrency: requiredText,
    receiveCurrency: requiredText,
    receiveStringAmount: positiveAmount,
    rate: z.number().positive(),
    tags: z.array(z.string()).optional(),
    quoteId: z.string().optional(),
});

const catalogSchema = z.object({
    provider: z.object({
        companyName: requiredText,
        brandName: displayName,
        logo: z.string().optional(),
        termsUrl: z.string().optional(),
    }),
    coin: z.object({
        symbol: requiredText.toUpperCase(),
        name: requiredText,
    }),
});

export const mapBuyQuote = ({ raw, request, buyCatalog, infoCatalog }: MapBuyQuoteParams) => {
    const trade = buyTradeSchema.safeParse(raw).data;
    if (!trade || !raw.paymentMethod || !raw.receiveCurrency) {
        return undefined;
    }

    const catalog = catalogSchema.safeParse({
        provider: Object.hasOwn(buyCatalog.providerInfos, trade.exchange)
            ? buyCatalog.providerInfos[trade.exchange]
            : undefined,
        coin: getTradingCoinInfoByCryptoId(infoCatalog.coins, raw.receiveCurrency),
    }).data;

    if (!catalog) {
        return undefined;
    }

    const { provider, coin } = catalog;
    const requestedSide: 'fiat' | 'crypto' = request.wantCrypto ? 'crypto' : 'fiat';
    const original: RawBuyQuote = raw as BuyTrade & RawBuyQuote;

    return {
        paymentId: trade.paymentId,
        provider: {
            id: trade.exchange,
            name: provider.brandName ?? provider.companyName,
            companyName: provider.companyName,
            logoUrl: provider.logo ? tradeApi.getProviderLogoUrl(provider.logo) : undefined,
            termsUrl: provider.termsUrl,
        },
        paymentMethod: {
            id: raw.paymentMethod,
            name: trade.paymentMethodName ?? raw.paymentMethod,
        },
        fiatAmount: trade.fiatStringAmount,
        fiatCurrency: trade.fiatCurrency,
        cryptoAmount: trade.receiveStringAmount,
        cryptoId: raw.receiveCurrency,
        cryptoSymbol: coin.symbol,
        cryptoName: coin.name,
        rate: trade.rate,
        requestedSide,
        shortfall: getBuyQuoteShortfall(raw, request),
        canUseExternalAddress: !trade.tags?.includes('noExternalAddress'),
        requiresProviderLogin: !trade.quoteId,
        raw: original,
    };
};

export const getBuyTradeFromQuote = (quote: BuyQuote): BuyTrade =>
    quote.raw as RawBuyQuote & BuyTrade;

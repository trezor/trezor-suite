import { type SellFiatTrade, type SellFiatTradeQuoteRequest } from 'invity-api';

import { z } from '@trezor/zod';

import { tradeApi } from '../../tradeApi';
import { type TradingAmountType } from '../../types';
import { getSellQuoteShortfall } from '../../utils/sell/sellQuoteShortfallUtils';
import { type TradingSellCatalog } from '../catalogs/useTradingSellCatalogQuery';
import { displayName, positiveAmount, requiredText } from '../quoteSchemaPrimitives';

declare const rawSellQuote: unique symbol;
export type RawSellQuote = { readonly [rawSellQuote]: true };

export type SellQuote = NonNullable<ReturnType<typeof mapSellQuote>>;

type MapSellQuoteParams = {
    raw: SellFiatTrade;
    request: SellFiatTradeQuoteRequest;
    sellCatalog: TradingSellCatalog;
};

const sellTradeSchema = z.object({
    exchange: requiredText,
    paymentMethod: requiredText,
    paymentMethodName: requiredText,
    fiatStringAmount: positiveAmount,
    fiatCurrency: requiredText,
    cryptoCurrency: requiredText,
    cryptoStringAmount: positiveAmount,
    rate: z.number().positive(),
});

const providerSchema = z.object({
    companyName: requiredText,
    brandName: displayName,
    logo: z.string().optional(),
});

export const mapSellQuote = ({ raw, request, sellCatalog }: MapSellQuoteParams) => {
    const trade = sellTradeSchema.safeParse(raw).data;
    if (!trade || !raw.paymentMethod || !raw.cryptoCurrency) {
        return undefined;
    }

    const provider = providerSchema.safeParse(
        Object.hasOwn(sellCatalog.providerInfos, trade.exchange)
            ? sellCatalog.providerInfos[trade.exchange]
            : undefined,
    ).data;

    if (!provider) {
        return undefined;
    }

    const requestedSide: TradingAmountType = request.amountInCrypto ? 'crypto' : 'fiat';
    const original: RawSellQuote = raw as SellFiatTrade & RawSellQuote;

    return {
        provider: {
            id: trade.exchange,
            name: provider.brandName ?? provider.companyName,
            logoUrl: provider.logo ? tradeApi.getProviderLogoUrl(provider.logo) : undefined,
        },
        paymentMethod: {
            id: raw.paymentMethod,
            name: trade.paymentMethodName,
        },
        fiatAmount: trade.fiatStringAmount,
        fiatCurrency: trade.fiatCurrency,
        cryptoAmount: trade.cryptoStringAmount,
        cryptoId: raw.cryptoCurrency,
        rate: trade.rate,
        requestedSide,
        shortfall: getSellQuoteShortfall(raw, request),
        raw: original,
    };
};

export const getSellTradeFromQuote = (quote: SellQuote): SellFiatTrade =>
    quote.raw as RawSellQuote & SellFiatTrade;

import type { Page } from '@playwright/test';
import type { BuyTrade, ExchangeTrade, SellFiatTrade } from 'invity-api';

export type SeededBuyTrade = {
    tradeType: 'buy';
    date: string;
    receiveSymbol: string;
    data: BuyTrade & Required<Pick<BuyTrade, 'paymentId' | 'orderId'>>;
};

export type SeededSellTrade = {
    tradeType: 'sell';
    date: string;
    sendSymbol: string;
    data: SellFiatTrade & Required<Pick<SellFiatTrade, 'orderId'>>;
};

export type SeededExchangeTrade = {
    tradeType: 'exchange';
    date: string;
    sendSymbol: string;
    receiveSymbol?: string;
    data: ExchangeTrade & Required<Pick<ExchangeTrade, 'orderId'>>;
};

export type SeededTrade = SeededBuyTrade | SeededSellTrade | SeededExchangeTrade;

export class TradingStoreFixture {
    constructor(private page: Page) {}

    async insertTrades(trades: SeededTrade[]) {
        await this.page.evaluate(inputTrades => {
            const accounts = window.store.getState().wallet.accounts as Array<{
                key: string;
                symbol: string;
            }>;
            const accountKeyBySymbol = new Map(
                accounts.map(account => [account.symbol, account.key]),
            );
            const getAccountKey = (symbol: string | undefined) =>
                symbol ? accountKeyBySymbol.get(symbol) : undefined;

            const toPayload = (trade: SeededTrade) => {
                switch (trade.tradeType) {
                    case 'buy': {
                        const accountKey = getAccountKey(trade.receiveSymbol);

                        return {
                            tradeType: trade.tradeType,
                            key: trade.data.paymentId,
                            date: trade.date,
                            selectedAccountKey: accountKey,
                            receiveAccountKey: accountKey,
                            data: trade.data,
                        };
                    }
                    case 'sell':
                        return {
                            tradeType: trade.tradeType,
                            key: trade.data.orderId,
                            date: trade.date,
                            sendAccountKey: getAccountKey(trade.sendSymbol),
                            data: trade.data,
                        };
                    case 'exchange':
                        return {
                            tradeType: trade.tradeType,
                            key: trade.data.orderId,
                            date: trade.date,
                            sendAccountKey: getAccountKey(trade.sendSymbol),
                            receiveAccountKey: getAccountKey(trade.receiveSymbol),
                            data: trade.data,
                        };
                }
            };

            for (const trade of inputTrades) {
                window.store.dispatch({ type: '@trading/saveTrade', payload: toPayload(trade) });
            }
        }, trades);
    }
}

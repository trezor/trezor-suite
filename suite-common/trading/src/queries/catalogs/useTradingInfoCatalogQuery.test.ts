import { type CryptoId } from 'invity-api';

import {
    fetchTradingInfoCatalog,
    getCachedTradingBtcSwapComposeTemplate,
    getCachedTradingCoinInfo,
    getCachedTradingCoinSymbol,
} from './useTradingInfoCatalogQuery';
import { mockTradingInfoCatalog, mockTradingQueryClient } from '../../../mocks';
import coins from '../../__fixtures__/coins.json';
import platforms from '../../__fixtures__/platforms.json';
import { tradeApi } from '../../tradeApi';
import { type TradingInfoResponse } from '../../types';

describe('fetchTradingInfoCatalog', () => {
    afterEach(() => {
        jest.restoreAllMocks();
    });

    it('loads the coins, platforms and config of the info response', async () => {
        const config = { btcSwapComposeTemplate: { extraOutputs: [] } };
        jest.spyOn(tradeApi, 'getInfo').mockResolvedValue({ coins, platforms, config });

        await expect(fetchTradingInfoCatalog()).resolves.toEqual({ coins, platforms, config });
    });

    it('rejects when the request fails', async () => {
        // getInfo catches a failed request and resolves without a response.
        jest.spyOn(tradeApi, 'getInfo').mockResolvedValue(undefined);

        await expect(fetchTradingInfoCatalog()).rejects.toThrow('Info catalog has no coins');
    });

    it('rejects an error body without coins', async () => {
        jest.spyOn(tradeApi, 'getInfo').mockResolvedValue({
            error: 'Server error',
            config: {},
        } as unknown as TradingInfoResponse);

        await expect(fetchTradingInfoCatalog()).rejects.toThrow('Info catalog has no coins');
    });
});

describe('cached info catalog readers', () => {
    it('read the coin data from the cached info catalog', () => {
        const btcSwapComposeTemplate = { extraOutputs: [] };
        const queryClient = mockTradingQueryClient({
            infoCatalog: mockTradingInfoCatalog({
                coins,
                platforms,
                config: { btcSwapComposeTemplate },
            }),
        });

        expect(getCachedTradingCoinInfo(queryClient, 'bitcoin' as CryptoId)).toBe(coins.bitcoin);
        expect(getCachedTradingCoinSymbol(queryClient, 'bitcoin' as CryptoId)).toBe('BTC');
        expect(getCachedTradingBtcSwapComposeTemplate(queryClient)).toBe(btcSwapComposeTemplate);
    });

    it('are undefined before the info catalog loads or without a crypto id', () => {
        const queryClient = mockTradingQueryClient();

        expect(getCachedTradingCoinInfo(queryClient, 'bitcoin' as CryptoId)).toBeUndefined();
        expect(getCachedTradingCoinSymbol(queryClient, 'bitcoin' as CryptoId)).toBeUndefined();
        expect(
            getCachedTradingCoinSymbol(
                mockTradingQueryClient({ infoCatalog: mockTradingInfoCatalog({ coins }) }),
                undefined,
            ),
        ).toBeUndefined();
        expect(getCachedTradingBtcSwapComposeTemplate(queryClient)).toBeUndefined();
    });
});

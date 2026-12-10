import {
    TRADING_ANONYMOUS_ID,
    type TradingTypeWithConcierge,
    tradeApi,
    tradingThunks,
} from '@suite-common/trading';
import { type AccountKey } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { tradingInitialState } from '@suite-native/trading-consts';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { type UpdateTradeApiKeyThunkState, updateTradeApiKeyThunk } from './updateTradeApiKeyThunk';

const buyAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('buyAccount'),
});
const sellAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('sellAccount'),
});
const exchangeAccount = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    descriptor: asAccountDescriptor('exchangeAccount'),
});

type AccountKeys = {
    buyReceive?: AccountKey;
    sellSend?: AccountKey;
    exchangeSend?: AccountKey;
};

const getState = (
    activeTradingType: TradingTypeWithConcierge | undefined,
    { buyReceive, sellSend, exchangeSend }: AccountKeys = {},
): UpdateTradeApiKeyThunkState => ({
    wallet: {
        accounts: [buyAccount, sellAccount, exchangeAccount],
        trading: {
            ...tradingInitialState,
            activeTradingType,
            buy: { ...tradingInitialState.buy, receiveAccountKey: buyReceive },
            sell: { ...tradingInitialState.sell, tradingAccountKey: sellSend },
            exchange: { ...tradingInitialState.exchange, tradingAccountKey: exchangeSend },
        },
    },
});

const allAccountKeys: AccountKeys = {
    buyReceive: buyAccount.key,
    sellSend: sellAccount.key,
    exchangeSend: exchangeAccount.key,
};

describe('updateTradeApiKeyThunk', () => {
    let setTradeApiKeyThunkSpy: jest.SpyInstance;
    let createAnonymousApiKeySpy: jest.SpyInstance;

    const run = async (state: UpdateTradeApiKeyThunkState) => {
        const { dispatch } = createMockDispatch({ getState: () => state, extra: {} });

        await dispatch(updateTradeApiKeyThunk());
    };

    beforeEach(() => {
        setTradeApiKeyThunkSpy = jest
            .spyOn(tradingThunks, 'setTradeApiKeyThunk')
            .mockImplementation((() => ({ type: 'SET_TRADE_API_KEY' })) as () => any);
        createAnonymousApiKeySpy = jest
            .spyOn(tradeApi, 'createAnonymousApiKey')
            .mockImplementation(() => {});
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    it.each([
        { activeTradingType: 'buy', account: buyAccount },
        { activeTradingType: 'sell', account: sellAccount },
        { activeTradingType: 'exchange', account: exchangeAccount },
    ] as const)(
        'sets the key of the $activeTradingType account on the $activeTradingType tab',
        async ({ activeTradingType, account }) => {
            await run(getState(activeTradingType, allAccountKeys));

            expect(setTradeApiKeyThunkSpy).toHaveBeenCalledTimes(1);
            expect(setTradeApiKeyThunkSpy).toHaveBeenCalledWith({ account });
            expect(createAnonymousApiKeySpy).not.toHaveBeenCalled();
        },
    );

    it('sets the install key on the buy tab without a receive account', async () => {
        await run(getState('buy'));

        expect(setTradeApiKeyThunkSpy).toHaveBeenCalledWith({ account: undefined });
        expect(createAnonymousApiKeySpy).not.toHaveBeenCalled();
    });

    it.each(['sell', 'exchange'] as const)(
        'sets an anonymous key on the %s tab without a send account',
        async activeTradingType => {
            await run(getState(activeTradingType));

            expect(createAnonymousApiKeySpy).toHaveBeenCalledWith(TRADING_ANONYMOUS_ID);
            expect(setTradeApiKeyThunkSpy).not.toHaveBeenCalled();
        },
    );

    it.each(['concierge', undefined] as const)(
        'keeps the current key when the active tab is %s',
        async activeTradingType => {
            await run(getState(activeTradingType, allAccountKeys));

            expect(setTradeApiKeyThunkSpy).not.toHaveBeenCalled();
            expect(createAnonymousApiKeySpy).not.toHaveBeenCalled();
        },
    );
});

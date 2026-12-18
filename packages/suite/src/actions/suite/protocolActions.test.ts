import { type CryptoId, type ExchangeTrade } from 'invity-api';

import { mockDesktopAnalytics } from '@suite/analytics/mocks';
import { gotoThunk, onLocationChangeThunk } from '@suite/router';
import { networksActions, networksReducer } from '@suite-common/networks';
import { mockNetworkMetadata } from '@suite-common/networks/mocks';
import { type TradingTransactionExchange } from '@suite-common/trading';
import { mockNotExpected } from '@trezor/dependency-injection';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import * as protocolConstants from './constants/protocolConstants';
import * as protocolActions from './protocolActions';
import {
    type HandleProtocolRequestDispatchDeps,
    type HandleProtocolRequestThunkState,
} from './protocolActions';
import { mockInitialAppState } from '../../../mocks/mockInitialAppState';

jest.mock('@suite-common/walletconnect', () => ({
    walletConnectPairThunk: jest.fn(),
}));

const EXCHANGE_HASH = 'exchange-offers/btc/normal/0/bitcoin/litecoin/1/quote-id/custom/1';

const exchangeTrade: TradingTransactionExchange = {
    tradeType: 'exchange',
    date: '2026-11-30T10:00:00.000Z',
    key: 'partner-order-id',
    data: {
        send: 'bitcoin' as CryptoId,
        receive: 'litecoin' as CryptoId,
        sendStringAmount: '1',
        receiveStringAmount: '100',
        orderId: 'partner-order-id',
        quoteId: 'quote-id',
        status: 'CONFIRM',
    } satisfies ExchangeTrade,
    sendAccountKey: undefined,
};

const createTradingDeeplink = (host: string, hash: string) =>
    `trezorsuite://${host}?p=${encodeURIComponent(`/coinmarket-redirect/${hash}`)}`;

const createHandleProtocolRequestDeps = (trades: TradingTransactionExchange[] = []) => {
    const state: HandleProtocolRequestThunkState = {
        ...mockInitialAppState,
        networks: networksReducer(null, networksActions.setNetworks([mockNetworkMetadata.btc])),
        wallet: {
            ...mockInitialAppState.wallet,
            trading: { ...mockInitialAppState.wallet.trading, trades },
        },
    };
    const getState = () => state;
    const extra: HandleProtocolRequestDispatchDeps = {
        services: {
            analytics: mockDesktopAnalytics(),
            requestPopupCall: mockNotExpected('requestPopupCall'),
            suiteRouterHistory: {
                getLocation: jest.fn(),
                navigate: jest.fn(),
                replace: jest.fn(),
                back: jest.fn(() => false),
                forward: jest.fn(() => false),
                canGoBack: jest.fn(() => false),
                canGoForward: jest.fn(() => false),
                listen: jest.fn(),
            },
        },
    };

    const { actions, dispatch } = createMockDispatch({
        getState,
        extra,
    });

    return { actions, dispatch, getState, extra };
};

describe('Protocol actions', () => {
    it('saves address, amount and label from Bitcoin URI protocol', () => {
        const { actions, dispatch, getState, extra } = createHandleProtocolRequestDeps();

        protocolActions.handleProtocolRequestThunk('bitcoin:12345abcde?amount=1.02&label=Alice')(
            dispatch,
            getState,
            extra,
        );

        expect(actions).toHaveLength(2);
        expect(actions).toContainEqual(
            expect.objectContaining({
                type: protocolConstants.SAVE_COIN_PROTOCOL,
                payload: expect.objectContaining({
                    scheme: 'bitcoin',
                    address: '12345abcde',
                    amount: '1.02',
                    label: 'Alice',
                }),
            }),
        );
    });

    it('saves address from Bitcoin URI protocol', () => {
        const { actions, dispatch, getState, extra } = createHandleProtocolRequestDeps();

        protocolActions.handleProtocolRequestThunk('bitcoin:12345abcde')(dispatch, getState, extra);

        expect(actions).toHaveLength(2);
        expect(actions).toContainEqual(
            expect.objectContaining({
                type: protocolConstants.SAVE_COIN_PROTOCOL,
                payload: expect.objectContaining({
                    scheme: 'bitcoin',
                    address: '12345abcde',
                    amount: undefined,
                }),
            }),
        );
    });

    it('navigates to the trading redirect page for a stored trade', () => {
        const { actions, dispatch, getState, extra } = createHandleProtocolRequestDeps([
            exchangeTrade,
        ]);

        protocolActions.handleProtocolRequestThunk(
            createTradingDeeplink('exchange-redirect', EXCHANGE_HASH),
        )(dispatch, getState, extra);

        const path = { pathname: '/coinmarket-redirect', hash: `#${EXCHANGE_HASH}` };
        expect(extra.services.suiteRouterHistory.navigate).toHaveBeenCalledWith(path);
        expect(actions).toContainEqual(
            expect.objectContaining({
                type: onLocationChangeThunk.pending.type,
                meta: expect.objectContaining({ arg: path }),
            }),
        );
    });

    it('opens the trading form for a link without a trade id', () => {
        const { actions, dispatch, getState, extra } = createHandleProtocolRequestDeps();

        protocolActions.handleProtocolRequestThunk(
            createTradingDeeplink(
                'buy-redirect',
                'offers/btc/normal/0/qc/CZ/EUR/0.001/bitcoin/creditCard',
            ),
        )(dispatch, getState, extra);

        expect(actions).toContainEqual(
            expect.objectContaining({
                type: gotoThunk.pending.type,
                meta: expect.objectContaining({ arg: { routeName: 'wallet-trading-buy' } }),
            }),
        );
        expect(extra.services.suiteRouterHistory.navigate).not.toHaveBeenCalledWith(
            expect.objectContaining({ pathname: '/coinmarket-redirect' }),
        );
    });

    it('ignores a trading deeplink with an unknown trade id', () => {
        const { actions, dispatch, getState, extra } = createHandleProtocolRequestDeps([
            exchangeTrade,
        ]);

        protocolActions.handleProtocolRequestThunk(
            createTradingDeeplink(
                'exchange-redirect',
                EXCHANGE_HASH.replace('quote-id', 'attacker-quote-id'),
            ),
        )(dispatch, getState, extra);

        expect(extra.services.suiteRouterHistory.navigate).not.toHaveBeenCalled();
        expect(actions).not.toContainEqual(
            expect.objectContaining({ type: onLocationChangeThunk.pending.type }),
        );
        expect(actions).not.toContainEqual(
            expect.objectContaining({ type: gotoThunk.pending.type }),
        );
    });

    it('creates the reset protocol action', () => {
        expect(protocolActions.resetProtocol()).toEqual({
            type: protocolConstants.RESET,
        });
    });
});

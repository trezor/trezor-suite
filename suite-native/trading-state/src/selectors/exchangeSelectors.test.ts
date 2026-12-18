import { type NetworksRootState } from '@suite-common/networks';
import { mockNetworksState } from '@suite-common/networks/mocks';
import { selectTradingExchangeQuotes } from '@suite-common/trading';
import { type AccountsRootState } from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountKey } from '@suite-common/wallet-types/mocks';
import {
    FeatureFlag,
    type FeatureFlagsRootState,
    featureFlagsInitialState,
} from '@suite-native/feature-flags';
import { exchangeQuotes, getBtcAccount, getWalletState } from '@suite-native/trading-fixtures';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { type TradingRootState } from '../reducers';
import {
    selectExchangeSelectedReceiveAccount,
    selectExchangeSelectedSendAccount,
} from './exchangeSelectors';

const supportedCoins: readonly NetworkSymbol[] = [
    asNetworkSymbol('btc'),
    asNetworkSymbol('eth'),
    asNetworkSymbol('base'),
];

describe('exchangeSelectors', () => {
    let state: TradingRootState & AccountsRootState & FeatureFlagsRootState & NetworksRootState;

    beforeEach(() => {
        state = {
            networks: mockNetworksState(supportedCoins),
            wallet: getWalletState({ tradeType: 'exchange' }),
            featureFlags: {
                ...featureFlagsInitialState,
                [FeatureFlag.AreDebugOnlyNetworksEnabled]: false,
                [FeatureFlag.AreExperimentalOnlyNetworksEnabled]: false,
            } as FeatureFlagsRootState['featureFlags'],
        };
    });

    describe('selectExchangeSelectedSendAccount', () => {
        let account: Account;

        beforeEach(() => {
            account = getBtcAccount();
            state.wallet.trading.exchange.tradingAccountKey = account.key;
        });

        it('should be undefined when no tradingAccountKey is defined', () => {
            state.wallet.trading.exchange.tradingAccountKey = undefined;

            expect(selectExchangeSelectedSendAccount(state)).toBeUndefined();
        });

        it('should select receiveAccount and receiveAddress', () => {
            expect(selectExchangeSelectedSendAccount(state)).toEqual(account);
        });

        it('should be stable', () => {
            expect(selectExchangeSelectedSendAccount(state)).toBe(
                selectExchangeSelectedSendAccount(state),
            );
        });

        it('should return undefined when no account with given key exists', () => {
            state.wallet.trading.exchange.tradingAccountKey = mockAccountKey({
                descriptor: 'unknownAccountKey',
            });

            expect(selectExchangeSelectedSendAccount(state)).toBeUndefined();
        });
    });

    describe('selectExchangeSelectedReceiveAccount', () => {
        let account: Account;

        beforeEach(() => {
            account = getBtcAccount();
            state.wallet.trading.exchange.receiveAccountKey = account.key;
            state.wallet.trading.exchange.receiveAddress = account.addresses?.used[0]?.address;
        });

        it('should be undefined when no receiveAccountKey is defined', () => {
            state.wallet.trading.exchange.receiveAccountKey = undefined;

            expect(selectExchangeSelectedReceiveAccount(state)).toBeUndefined();
        });

        it('should select receiveAccount and receiveAddress', () => {
            expect(selectExchangeSelectedReceiveAccount(state)).toEqual({
                account,
                address: account.addresses?.used[0],
            });
        });

        it('should be stable', () => {
            expect(selectExchangeSelectedReceiveAccount(state)).toBe(
                selectExchangeSelectedReceiveAccount(state),
            );
        });

        it('should return undefined no account with given key exists', () => {
            state.wallet.trading.exchange.receiveAccountKey = mockAccountKey({
                descriptor: 'unknownAccountKey',
            });

            expect(selectExchangeSelectedReceiveAccount(state)).toBeUndefined();
        });
    });

    describe('selectTradingExchangeQuotes', () => {
        it('should return exchange.quotes', () => {
            state.wallet.trading.exchange.quotes = exchangeQuotes;

            expect(selectTradingExchangeQuotes(state)).toEqual(exchangeQuotes);
        });
    });
});

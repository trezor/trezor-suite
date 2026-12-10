import { type TradingType } from '@suite-common/suite-types';
import { type AccountType, type StakingNetworkSymbol } from '@suite-common/wallet-config';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { Context, type GeneralContextKey, type SettingsCategory } from './messageSystemTypes';

const btcSymbol = asNetworkSymbol('btc');

type StakingContextCase = readonly [StakingNetworkSymbol, string];

const stakingContextCases: readonly StakingContextCase[] = [['eth', 'accounts.eth.staking']];

describe('Message system types', () => {
    describe('Context', () => {
        describe('getGeneral', () => {
            it.each([['dashboard', 'dashboard']] as const satisfies [GeneralContextKey, string][])(
                'getGeneral(%s) → %s',
                (input, expected) => {
                    expect(Context.getGeneral(input)).toBe(expected);
                },
            );
        });

        describe('getAccount', () => {
            it.each([
                [btcSymbol, undefined, 'accounts.btc'],
                [btcSymbol, 'legacy', 'accounts.btc.legacy'],
            ] as const satisfies [NetworkSymbol, AccountType | undefined, string][])(
                'getAccount(%s, %s) → %s',
                (symbol, type, expected) => {
                    expect(Context.getAccount(symbol, type)).toBe(expected);
                },
            );
        });

        describe('getStaking', () => {
            it.each(stakingContextCases)('getStaking(%s) → %s', (symbol, expected) => {
                expect(Context.getStaking(symbol)).toBe(expected);
            });
        });

        describe('getTrading', () => {
            it.each([['buy', 'trading.buy']] as const satisfies [TradingType, string][])(
                'getTrading(%s) → %s',
                (type, expected) => {
                    expect(Context.getTrading(type)).toBe(expected);
                },
            );
        });

        describe('getEarnDashboard', () => {
            it.each([['staking', 'earn.dashboard.staking']] as const)(
                'getEarnDashboard(%s) → %s',
                (type, expected) => {
                    expect(Context.getEarnDashboard(type)).toBe(expected);
                },
            );
        });

        describe('getEarnYield', () => {
            it.each([['deposit', 'earn.yield.deposit']] as const)(
                'getEarnYield(%s) → %s',
                (type, expected) => {
                    expect(Context.getEarnYield(type)).toBe(expected);
                },
            );
        });

        describe('getWrappedNative', () => {
            it.each([['wrap', 'earn.wrappedNative.wrap']] as const)(
                'getWrappedNative(%s) → %s',
                (type, expected) => {
                    expect(Context.getWrappedNative(type)).toBe(expected);
                },
            );
        });

        describe('getSettings', () => {
            it.each([['general', 'settings.general']] as const satisfies [
                SettingsCategory,
                string,
            ][])('getSettings(%s) → %s', (category, expected) => {
                expect(Context.getSettings(category)).toBe(expected);
            });
        });
    });
});

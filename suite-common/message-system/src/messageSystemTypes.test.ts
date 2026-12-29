import { type AccountType } from '@suite-common/wallet-config';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { Context } from './messageSystemTypes';

const btcSymbol = asNetworkSymbol('btc');

describe('Message system types', () => {
    describe('Context', () => {
        describe('getGeneral', () => {
            it('getGeneral(dashboard) → dashboard', () => {
                expect(Context.getGeneral('dashboard')).toBe('dashboard');
            });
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
            it('getStaking(eth) → accounts.eth.staking', () => {
                expect(Context.getStaking('eth')).toBe('accounts.eth.staking');
            });
        });

        describe('getTrading', () => {
            it('getTrading(buy) → trading.buy', () => {
                expect(Context.getTrading('buy')).toBe('trading.buy');
            });
        });

        describe('getEarnDashboard', () => {
            it('getEarnDashboard(staking) → earn.dashboard.staking', () => {
                expect(Context.getEarnDashboard('staking')).toBe('earn.dashboard.staking');
            });
        });

        describe('getEarnYield', () => {
            it('getEarnYield(deposit) → earn.yield.deposit', () => {
                expect(Context.getEarnYield('deposit')).toBe('earn.yield.deposit');
            });
        });

        describe('getWrappedNative', () => {
            it('getWrappedNative(wrap) → earn.wrappedNative.wrap', () => {
                expect(Context.getWrappedNative('wrap')).toBe('earn.wrappedNative.wrap');
            });
        });

        describe('getSettings', () => {
            it('getSettings(general) → settings.general', () => {
                expect(Context.getSettings('general')).toBe('settings.general');
            });
        });
    });
});

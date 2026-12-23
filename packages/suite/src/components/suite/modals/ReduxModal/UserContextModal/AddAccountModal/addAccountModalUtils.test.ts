import { getNetwork } from '@suite-common/wallet-config';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';

import {
    enqueueNetworkActivation,
    getEvmAccountOptions,
    getNextEvmAccountIndex,
    getSortedNetworks,
    getVisibleAccountCounts,
} from './addAccountModalUtils';

describe('addAccountModalUtils', () => {
    it('counts shared addresses once and checks activity separately for each EVM path', () => {
        const eth = getNetwork('eth').symbol;
        const base = getNetwork('base').symbol;
        const standard = mockWalletAccount({ symbol: eth, empty: true, path: "m/44'/60'/0'/0/0" });
        const ledger = {
            accountType: 'ledger',
            descriptor: asAccountDescriptor('ledger'),
            path: "m/44'/60'/1'/0/0",
        } as const;
        const wallet = {
            deviceState: standard.deviceState,
            accounts: [
                standard,
                mockWalletAccount({ ...ledger, symbol: eth, empty: true }),
                mockWalletAccount({ ...ledger, symbol: base, empty: false }),
            ],
        };

        expect(getEvmAccountOptions({ ...wallet, accountType: 'normal' })).toEqual({
            accountCount: 2,
            nextIndex: undefined,
        });
        expect(getEvmAccountOptions({ ...wallet, accountType: 'ledger' }).nextIndex).toBe(1);
        expect(getEvmAccountOptions({ ...wallet, accountType: 'legacy' }).nextIndex).toBe(0);
        expect(
            getEvmAccountOptions({ ...wallet, accountType: 'normal', pinnedNetwork: base })
                .nextIndex,
        ).toBe(0);
    });

    describe(getNextEvmAccountIndex.name, () => {
        const first = mockWalletAccount({
            index: 0,
            symbol: getNetwork('eth').symbol,
            empty: false,
        });
        const second = mockWalletAccount({
            index: 1,
            symbol: getNetwork('eth').symbol,
            empty: true,
        });
        const base = mockWalletAccount({
            index: 1,
            symbol: getNetwork('base').symbol,
            empty: true,
        });

        it('stops at the latest address if it is empty across all networks', () => {
            expect(getNextEvmAccountIndex([second, first, base])).toBeUndefined();
        });

        it('retries the same empty address only for a missing pinned network', () => {
            expect(getNextEvmAccountIndex([first, base], first.symbol)).toBe(1);
            expect(getNextEvmAccountIndex([first, base], base.symbol)).toBeUndefined();
            expect(getNextEvmAccountIndex([first, base, second], first.symbol)).toBeUndefined();
        });

        it('allows the next address when only a sibling network saw activity', () => {
            expect(getNextEvmAccountIndex([second, first, { ...base, empty: false }])).toBe(2);
        });
    });

    describe(getSortedNetworks.name, () => {
        it('places enabled networks first and disabled networks last.', () => {
            const result = getSortedNetworks({
                availableNetworks: [
                    getNetwork('eth'),
                    getNetwork('btc'),
                    getNetwork('sol'),
                    getNetwork('ada'),
                ],
                enabledNetworkSymbols: [getNetwork('btc').symbol, getNetwork('ada').symbol],
            });

            expect(result).toEqual([
                getNetwork('btc'),
                getNetwork('ada'),
                getNetwork('eth'),
                getNetwork('sol'),
            ]);
        });
    });

    describe(getVisibleAccountCounts.name, () => {
        it('counts only visible accounts belonging to the selected device state', () => {
            const accounts = [
                mockWalletAccount({
                    symbol: getNetwork('btc').symbol,
                    deviceState: 'state@device:0',
                    visible: true,
                }),
                mockWalletAccount({
                    symbol: getNetwork('btc').symbol,
                    deviceState: 'state@device:0',
                    visible: false,
                }),
                mockWalletAccount({
                    symbol: getNetwork('eth').symbol,
                    deviceState: 'state@device:0',
                    visible: true,
                }),
                mockWalletAccount({
                    symbol: getNetwork('btc').symbol,
                    deviceState: 'other@device:0',
                    visible: true,
                }),
            ];

            expect(getVisibleAccountCounts(accounts, 'state@device:0')).toEqual({
                btc: 1,
                eth: 1,
            });
        });
    });

    describe(enqueueNetworkActivation.name, () => {
        it('does not enqueue a network more than once', () => {
            expect(
                enqueueNetworkActivation([getNetwork('btc').symbol], getNetwork('btc').symbol),
            ).toEqual([getNetwork('btc').symbol]);
        });

        it('appends a different network without reordering the queue', () => {
            expect(
                enqueueNetworkActivation([getNetwork('btc').symbol], getNetwork('eth').symbol),
            ).toEqual([getNetwork('btc').symbol, getNetwork('eth').symbol]);
        });
    });
});

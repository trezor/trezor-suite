import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { findEarlierUnusedAccountIndex } from './earlierAccountBlock';

const DEVICE_STATE = 'state@device:1';
const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');

const getMockAccount = (account: Partial<Account> = {}): Account =>
    ({
        deviceState: DEVICE_STATE,
        symbol: BTC,
        networkType: 'bitcoin',
        accountType: 'normal',
        index: 0,
        empty: false,
        visible: true,
        ...account,
    }) as Account;

const find = (accounts: Account[], accountIndex: number, networkSymbol: NetworkSymbol = BTC) =>
    findEarlierUnusedAccountIndex({
        accounts,
        deviceState: DEVICE_STATE,
        networkSymbol,
        accountIndex,
    });

describe(findEarlierUnusedAccountIndex.name, () => {
    it('names the empty account that has to be used first', () => {
        const accounts = [getMockAccount(), getMockAccount({ index: 1, empty: true })];

        expect(find(accounts, 2)).toBe(1);
    });

    it('names the first missing number when no earlier account is empty', () => {
        expect(find([getMockAccount()], 3)).toBe(1);
    });

    it('holds nothing up when the asked account already exists', () => {
        const accounts = [getMockAccount(), getMockAccount({ index: 1, empty: true })];

        expect(find(accounts, 1)).toBeUndefined();
    });

    it('holds nothing up on EVM, where accounts may follow an empty one', () => {
        const accounts = [getMockAccount({ symbol: ETH, networkType: 'ethereum' })];

        expect(find(accounts, 3, ETH)).toBeUndefined();
    });

    it('holds nothing up when the network has no account yet', () => {
        expect(find([], 2)).toBeUndefined();
    });

    it('looks at the default address type and this device only', () => {
        const accounts = [
            getMockAccount(),
            getMockAccount({ index: 1, accountType: 'taproot' }),
            getMockAccount({ index: 1, deviceState: 'state@other:1' }),
        ];

        expect(find(accounts, 2)).toBe(1);
    });
});

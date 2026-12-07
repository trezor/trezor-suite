import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getAccountSignAddresses } from './signAddressGroups';

const fresh = {
    address: 'FRESH',
    path: 'm/0/0',
    transfers: 0,
    balance: '0',
    sent: '0',
    received: '0',
};
const next = { ...fresh, address: 'NEXT', path: 'm/0/1' };
const used = {
    address: 'USED',
    path: 'm/0/2',
    transfers: 1,
    balance: '0',
    sent: '0',
    received: '0',
};
const older = { ...used, address: 'OLDER', path: 'm/0/3' };
const change = { ...used, address: 'CHANGE', path: 'm/1/0' };
const account = mockWalletAccount({
    symbol: asNetworkSymbol('btc'),
    addresses: { unused: [fresh, next], used: [older, used], change: [change] },
});

describe(getAccountSignAddresses.name, () => {
    it('returns the first fresh address, then used and change addresses newest first', () => {
        expect(getAccountSignAddresses(account.addresses, [])).toEqual([
            { category: 'fresh', addresses: [{ address: fresh.address, path: fresh.path }] },
            {
                category: 'used',
                addresses: [
                    { address: used.address, path: used.path },
                    { address: older.address, path: older.path },
                ],
            },
            { category: 'change', addresses: [{ address: change.address, path: change.path }] },
        ]);
        expect(account.addresses?.used).toEqual([older, used]);
    });

    it("uses the account's touched addresses in place of its first unused address", () => {
        expect(getAccountSignAddresses(account.addresses, [next, fresh])[0]).toEqual({
            category: 'fresh',
            addresses: [
                { address: next.address, path: next.path },
                { address: fresh.address, path: fresh.path },
            ],
        });
    });

    it('returns an empty list when the account has no addresses', () => {
        expect(getAccountSignAddresses(undefined, [])).toEqual([]);
    });

    it('leaves out the groups that have no addresses', () => {
        expect(getAccountSignAddresses({ unused: [next], used: [], change: [] }, [])).toEqual([
            { category: 'fresh', addresses: [{ address: next.address, path: next.path }] },
        ]);
    });
});

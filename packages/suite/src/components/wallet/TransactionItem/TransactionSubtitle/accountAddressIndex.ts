import { type Account } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

type AccountAddressIndex = Map<NetworkSymbol, Map<string, Account[]>>;

const NO_ACCOUNTS: readonly Account[] = [];

// One index per list of accounts. The store replaces the list whenever an account changes, so an
// index never outlives the accounts it was built from, and the old one is collected with them.
const indexes = new WeakMap<readonly Account[], AccountAddressIndex>();

const getAccountAddresses = ({ addresses, descriptor }: Account) =>
    new Set([
        ...(addresses?.used ?? []).map(({ address }) => address),
        ...(addresses?.unused ?? []).map(({ address }) => address),
        ...(addresses?.change ?? []).map(({ address }) => address),
        // An account without an address list has one address, its descriptor.
        descriptor,
    ]);

const buildAccountAddressIndex = (accounts: readonly Account[]): AccountAddressIndex => {
    const index: AccountAddressIndex = new Map();

    accounts.forEach(account => {
        const ofNetwork = index.get(account.symbol) ?? new Map<string, Account[]>();

        index.set(account.symbol, ofNetwork);
        getAccountAddresses(account).forEach(address => {
            const owners = ofNetwork.get(address);

            if (owners === undefined) {
                ofNetwork.set(address, [account]);
            } else {
                owners.push(account);
            }
        });
    });

    return index;
};

/**
 * The accounts of a network that own an address, in the order of `accounts`: what
 * `findAccountsByAddress` answers, without walking every address of every account each time.
 * A long-used Bitcoin account has thousands of addresses, and a list asks once per row.
 */
export const findIndexedAccountsByAddress = (
    accounts: readonly Account[],
    symbol: NetworkSymbol,
    address: string,
): readonly Account[] => {
    const known = indexes.get(accounts);
    const index = known ?? buildAccountAddressIndex(accounts);

    if (known === undefined) {
        indexes.set(accounts, index);
    }

    return index.get(symbol)?.get(address) ?? NO_ACCOUNTS;
};

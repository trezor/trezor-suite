import { type NetworkSymbol } from '@trezor/network-module-types';

import { type OwnAddress } from './globalSearchTypes';
import { type MultichainAccountId } from '../multichainAccounts/multichainAccountTypes';

/** The addresses one account has on one network, ready to be matched against typed text. */
export type OwnAddressGroup = {
    multichainAccountId: MultichainAccountId;
    networkSymbol: NetworkSymbol;
    lowerCasedAddresses: string[];
};

export type OwnAddressIndex = {
    /** In the order of the addresses; neighbours of one account and network share a group. */
    groups: OwnAddressGroup[];
    lowerCasedAddresses: Set<string>;
};

// A long-used Bitcoin account has thousands of addresses, and the search reads them on every
// keystroke. They are lower-cased once per list instead; the list only changes with the accounts.
const indexes = new WeakMap<readonly OwnAddress[], OwnAddressIndex>();

const buildOwnAddressIndex = (ownAddresses: readonly OwnAddress[]): OwnAddressIndex => {
    const groups: OwnAddressGroup[] = [];
    const lowerCasedAddresses = new Set<string>();

    ownAddresses.forEach(({ address, multichainAccountId, networkSymbol }) => {
        const lowerCased = address.toLowerCase();
        const last = groups.at(-1);

        lowerCasedAddresses.add(lowerCased);

        const isOfLastGroup =
            last?.multichainAccountId === multichainAccountId &&
            last.networkSymbol === networkSymbol;

        if (isOfLastGroup) {
            last.lowerCasedAddresses.push(lowerCased);
        } else {
            groups.push({
                multichainAccountId,
                networkSymbol,
                lowerCasedAddresses: [lowerCased],
            });
        }
    });

    return { groups, lowerCasedAddresses };
};

export const getOwnAddressIndex = (ownAddresses: readonly OwnAddress[]): OwnAddressIndex => {
    const known = indexes.get(ownAddresses);

    if (known !== undefined) {
        return known;
    }

    const index = buildOwnAddressIndex(ownAddresses);

    indexes.set(ownAddresses, index);

    return index;
};

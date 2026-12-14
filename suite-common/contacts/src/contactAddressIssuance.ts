import { type SuiteSyncIssuedContactAddress } from '@suite-common/suite-sync-storage';
import { type Account } from '@suite-common/wallet-types';

import { type ContactAddressShare } from './contactAddressShare';
import { verifyContactAttestation } from './contactAttestation';
import { decodeNpub } from './npub';

/** How many addresses a requester holds from one account: issued to them and not yet used on chain. */
export const CONTACT_OUTSTANDING_ADDRESS_COUNT = 3;

type IssuanceAccount = Pick<Account, 'symbol' | 'path' | 'addresses'>;

/** The row's address belongs to the account: same network, path under the account's path. */
export const isIssuedToAccount = (
    row: SuiteSyncIssuedContactAddress,
    account: Pick<Account, 'symbol' | 'path'>,
) => row.networkSymbol === account.symbol && row.path.startsWith(`${account.path}/`);

type IsReceiveAddressUsedParams = {
    account: Pick<Account, 'addresses'>;
    address: string;
    /** The addresses the account's pending transactions pay. */
    pendingAddresses: readonly string[];
};

/** Used on chain: a transfer the backend counts, or a pending transaction paying it. */
export const isReceiveAddressUsed = ({
    account,
    address,
    pendingAddresses,
}: IsReceiveAddressUsedParams) =>
    pendingAddresses.includes(address) ||
    !!account.addresses?.used.some(used => used.address === address) ||
    !!account.addresses?.unused.some(unused => unused.address === address && !!unused.transfers);

type GetOutstandingIssuedAddressesParams = {
    /** The wallet's rows, for every npub and network. */
    issuedAddresses: readonly SuiteSyncIssuedContactAddress[];
    npub: string;
    account: IssuanceAccount;
    pendingAddresses: readonly string[];
};

/** Issued to `npub` from `account` and not used on chain, oldest first. */
export const getOutstandingIssuedAddresses = ({
    issuedAddresses,
    npub,
    account,
    pendingAddresses,
}: GetOutstandingIssuedAddressesParams) =>
    issuedAddresses
        .filter(
            row =>
                row.npub === npub &&
                isIssuedToAccount(row, account) &&
                !isReceiveAddressUsed({ account, address: row.address, pendingAddresses }),
        )
        .toSorted((first, second) => first.issuedAt - second.issuedAt);

type IsAddressRequestAnsweredParams = {
    outstanding: readonly SuiteSyncIssuedContactAddress[];
    /** Whether a fresh address is left to top the set up with. */
    canIssue: boolean;
    requestedAt: number;
};

/**
 * The automatic answer has nothing to do: it can issue nothing new, and every outstanding address
 * went out after the request was made. A request replayed after a restart looks like this.
 */
export const isAddressRequestAnswered = ({
    outstanding,
    canIssue,
    requestedAt,
}: IsAddressRequestAnsweredParams) =>
    outstanding.length > 0 &&
    !canIssue &&
    outstanding.every(row => row.sentAt !== null && row.sentAt >= requestedAt);

type GetIssuedAddressShareParams = {
    row: SuiteSyncIssuedContactAddress;
    /** The wallet's own contact identity, whose key the stored signature must be by. */
    identityNpub: string;
};

/** The `addr` message of an outstanding address, from its row; undefined if the stored signature does not hold. */
export const getIssuedAddressShare = ({
    row,
    identityNpub,
}: GetIssuedAddressShareParams): ContactAddressShare | undefined => {
    const pubkey = decodeNpub(identityNpub);

    if (!pubkey.success) {
        return undefined;
    }

    const share = {
        pubkey: pubkey.payload,
        slip44: row.slip44,
        address: row.address,
        signature: row.signature,
        npub: identityNpub,
    };

    return verifyContactAttestation(share) ? share : undefined;
};

type PickContactShareAccountParams<A> = {
    /** The wallet's shareable accounts with the request's SLIP-44 coin type. */
    accounts: readonly A[];
    npub: string;
    issuedAddresses: readonly SuiteSyncIssuedContactAddress[];
};

/**
 * The account to answer `npub` from: the one Suite issued to them from last. Without such history
 * the accounts must all be on one network, since a request names only the SLIP-44 coin type,
 * which testnet and regtest share; otherwise the user picks.
 */
export const pickContactShareAccount = <A extends Pick<Account, 'symbol' | 'path'>>({
    accounts,
    npub,
    issuedAddresses,
}: PickContactShareAccountParams<A>): A | undefined => {
    const requesterRows = issuedAddresses
        .filter(row => row.npub === npub)
        .toSorted((first, second) => second.issuedAt - first.issuedAt);

    for (const row of requesterRows) {
        const account = accounts.find(candidate => isIssuedToAccount(row, candidate));

        if (account) {
            return account;
        }
    }

    return new Set(accounts.map(account => account.symbol)).size === 1 ? accounts[0] : undefined;
};

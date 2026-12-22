import { type SuiteSyncIssuedContactAddress } from '@suite-common/suite-sync-storage';
import { type Account } from '@suite-common/wallet-types';

import { type ContactAddressShare, verifyContactAttestation } from './contactAttestation';
import { decodeContactId } from './contactId';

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
    /** The wallet's rows, for every contact ID and network. */
    issuedAddresses: readonly SuiteSyncIssuedContactAddress[];
    contactId: string;
    account: IssuanceAccount;
    pendingAddresses: readonly string[];
};

/** Issued to `contactId` from `account` and not used on chain, oldest first. */
export const getOutstandingIssuedAddresses = ({
    issuedAddresses,
    contactId,
    account,
    pendingAddresses,
}: GetOutstandingIssuedAddressesParams) =>
    issuedAddresses
        .filter(
            row =>
                row.contactId === contactId &&
                isIssuedToAccount(row, account) &&
                !isReceiveAddressUsed({ account, address: row.address, pendingAddresses }),
        )
        .toSorted((first, second) => first.issuedAt - second.issuedAt);

type IsAddressRequestAnsweredParams = {
    /** The wallet's rows, for every contact ID and network. */
    issuedAddresses: readonly SuiteSyncIssuedContactAddress[];
    contactId: string;
    slip44: number;
    requestedAt: number;
};

/**
 * An address on the network went out to `contactId` after they asked, so the request needs nothing more. A request
 * replayed after a restart looks like this.
 */
export const isAddressRequestAnswered = ({
    issuedAddresses,
    contactId,
    slip44,
    requestedAt,
}: IsAddressRequestAnsweredParams) =>
    issuedAddresses.some(
        row =>
            row.contactId === contactId &&
            row.slip44 === slip44 &&
            row.sentAt !== null &&
            row.sentAt >= requestedAt,
    );

type GetIssuedAddressShareParams = {
    row: SuiteSyncIssuedContactAddress;
    /** The wallet's own contact identity, whose key the stored signature must be by. */
    identityContactId: string;
};

/** The `addr` message of an outstanding address, from its row; undefined if the stored signature does not hold. */
export const getIssuedAddressShare = ({
    row,
    identityContactId,
}: GetIssuedAddressShareParams): ContactAddressShare | undefined => {
    const pubkey = decodeContactId(identityContactId);

    if (!pubkey.success) {
        return undefined;
    }

    const share = {
        pubkey: pubkey.payload,
        slip44: row.slip44,
        address: row.address,
        signature: row.signature,
        contactId: identityContactId,
    };

    return verifyContactAttestation(share) ? share : undefined;
};

type PickContactShareAccountParams<A> = {
    /** The wallet's shareable accounts with the request's SLIP-44 coin type. */
    accounts: readonly A[];
    contactId: string;
    issuedAddresses: readonly SuiteSyncIssuedContactAddress[];
};

/**
 * The account to answer `contactId` from: the one Suite issued to them from last. Without such history
 * the accounts must all be on one network, since a request names only the SLIP-44 coin type,
 * which testnet and regtest share; otherwise the user picks.
 */
export const pickContactShareAccount = <A extends Pick<Account, 'symbol' | 'path'>>({
    accounts,
    contactId,
    issuedAddresses,
}: PickContactShareAccountParams<A>): A | undefined => {
    const requesterRows = issuedAddresses
        .filter(row => row.contactId === contactId)
        .toSorted((first, second) => second.issuedAt - first.issuedAt);

    for (const row of requesterRows) {
        const account = accounts.find(candidate => isIssuedToAccount(row, candidate));

        if (account) {
            return account;
        }
    }

    return new Set(accounts.map(account => account.symbol)).size === 1 ? accounts[0] : undefined;
};

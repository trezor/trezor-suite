import { BITCOIN_ONLY_SYMBOLS } from '@suite-common/suite-constants';
import {
    type SuiteSyncContact,
    type SuiteSyncContactAddress,
} from '@suite-common/suite-sync-storage';
import { type Account } from '@suite-common/wallet-types';
import {
    type ContactOutputAttestation,
    type WalletAccountTransaction,
} from '@trezor/network-module-suite-common-types';
import { type Result, err, ok } from '@trezor/type-utils';
import { isArrayMember } from '@trezor/utils';

import { verifyContactAttestation } from './contactAttestation';
import { decodeContactId } from './contactId';

// m/purpose'/coin'/account'
const ACCOUNT_COIN_TYPE = /^m\/\d+'\/(\d+)'\//;

/**
 * The SLIP-44 coin types of contact addresses: Testnet with Regtest. The firmware has contacts only
 * on Bitcoin testnets: it neither attests a mainnet address nor shows a contact's name for a
 * mainnet output.
 */
export const CONTACTS_SLIP44S: readonly number[] = [1];

type ContactsAccount = Pick<Account, 'symbol' | 'networkType' | 'accountType' | 'path'>;

/**
 * The SLIP-44 coin type of the contact addresses the account pays or shares, or undefined for an
 * account without contact payments. Contacts are on Bitcoin testnets only, and a CoinJoin account
 * has no receive chain the Trezor attests.
 */
export const getContactsSlip44 = ({
    symbol,
    networkType,
    accountType,
    path,
}: ContactsAccount): number | undefined => {
    if (
        networkType !== 'bitcoin' ||
        accountType === 'coinjoin' ||
        !isArrayMember(symbol, BITCOIN_ONLY_SYMBOLS)
    ) {
        return undefined;
    }

    // The Trezor attests an address only on a path whose coin type is its network's SLIP-44.
    const coinType = ACCOUNT_COIN_TYPE.exec(`${path}/`)?.[1];
    const slip44 = coinType === undefined ? undefined : Number(coinType);

    return slip44 !== undefined && CONTACTS_SLIP44S.includes(slip44) ? slip44 : undefined;
};

/** Every address the account's transactions pay to, pending transactions included. */
export const getPaidAddresses = (
    transactions: readonly WalletAccountTransaction[],
): ReadonlySet<string> => {
    const paidAddresses = new Set<string>();

    for (const { targets, details } of transactions) {
        for (const output of [...targets, ...details.vout]) {
            output.addresses?.forEach(address => paidAddresses.add(address));
        }
    }

    return paidAddresses;
};

type IsContactAddressPaidParams = {
    contactAddress: SuiteSyncContactAddress;
    paidAddresses: ReadonlySet<string>;
};

/**
 * Whether the wallet paid the contact address: the blockchain shows the account's own payments to
 * every Suite of the wallet at once, while the Suite Sync flag also covers payments from other
 * accounts.
 */
const isContactAddressPaid = ({ contactAddress, paidAddresses }: IsContactAddressPaidParams) =>
    contactAddress.isSpent || paidAddresses.has(contactAddress.address);

const getContactAttestation = ({
    contactId,
    slip44,
    address,
    signature,
}: SuiteSyncContactAddress) => {
    const pubkey = decodeContactId(contactId);

    if (!pubkey.success) {
        return undefined;
    }

    const attestation = { pubkey: pubkey.payload, slip44, address, signature };

    return verifyContactAttestation(attestation) ? attestation : undefined;
};

type ContactAddressesParams = {
    /** The wallet's contacts; addresses of removed contacts are never paid to as such. */
    contacts: readonly SuiteSyncContact[];
    contactAddresses: readonly SuiteSyncContactAddress[];
    slip44: number;
};

type ContactPaymentsParams = ContactAddressesParams & {
    paidAddresses: ReadonlySet<string>;
};

export type PayableContact = {
    contactId: string;
    name: string;
    /** Attested addresses, the ones nobody paid yet first. */
    addresses: string[];
};

/**
 * The contacts the account can pay, each with its attested addresses. A paid address is paid
 * again when the contact has no other: a payment card carries one address, so paying the same
 * contact twice reuses it.
 */
export const getPayableContacts = ({
    contacts,
    contactAddresses,
    slip44,
    paidAddresses,
}: ContactPaymentsParams): PayableContact[] =>
    contacts
        .map(({ contactId, name }) => ({
            contactId,
            name,
            addresses: contactAddresses
                .filter(
                    contactAddress =>
                        contactAddress.contactId === contactId &&
                        contactAddress.slip44 === slip44 &&
                        getContactAttestation(contactAddress) !== undefined,
                )
                .toSorted(
                    (a, b) =>
                        Number(isContactAddressPaid({ contactAddress: a, paidAddresses })) -
                        Number(isContactAddressPaid({ contactAddress: b, paidAddresses })),
                )
                .map(({ address }) => address),
        }))
        .filter(contact => contact.addresses.length > 0);

type GetContactOutputsParams = ContactAddressesParams & {
    outputAddresses: readonly string[];
};

/**
 * The attestations for the outputs that pay a contact address. An output whose contact the Trezor
 * could not name is refused: whoever picked a contact confirms the payment by the name on the
 * Trezor, and a bare address there is what a swapped address would look like too.
 */
export const getContactOutputs = ({
    outputAddresses,
    contacts,
    contactAddresses,
    slip44,
}: GetContactOutputsParams): Result<ContactOutputAttestation[], 'ContactNameNotShown'> => {
    const contactOutputs: ContactOutputAttestation[] = [];

    for (const outputAddress of outputAddresses) {
        const contactAddress = contactAddresses.find(
            ({ contactId, address, slip44: addressSlip44 }) =>
                address === outputAddress &&
                addressSlip44 === slip44 &&
                contacts.some(contact => contact.contactId === contactId),
        );
        const contact = contacts.find(({ contactId }) => contactId === contactAddress?.contactId);

        if (contactAddress === undefined || contact === undefined) {
            continue;
        }

        const attestation = getContactAttestation(contactAddress);

        // Without the authorization of the contact's name, the Trezor could not show the name.
        if (attestation === undefined || contact.mac === null) {
            return err('ContactNameNotShown');
        }

        contactOutputs.push({
            address: outputAddress,
            contact: {
                pubkey: attestation.pubkey,
                signature: attestation.signature,
                name: contact.name,
                mac: contact.mac,
            },
        });
    }

    return ok(contactOutputs);
};

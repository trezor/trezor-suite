import { type DebugRootState, selectIsDebugModeActive } from '@suite/debug';
import {
    type SuiteSettingsRootState,
    selectContactsRelayUrlsSetting,
    selectIsContactsEnabled,
} from '@suite/settings';
import {
    type ContactsError,
    type ContactsRootState,
    getContactsDevice,
    getContactsRelayUrls,
    getContactsSlip44,
    isContactAddressRequestPending,
    isIssuedToAccount,
    isReceiveAddressUsed,
    pickContactShareAccount,
    selectContactsIdentityNpub,
    selectContactsMessaging,
} from '@suite-common/contacts';
import {
    type DeviceRootState,
    selectDeviceStaticSessionId,
    selectIsDeviceBackupRequired,
    selectIsDeviceRemembered,
    selectIsDeviceUnlocked,
} from '@suite-common/device';
import {
    type SuiteSyncDataRootState,
    selectIsSuiteSyncIssuedContactAddressesLoaded,
    selectSuiteSyncContactAddresses,
    selectSuiteSyncContacts,
    selectSuiteSyncIssuedContactAddresses,
} from '@suite-common/suite-sync';
import {
    type AccountsRootState,
    type DiscoveryRootState,
    type TransactionsRootState,
    selectAccountsByDeviceState,
    selectHasRunningDiscovery,
    selectPendingAccountAddresses,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { type StaticSessionId } from '@trezor/connect';
import { parseStaticSessionId } from '@trezor/device-utils';
import { isDesktop } from '@trezor/env-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

export type ContactsAvailabilityRootState = DebugRootState & SuiteSettingsRootState;

/**
 * Contacts are a desktop proof of concept: paying a contact needs the wardd next to Suite desktop.
 * The Debug settings switch only counts while debug mode is on, like the rest of the debug tooling.
 */
export const selectIsContactsAvailable = (state: ContactsAvailabilityRootState) =>
    isDesktop() && selectIsDebugModeActive(state) && selectIsContactsEnabled(state);

/** The selected wallet's accounts a contact can be given an address of. */
export const selectContactShareableAccounts = createWeakMapSelector.withTypes<
    AccountsRootState & DeviceRootState
>()([selectVisibleDeviceAccounts], accounts =>
    returnStableArrayIfEmpty(accounts.filter(account => getContactsSlip44(account) !== undefined)),
);

export type ContactsNetwork = {
    slip44: number;
    /** Of the wallet's first account with the SLIP-44, to name it. */
    networkSymbol: NetworkSymbol;
};

/** The SLIP-44 coin types the selected wallet has contacts accounts of, once each. */
export const selectContactsNetworks = createWeakMapSelector.withTypes<
    AccountsRootState & DeviceRootState
>()([selectContactShareableAccounts], accounts =>
    returnStableArrayIfEmpty(
        accounts.reduce<ContactsNetwork[]>((networks, account) => {
            const slip44 = getContactsSlip44(account);

            if (slip44 === undefined || networks.some(network => network.slip44 === slip44)) {
                return networks;
            }

            return [...networks, { slip44, networkSymbol: account.symbol }];
        }, []),
    ),
);

type SelectContactUnspentAddressCountParams = {
    staticSessionId: StaticSessionId;
    npub: string;
};

/** How many addresses the contact shared that the wallet has not marked paid. */
export const selectContactUnspentAddressCount = (
    state: SuiteSyncDataRootState,
    { staticSessionId, npub }: SelectContactUnspentAddressCountParams,
) =>
    selectSuiteSyncContactAddresses(
        state,
        parseStaticSessionId(staticSessionId).walletDescriptor,
    ).filter(contactAddress => contactAddress.npub === npub && !contactAddress.isSpent).length;

/** The relays of the contacts exchange, the same array as long as the setting stays. */
export const selectContactsRelayUrls = createWeakMapSelector.withTypes<SuiteSettingsRootState>()(
    [selectContactsRelayUrlsSetting],
    getContactsRelayUrls,
);

const selectContactsWallets = (state: ContactsRootState) => state.contacts.wallets;

/** The selected wallet's address requests that wait for an answer, newest first. */
export const selectPendingContactAddressRequests = createWeakMapSelector.withTypes<
    ContactsRootState & DeviceRootState
>()([selectDeviceStaticSessionId, selectContactsWallets], (staticSessionId, wallets) =>
    returnStableArrayIfEmpty(
        (staticSessionId ? (wallets[staticSessionId]?.addressRequests ?? []) : [])
            .filter(isContactAddressRequestPending)
            .toSorted((a, b) => b.requestedAt - a.requestedAt),
    ),
);

export const selectPendingContactAddressRequestCount = (
    state: ContactsRootState & DeviceRootState,
) => selectPendingContactAddressRequests(state).length;

const selectSelectedWalletDescriptor = (state: DeviceRootState) => {
    const staticSessionId = selectDeviceStaticSessionId(state);

    return staticSessionId ? parseStaticSessionId(staticSessionId).walletDescriptor : null;
};

/** Every address the selected wallet gave to a contact, for every npub and network. */
export const selectSelectedWalletIssuedContactAddresses = (
    state: SuiteSyncDataRootState & DeviceRootState,
) => selectSuiteSyncIssuedContactAddresses(state, selectSelectedWalletDescriptor(state));

type ContactShareAccountRootState = AccountsRootState & DeviceRootState & SuiteSyncDataRootState;

/**
 * The selected wallet's account to answer the requester's request for `slip44` from, if Suite can
 * tell which; see `pickContactShareAccount`.
 */
export const selectContactShareAccountKey =
    createWeakMapSelector.withTypes<ContactShareAccountRootState>()(
        [
            selectContactShareableAccounts,
            selectSelectedWalletIssuedContactAddresses,
            (_state: ContactShareAccountRootState, npub: string) => npub,
            (_state: ContactShareAccountRootState, _npub: string, slip44: number) => slip44,
        ],
        (accounts, issuedAddresses, npub, slip44): AccountKey | undefined =>
            pickContactShareAccount({
                accounts: accounts.filter(account => getContactsSlip44(account) === slip44),
                npub,
                issuedAddresses,
            })?.key,
    );

type ContactAddressIssuanceRootState = ContactsRootState &
    DeviceRootState &
    DiscoveryRootState &
    SuiteSyncDataRootState;

/**
 * Whether the selected wallet can answer an address request without asking the user anything,
 * and without guessing which addresses its contacts already hold.
 */
export const selectIsContactAddressIssuanceReady = (
    state: ContactAddressIssuanceRootState,
): boolean => {
    const contactsDevice = getContactsDevice(state);

    if (!contactsDevice.success) {
        return false;
    }

    const { staticSessionId } = contactsDevice.payload;
    const connectedRelayCount =
        selectContactsMessaging(state, staticSessionId)?.connectedRelayCount ?? 0;

    return (
        selectIsDeviceRemembered(state) &&
        // Suite would ask for the PIN, or Connect to confirm the missing backup, on every call.
        selectIsDeviceUnlocked(state) &&
        !selectIsDeviceBackupRequired(state) &&
        !selectHasRunningDiscovery(state) &&
        connectedRelayCount > 0 &&
        selectContactsIdentityNpub(state, staticSessionId) !== undefined &&
        selectIsSuiteSyncIssuedContactAddressesLoaded(
            state,
            parseStaticSessionId(staticSessionId).walletDescriptor,
        )
    );
};

export type AutoAnswerableAddressRequest = {
    npub: string;
    slip44: number;
    /** The request the automatic answer takes up, which its failure is kept for. */
    requestedAt: number;
    accountKey: AccountKey;
};

// Failures on the Trezor, or a prompt the user refused, come back with every request, and anyone
// can send requests. They wait for the user or for the inbox to start again.
const REPEATING_AUTO_ANSWER_ERRORS: ContactsError['type'][] = [
    'NotAttested',
    'DeviceFailed',
    'Cancelled',
];

export type AutoAnswerableAddressRequestsRootState = ContactAddressIssuanceRootState &
    AccountsRootState;

/**
 * The selected wallet's pending requests Suite answers on its own: from a contact, not tried
 * since they asked and not failing on the Trezor, with a loaded account to answer from. Empty
 * while the wallet is not ready.
 */
export const selectAutoAnswerableAddressRequests =
    createWeakMapSelector.withTypes<AutoAnswerableAddressRequestsRootState>()(
        [
            selectPendingContactAddressRequests,
            (state: AutoAnswerableAddressRequestsRootState) =>
                selectSuiteSyncContacts(state, selectSelectedWalletDescriptor(state)),
            selectContactShareableAccounts,
            selectSelectedWalletIssuedContactAddresses,
            selectIsContactAddressIssuanceReady,
        ],
        (requests, contacts, shareableAccounts, issuedAddresses, isReady) => {
            if (!isReady) {
                return returnStableArrayIfEmpty<AutoAnswerableAddressRequest>();
            }

            const contactNpubs = new Set(contacts.map(contact => contact.npub));

            return returnStableArrayIfEmpty(
                requests.flatMap(
                    ({
                        npub,
                        slip44,
                        requestedAt,
                        autoAnswerAt,
                        autoAnswerError,
                    }): AutoAnswerableAddressRequest[] => {
                        const isTried = autoAnswerAt !== undefined && requestedAt <= autoAnswerAt;
                        const isFailing =
                            autoAnswerError !== undefined &&
                            REPEATING_AUTO_ANSWER_ERRORS.includes(autoAnswerError.type);

                        if (!contactNpubs.has(npub) || isTried || isFailing) {
                            return [];
                        }

                        const account = pickContactShareAccount({
                            accounts: shareableAccounts.filter(
                                candidate => getContactsSlip44(candidate) === slip44,
                            ),
                            npub,
                            issuedAddresses,
                        });

                        return account?.addresses !== undefined
                            ? [{ npub, slip44, requestedAt, accountKey: account.key }]
                            : [];
                    },
                ),
            );
        },
    );

const selectContactSentIssuedAddresses = (
    state: SuiteSyncDataRootState,
    staticSessionId: StaticSessionId,
    npub: string,
) =>
    selectSuiteSyncIssuedContactAddresses(
        state,
        parseStaticSessionId(staticSessionId).walletDescriptor,
    ).filter(row => row.npub === npub && row.sentAt !== null);

/**
 * How many addresses the wallet sent the contact, from any account. One whose answer never went
 * out stays reserved, but the contact never got it.
 */
export const selectContactSentAddressCount = (
    state: SuiteSyncDataRootState,
    staticSessionId: StaticSessionId,
    npub: string,
) => selectContactSentIssuedAddresses(state, staticSessionId, npub).length;

export type ContactUnpaidSentAddressCountRootState = SuiteSyncDataRootState &
    AccountsRootState &
    TransactionsRootState;

/**
 * Of those, how many are not used on chain; a pending payment counts as paid. Without its account
 * visible and loaded, an address counts as unpaid.
 */
export const selectContactUnpaidSentAddressCount = (
    state: ContactUnpaidSentAddressCountRootState,
    staticSessionId: StaticSessionId,
    npub: string,
) => {
    const accounts = selectAccountsByDeviceState(state, staticSessionId);

    return selectContactSentIssuedAddresses(state, staticSessionId, npub).filter(row => {
        const account = accounts.find(
            candidate => candidate.visible && isIssuedToAccount(row, candidate),
        );

        return (
            account?.addresses === undefined ||
            !isReceiveAddressUsed({
                account,
                address: row.address,
                pendingAddresses: selectPendingAccountAddresses(state, account.key),
            })
        );
    }).length;
};

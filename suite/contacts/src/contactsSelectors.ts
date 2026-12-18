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
    pickContactShareAccount,
    selectContactsIdentityContactId,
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
    selectHasRunningDiscovery,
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
 * Contacts are a desktop proof of concept: they need firmware that authorizes contact names, and
 * only Suite desktop lets the page reach the nostr relays. The Debug settings switch only counts
 * while debug mode is on, like the rest of the debug tooling.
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

type SelectContactAddressCountParams = {
    staticSessionId: StaticSessionId;
    contactId: string;
};

/** How many addresses the contact shared; the wallet pays paid ones again too. */
export const selectContactAddressCount = (
    state: SuiteSyncDataRootState,
    { staticSessionId, contactId }: SelectContactAddressCountParams,
) =>
    selectSuiteSyncContactAddresses(
        state,
        parseStaticSessionId(staticSessionId).walletDescriptor,
    ).filter(contactAddress => contactAddress.contactId === contactId).length;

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

const selectSelectedWalletDescriptor = (state: DeviceRootState) => {
    const staticSessionId = selectDeviceStaticSessionId(state);

    return staticSessionId ? parseStaticSessionId(staticSessionId).walletDescriptor : null;
};

/** Every address the selected wallet gave to a contact, for every contact ID and network. */
export const selectSelectedWalletIssuedContactAddresses = (
    state: SuiteSyncDataRootState & DeviceRootState,
) => selectSuiteSyncIssuedContactAddresses(state, selectSelectedWalletDescriptor(state));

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
        selectContactsIdentityContactId(state, staticSessionId) !== undefined &&
        selectIsSuiteSyncIssuedContactAddressesLoaded(
            state,
            parseStaticSessionId(staticSessionId).walletDescriptor,
        )
    );
};

export type AutoAnswerableAddressRequest = {
    contactId: string;
    slip44: number;
    /** The request the automatic answer takes up, which its failure is kept for. */
    requestedAt: number;
    accountKey: AccountKey;
};

export type AutoAnswerableAddressRequestsRootState = ContactAddressIssuanceRootState &
    AccountsRootState;

/**
 * The selected wallet's pending requests Suite answers on its own: from a contact, not tried
 * since they asked, with a loaded account to answer from. Empty while the wallet is not ready.
 * Requests from anyone else are never answered.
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

            const contactIds = new Set(contacts.map(contact => contact.contactId));

            return returnStableArrayIfEmpty(
                requests.flatMap(
                    ({
                        contactId,
                        slip44,
                        requestedAt,
                        autoAnswerAt,
                    }): AutoAnswerableAddressRequest[] => {
                        const isTried = autoAnswerAt !== undefined && requestedAt <= autoAnswerAt;

                        if (!contactIds.has(contactId) || isTried) {
                            return [];
                        }

                        const account = pickContactShareAccount({
                            accounts: shareableAccounts.filter(
                                candidate => getContactsSlip44(candidate) === slip44,
                            ),
                            contactId,
                            issuedAddresses,
                        });

                        return account?.addresses !== undefined
                            ? [{ contactId, slip44, requestedAt, accountKey: account.key }]
                            : [];
                    },
                ),
            );
        },
    );

/** Why the last automatic answer to the contact's request failed, if it did. */
export const selectContactAutoAnswerError = (
    state: ContactsRootState & DeviceRootState,
    contactId: string,
): ContactsError | undefined =>
    selectPendingContactAddressRequests(state).find(
        request => request.contactId === contactId && request.autoAnswerError !== undefined,
    )?.autoAnswerError;

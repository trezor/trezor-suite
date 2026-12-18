import { type ContactsError } from '@suite-common/contacts';
import { exhaustive } from '@trezor/type-utils';

import { ContactNameErrorMessage } from './ContactNameErrorMessage';

export type ContactsErrorMessageProps = {
    error: ContactsError;
};

export const ContactsErrorMessage = ({ error }: ContactsErrorMessageProps) => {
    switch (error.type) {
        case 'NoDevice':
            return 'Connect and unlock your Trezor.';
        case 'InvalidContactId':
            return 'This is not a payment card or a contact ID.';
        case 'OwnContactId':
            return 'This is your own contact ID.';
        case 'DuplicateContact':
            return 'You already have this contact.';
        case 'UnknownContact':
            return 'This contact is no longer in the list.';
        case 'InvalidName':
            return <ContactNameErrorMessage reason={error.reason} />;
        case 'Cancelled':
            return 'Cancelled on your Trezor. Nothing was changed.';
        case 'WalletChanged':
            return 'You switched to another wallet, so nothing was changed. Try again.';
        case 'ExperimentalFeaturesOff':
            return 'Your Trezor refused: contacts need experimental features on your Trezor. Turn them on in Debug settings.';
        case 'DeviceFailed':
            return `Your Trezor could not do it: ${error.message}`;
        case 'SuiteSyncFailed':
            return 'Suite Sync could not save the change.';
        case 'UnsupportedNetwork':
            return 'Contacts can pay only Testnet and Regtest addresses.';
        case 'ContactNameNotShown':
            return "Nothing was signed: your Trezor could not show this contact's name with the payment. On the Contacts page, choose Show on Trezor for the contact, or ask the contact for a new address.";
        case 'UnsupportedAccount':
            return 'Contact addresses work only with Testnet and Regtest accounts.';
        case 'AccountNotReady':
            return 'The account is still loading. Try again in a moment.';
        case 'WalletNotRemembered':
            return 'Remember this wallet to share addresses. Suite keeps the shared addresses only for a remembered wallet, so it never shares one twice.';
        case 'NoFreshAddress':
            return 'This account has no unused address left to share. Receive a payment first.';
        case 'NotAttested':
            return 'Your Trezor did not sign the address with your contact ID. Update its firmware to share addresses with contacts.';
        case 'MessagingUnavailable':
            return 'Messaging is not on for this wallet. Connect your Trezor and try again.';
        case 'HotKeyNotPublished':
            return 'Publish your messaging key on this page first, so your contact can send the address back.';
        case 'ContactNotReachable':
            return 'This contact has not published a messaging key yet. Ask them to publish it on the Contacts page of their Suite.';
        case 'MessageNotDelivered':
            return 'No relay took the message. Check your connection and try again.';
        default:
            return exhaustive(error);
    }
};

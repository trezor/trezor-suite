import { Translation } from '@suite/intl';
import { type ContactsError } from '@suite-common/contacts';
import { exhaustive } from '@trezor/type-utils';

import { AddressShareErrorMessage } from './AddressShareErrorMessage';
import { ContactNameErrorMessage } from './ContactNameErrorMessage';

export type ContactsErrorMessageProps = {
    error: ContactsError;
};

export const ContactsErrorMessage = ({ error }: ContactsErrorMessageProps) => {
    switch (error.type) {
        case 'NoDevice':
            return <Translation id="TR_CONTACTS_ERROR_NO_DEVICE" />;
        case 'InvalidNpub':
            return <Translation id="TR_CONTACTS_ERROR_INVALID_NPUB" />;
        case 'OwnNpub':
            return <Translation id="TR_CONTACTS_ERROR_OWN_NPUB" />;
        case 'DuplicateContact':
            return <Translation id="TR_CONTACTS_ERROR_DUPLICATE" />;
        case 'UnknownContact':
            return <Translation id="TR_CONTACTS_ERROR_UNKNOWN" />;
        case 'InvalidName':
            return <ContactNameErrorMessage reason={error.reason} />;
        case 'Cancelled':
            return <Translation id="TR_CONTACTS_ERROR_CANCELLED" />;
        case 'WalletChanged':
            return <Translation id="TR_CONTACTS_ERROR_WALLET_CHANGED" />;
        case 'ExperimentalFeaturesOff':
            return <Translation id="TR_CONTACTS_ERROR_EXPERIMENTAL_FEATURES_OFF" />;
        case 'WardWalletLimit':
            return <Translation id="TR_CONTACTS_ERROR_WARD_WALLET_LIMIT" />;
        case 'WardFailed':
            return error.code === undefined ? (
                <Translation id="TR_CONTACTS_ERROR_WARD_FAILED" />
            ) : (
                <Translation
                    id="TR_CONTACTS_ERROR_WARD_FAILED_CODE"
                    values={{ code: error.code }}
                />
            );
        case 'DeviceFailed':
            return (
                <Translation
                    id="TR_CONTACTS_ERROR_DEVICE_FAILED"
                    values={{ message: error.message }}
                />
            );
        case 'SuiteSyncFailed':
            return <Translation id="TR_CONTACTS_ERROR_SUITE_SYNC_FAILED" />;
        case 'InvalidAddressShare':
            return <AddressShareErrorMessage reason={error.reason} />;
        case 'OtherContactAddress':
            return <Translation id="TR_CONTACTS_ERROR_OTHER_CONTACT" />;
        case 'ContactAddressPaid':
            return <Translation id="TR_CONTACTS_ERROR_ADDRESS_PAID" />;
        case 'UnsupportedAccount':
            return <Translation id="TR_CONTACTS_ERROR_UNSUPPORTED_ACCOUNT" />;
        case 'AccountNotReady':
            return <Translation id="TR_CONTACTS_ERROR_ACCOUNT_NOT_READY" />;
        case 'WalletNotRemembered':
            return <Translation id="TR_CONTACTS_SHARE_NOT_REMEMBERED" />;
        case 'NoFreshAddress':
            return <Translation id="TR_CONTACTS_ERROR_NO_FRESH_ADDRESS" />;
        case 'NotAttested':
            return <Translation id="TR_CONTACTS_ERROR_NOT_ATTESTED" />;
        case 'MessagingUnavailable':
            return <Translation id="TR_CONTACTS_ERROR_MESSAGING_UNAVAILABLE" />;
        case 'HotKeyNotPublished':
            return <Translation id="TR_CONTACTS_ERROR_HOT_KEY_NOT_PUBLISHED" />;
        case 'ContactNotReachable':
            return <Translation id="TR_CONTACTS_ERROR_CONTACT_NOT_REACHABLE" />;
        case 'MessageNotDelivered':
            return <Translation id="TR_CONTACTS_ERROR_MESSAGE_NOT_DELIVERED" />;
        default:
            return exhaustive(error);
    }
};

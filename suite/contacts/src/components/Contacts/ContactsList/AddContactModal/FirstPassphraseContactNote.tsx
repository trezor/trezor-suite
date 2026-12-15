import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectIsPassphraseWalletBeforeFirstContact } from '@suite-common/contacts';
import { type DeviceRootState } from '@suite-common/device';
import { type SuiteSyncDataRootState } from '@suite-common/suite-sync';
import { Banner } from '@trezor/components';
import { type StaticSessionId } from '@trezor/connect';

export type FirstPassphraseContactNoteProps = {
    staticSessionId: StaticSessionId;
};

/**
 * Before a passphrase wallet's first contact. Saving it takes one of the 8 places the Trezor keeps
 * contacts in, and the wallet keeps that place for good, so a mistyped passphrase would use one up.
 */
export const FirstPassphraseContactNote = ({
    staticSessionId,
}: FirstPassphraseContactNoteProps) => {
    const isPassphraseWalletBeforeFirstContact = useSelector(
        (state: DeviceRootState & SuiteSyncDataRootState) =>
            selectIsPassphraseWalletBeforeFirstContact(state, staticSessionId),
    );

    if (!isPassphraseWalletBeforeFirstContact) {
        return null;
    }

    return (
        <Banner
            intent="info"
            description={<Translation id="TR_CONTACTS_ADD_FIRST_PASSPHRASE_CONTACT" />}
            data-testid="@contacts/add/first-passphrase-contact"
        />
    );
};

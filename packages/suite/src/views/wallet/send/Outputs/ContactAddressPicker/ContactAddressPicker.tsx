import { selectIsContactsAvailable } from '@suite/contacts';
import { getContactsSlip44 } from '@suite-common/contacts';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';

import { ContactAddressDropdown } from './ContactAddressDropdown';

type ContactAddressPickerProps = {
    outputId: number;
};

/** Pays a contact of the wallet from the send form, from a Bitcoin account only. */
export const ContactAddressPicker = ({ outputId }: ContactAddressPickerProps) => {
    const { account } = useSendFormContext();
    const isContactsAvailable = useSelector(selectIsContactsAvailable);

    if (!isContactsAvailable || getContactsSlip44(account) === undefined) {
        return null;
    }

    return <ContactAddressDropdown outputId={outputId} />;
};

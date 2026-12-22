import { useWatch } from 'react-hook-form';

import { selectPayableContacts } from '@suite-common/contacts';
import { Dropdown, type DropdownMenuItemProps } from '@trezor/components';
import { AddressBookIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';

type ContactAddressDropdownProps = {
    outputId: number;
};

/**
 * Fills the output with an address the contact's Trezor attested, one nobody paid yet if there is
 * one, and, if the output has no label, labels it with the contact's name. The payer's Trezor then shows that name
 * for the output.
 */
export const ContactAddressDropdown = ({ outputId }: ContactAddressDropdownProps) => {
    const { account, control, setValue, getValues, composeTransaction } = useSendFormContext();
    const payableContacts = useSelector(state => selectPayableContacts(state, account.key));
    const outputs = useWatch({ control, name: 'outputs' });

    const addressInputName = `outputs.${outputId}.address` as const;
    const labelInputName = `outputs.${outputId}.label` as const;
    // Another output of this transaction may already pay a contact address, so another one of the
    // contact's goes here if there is one.
    const otherOutputAddresses = outputs
        .filter((_output, index) => index !== outputId)
        .map(output => output.address);

    const payContact = (name: string, address: string) => {
        setValue(addressInputName, address, { shouldValidate: true, shouldDirty: true });

        if (!getValues(labelInputName)) {
            setValue(labelInputName, name, { shouldDirty: true });
        }

        composeTransaction(addressInputName);
    };

    const items = payableContacts.flatMap(({ name, addresses }): DropdownMenuItemProps[] => {
        const address =
            addresses.find(contactAddress => !otherOutputAddresses.includes(contactAddress)) ??
            addresses.at(0);

        if (address === undefined) {
            return [];
        }

        return [
            {
                label: name,
                onClick: () => payContact(name, address),
                'data-testid': `@send/contact-picker/${name}`,
            },
        ];
    });

    if (items.length === 0) {
        return null;
    }

    return (
        <Dropdown
            icon={AddressBookIcon}
            iconSize="small"
            intent="neutral"
            priority="secondary"
            items={items}
            tooltip={{ content: 'Pay a contact' }}
            data-testid="@send/contact-picker"
        />
    );
};

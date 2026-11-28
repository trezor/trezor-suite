import { useDispatch, useSelector } from 'react-redux';

import { selectIsContactsEnabled, suiteSettingsActions } from '@suite/settings';
import { Switch } from '@trezor/components';
import { ActionColumn, SectionItem, TextColumn } from '@trezor/product-components';

export const ContactsSwitch = () => {
    const isContactsEnabled = useSelector(selectIsContactsEnabled);
    const dispatch = useDispatch();

    const handleChange = (isChecked: boolean) =>
        dispatch(suiteSettingsActions.setDebugMode({ isContactsEnabled: isChecked }));

    return (
        <SectionItem>
            <TextColumn
                title="Contacts (pay to contact)"
                description="Proof of concept: pay contacts your Trezor shows by name. Needs WARD firmware and a wardd running next to Suite desktop."
            />
            <ActionColumn>
                <Switch
                    isChecked={isContactsEnabled}
                    onChange={handleChange}
                    data-testid="@settings/debug/contacts/switch"
                />
            </ActionColumn>
        </SectionItem>
    );
};

import { Input } from '@trezor/components';
import { SectionItem } from '@trezor/product-components';

import { useContactsRelaysForm } from './useContactsRelaysForm';

export const ContactsRelaysSetting = () => {
    const { text, setText, invalidUrl, isSaveDisabled, save, reset } = useContactsRelaysForm();

    return (
        <SectionItem
            title="Contacts relays"
            description="Up to 3 nostr relays for address requests, separated by commas: wss://, or ws:// on this computer."
            actions={
                <>
                    <Input
                        value={text}
                        onChange={event => setText(event.target.value)}
                        hasError={invalidUrl !== undefined}
                        bottomText={
                            invalidUrl !== undefined ? `Not a relay URL: ${invalidUrl}` : undefined
                        }
                        data-testid="@settings/debug/contacts/relays"
                    />
                    <SectionItem.Button size="small" onClick={save} isDisabled={isSaveDisabled}>
                        Save
                    </SectionItem.Button>
                    <SectionItem.Button size="small" priority="secondary" onClick={reset}>
                        Default
                    </SectionItem.Button>
                </>
            }
        />
    );
};

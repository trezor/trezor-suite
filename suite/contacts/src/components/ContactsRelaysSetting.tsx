import { useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';

import { suiteSettingsActions } from '@suite/settings';
import {
    DEFAULT_CONTACTS_RELAY_URLS,
    getContactsRelayUrls,
    isValidContactsRelayUrl,
} from '@suite-common/contacts';
import { Button, Column, Input, Row } from '@trezor/components';
import { ActionColumn, SectionItem, TextColumn } from '@trezor/product-components';

import { selectContactsRelayUrls } from '../contactsSelectors';

const splitRelayUrls = (text: string) => text.split(/[\s,]+/).filter(url => url !== '');

const joinRelayUrls = (urls: readonly string[]) => urls.join(', ');

export const ContactsRelaysSetting = () => {
    const relayUrls = useSelector(selectContactsRelayUrls);
    const [text, setText] = useState(() => joinRelayUrls(relayUrls));
    const dispatch = useDispatch();

    const typedUrls = splitRelayUrls(text);
    const invalidUrl = typedUrls.find(url => !isValidContactsRelayUrl(url));
    const isSaved = joinRelayUrls(getContactsRelayUrls(typedUrls)) === joinRelayUrls(relayUrls);

    const save = () => {
        const urls = getContactsRelayUrls(typedUrls);

        dispatch(suiteSettingsActions.setDebugMode({ contactsRelayUrls: urls }));
        setText(joinRelayUrls(urls));
    };

    const reset = () => {
        dispatch(suiteSettingsActions.setDebugMode({ contactsRelayUrls: undefined }));
        setText(joinRelayUrls(DEFAULT_CONTACTS_RELAY_URLS));
    };

    return (
        <SectionItem>
            <TextColumn
                title="Contacts relays"
                description="Up to 3 nostr relays for address requests, separated by commas: wss://, or ws:// on this computer. Suite desktop reaches only the default relays and this computer."
            />
            <ActionColumn>
                <Column gap={8} alignItems="stretch">
                    <Input
                        value={text}
                        onChange={event => setText(event.target.value)}
                        hasError={invalidUrl !== undefined}
                        bottomText={
                            invalidUrl !== undefined ? `Not a relay URL: ${invalidUrl}` : undefined
                        }
                        data-testid="@settings/debug/contacts/relays"
                    />
                    <Row gap={8} justifyContent="flex-end">
                        <Button
                            size="small"
                            onClick={save}
                            isDisabled={
                                invalidUrl !== undefined || typedUrls.length === 0 || isSaved
                            }
                        >
                            Save
                        </Button>
                        <Button size="small" priority="secondary" onClick={reset}>
                            Default
                        </Button>
                    </Row>
                </Column>
            </ActionColumn>
        </SectionItem>
    );
};

import { useState } from 'react';
import { useSelector } from 'react-redux';

import { suiteSettingsActions } from '@suite/settings';
import {
    DEFAULT_CONTACTS_RELAY_URLS,
    getContactsRelayUrls,
    isValidContactsRelayUrl,
} from '@suite-common/contacts';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { selectContactsRelayUrls } from '../contactsSelectors';

const splitRelayUrls = (text: string) => text.split(/[\s,]+/).filter(url => url !== '');

const joinRelayUrls = (urls: readonly string[]) => urls.join(', ');

/**
 * The contacts relays as typed, separated by commas or spaces. ContactsInboxKeeper opens the inbox
 * on the saved ones again by itself.
 */
export const useContactsRelaysForm = () => {
    const relayUrls = useSelector(selectContactsRelayUrls);
    const [text, setText] = useState(() => joinRelayUrls(relayUrls));
    const { dispatch } = useServices(injectDispatch);

    const typedUrls = splitRelayUrls(text);
    const invalidUrl = typedUrls.find(url => !isValidContactsRelayUrl(url));
    const isSaved = joinRelayUrls(getContactsRelayUrls(typedUrls)) === joinRelayUrls(relayUrls);
    const isSaveDisabled = invalidUrl !== undefined || typedUrls.length === 0 || isSaved;

    const save = () => {
        const urls = getContactsRelayUrls(typedUrls);

        dispatch(suiteSettingsActions.setDebugMode({ contactsRelayUrls: urls }));
        setText(joinRelayUrls(urls));
    };

    const reset = () => {
        dispatch(suiteSettingsActions.setDebugMode({ contactsRelayUrls: undefined }));
        setText(joinRelayUrls(DEFAULT_CONTACTS_RELAY_URLS));
    };

    return { text, setText, invalidUrl, isSaveDisabled, save, reset };
};

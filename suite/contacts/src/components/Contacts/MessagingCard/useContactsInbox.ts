import { useEffect } from 'react';
import { useSelector } from 'react-redux';

import {
    type ContactsRootState,
    selectContactsMessagingRetryCount,
    startContactsMessagingThunk,
    stopContactsMessagingThunk,
} from '@suite-common/contacts';
import { selectDeviceStaticSessionId, selectIsDeviceConnected } from '@suite-common/device';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { selectContactsRelayUrls } from '../../../contactsSelectors';

/**
 * Keeps the selected wallet's inbox open, and closes it on another wallet, on a disconnected Trezor
 * or on other relays. Starting reads the wallet's npub, then its messaging key, so the Trezor is
 * asked one thing at a time. A failed start stays in the store until "Try again", in the setup or
 * on My identity, has it start again.
 */
export const useContactsInbox = () => {
    const staticSessionId = useSelector(selectDeviceStaticSessionId);
    const isDeviceConnected = useSelector(selectIsDeviceConnected);
    const relayUrls = useSelector(selectContactsRelayUrls);
    const retryCount = useSelector((state: ContactsRootState) =>
        staticSessionId ? selectContactsMessagingRetryCount(state, staticSessionId) : 0,
    );
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        if (!staticSessionId || !isDeviceConnected) {
            return;
        }

        const start = dispatch(startContactsMessagingThunk({ relayUrls }));

        return () => {
            start.abort();
            dispatch(stopContactsMessagingThunk({ staticSessionId }));
        };
    }, [dispatch, staticSessionId, isDeviceConnected, relayUrls, retryCount]);
};

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { connectPopupActions, isEstablishedOrigin } from '@suite-common/connect-popup';
import { CORE_CALL, CORE_CALL_CANCEL, POPUP } from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import {
    type ConnectPopupLink,
    type ConnectPopupMessage,
    type ConnectPopupOutgoingMessage,
    useConnectPopup,
} from './useConnectPopup';

const webChannel = {
    here: '@trezor/connect-popup',
    peer: '@trezor/connect-web',
};

// The only channel the bootstrap iframe forwards from the caller.
const isMessageFromCaller = (data: { channel?: { here?: unknown; peer?: unknown } }) =>
    data.channel?.here === webChannel.peer && data.channel?.peer === webChannel.here;

const HANDSHAKE_TIMEOUT = 3000;

export const useConnectPopupWeb = () => {
    const { dispatch } = useServices(injectDispatch);
    const [incomingMessages, setIncomingMessages] = useState<ConnectPopupMessage[]>([]);
    // '*' until the bootstrap iframe stamps a message with the origin it verified. A call that
    // arrives before that keeps '*' as its source: it is processed, but never remembered.
    const originRef = useRef<string>('*');
    // The bootstrap iframe stamps every message with its own page id. The first one names the
    // page; a message from another page on the same channel is not the caller's.
    const pageIdRef = useRef<string | undefined>(undefined);
    const initialUrl = useRef<string>(window.location.href.split('?')[1] ?? '');
    const [broadcast, setBroadcast] = useState<BroadcastChannel | null>(null);

    // Replies leave over the same-origin BroadcastChannel; the bootstrap iframe picks the target
    // origin to forward them to, and the page id keeps them from other pages on the channel.
    const popupLink = useMemo<ConnectPopupLink | null>(() => {
        if (!broadcast) return null;

        return {
            sendMessage: (message: ConnectPopupOutgoingMessage) => {
                message.channel = webChannel;
                if (pageIdRef.current) {
                    message.pageId = pageIdRef.current;
                }
                broadcast.postMessage(message);
            },
            get origin() {
                return originRef.current;
            },
        };
    }, [broadcast]);

    const consumeMessages = useCallback(() => {
        setIncomingMessages(prev => prev.slice(1));
    }, []);

    useConnectPopup(popupLink, incomingMessages, consumeMessages);

    // Listen for incoming window messages and normalize them.
    useEffect(() => {
        const urlParams = new URLSearchParams(initialUrl.current);
        const requestId = urlParams.get('connect-popup-req');
        const requestErr = urlParams.get('connect-popup-err');

        if (!requestId && !requestErr) {
            // no id in URL, unable to establish communication channel
            return;
        }

        if (requestErr) {
            dispatch(
                connectPopupActions.setError({
                    code: 'Handshake_Error',
                    message: requestErr,
                }),
            );

            return;
        }

        let broadcastChannel: BroadcastChannel | undefined;
        try {
            broadcastChannel = new BroadcastChannel(`@trezor/connect-popup/${requestId}`);
            setBroadcast(broadcastChannel);
        } catch {
            dispatch(
                connectPopupActions.setError({
                    code: 'Popup_ConnectionMissing',
                    message: 'BroadcastChannel is not supported in this browser',
                }),
            );

            return;
        }

        let handshakeTimeout: ReturnType<typeof setTimeout> | undefined;

        // A caller that answers POPUP.CORE_LOADED may have already given up retrying its handshake
        // request, so its answer restarts the timeout: only a request or a call proves a call will
        // follow.
        const startHandshakeTimeout = () => {
            clearTimeout(handshakeTimeout);
            handshakeTimeout = setTimeout(() => {
                // eslint-disable-next-line @typescript-eslint/no-use-before-define
                broadcastChannel.removeEventListener('message', onMessage);
                broadcastChannel.close();
                setBroadcast(null);
                dispatch(
                    connectPopupActions.setError({
                        code: 'Handshake_Error',
                        message: 'handshake-timeout',
                    }),
                );
            }, HANDSHAKE_TIMEOUT);
        };
        startHandshakeTimeout();

        const clearHandshakeTimeout = () => {
            clearTimeout(handshakeTimeout);
            handshakeTimeout = undefined;
        };

        // The bootstrap stamps every forwarded message with the origin it verified. The first
        // established one names the link; before it a call is passed on as unnamed and asked about
        // every time. An unestablished value never replaces an established one.
        const getEstablishedOrigin = (origin: unknown): string | undefined =>
            typeof origin === 'string' && isEstablishedOrigin(origin) ? origin : undefined;

        const acceptsCallerOrigin = (origin: unknown) => {
            const established = getEstablishedOrigin(origin);
            if (!established) {
                return !isEstablishedOrigin(originRef.current);
            }
            if (originRef.current === established) return true;
            if (isEstablishedOrigin(originRef.current)) return false;

            originRef.current = established;

            return true;
        };

        // A page is named by the id its bootstrap iframe stamped on the message. Only a handshake
        // or a call may establish it; a close or a cancel must not.
        const hasPageId = (pageId: unknown): pageId is string =>
            typeof pageId === 'string' && pageId !== '';

        const acceptsCallerPage = (pageId: unknown) => {
            // The bootstrap of the named page stamps every message it forwards, so once the page
            // is named, a message without its id comes from another iframe and is dropped.
            if (pageIdRef.current) return pageId === pageIdRef.current;
            // An older bootstrap does not stamp a page id; such a message is passed on as before.
            if (hasPageId(pageId)) pageIdRef.current = pageId;

            return true;
        };

        // A close or a cancel may only end the calls of the page that owns the channel.
        const isFromCallerPage = (pageId: unknown) =>
            !pageIdRef.current || pageId === pageIdRef.current;

        const isFromCallerOrigin = (origin: unknown) =>
            isEstablishedOrigin(originRef.current) && origin === originRef.current;

        const onMessage = (event: MessageEvent) => {
            const { data } = event;
            if (!data?.type) return;

            // Another popup with this channel peer takes over the call. Once the page is named, the
            // popup has to come from the page's origin, not from its page id: a page that rebuilds
            // its bootstrap iframe on the channel gets a new page id.
            if (
                data.type === 'channel-handshake-request' &&
                data.channel?.peer === '@trezor/connect-bootstrap-popup' &&
                (!pageIdRef.current || isFromCallerOrigin(data.origin))
            ) {
                window.close();

                return;
            }

            // Anything connect-web did not send to the popup is not the caller's.
            if (!isMessageFromCaller(data)) return;

            if (
                (data.type === 'channel-handshake-request' ||
                    data.type === POPUP.HANDSHAKE ||
                    data.type === CORE_CALL) &&
                (!acceptsCallerOrigin(data.origin) || !acceptsCallerPage(data.pageId))
            ) {
                return;
            }

            if (
                (data.type === POPUP.CLOSED || data.type === CORE_CALL_CANCEL) &&
                !isFromCallerPage(data.pageId)
            ) {
                return;
            }

            if (data.type === POPUP.HANDSHAKE) {
                // Only an answer with no request or call yet leaves it open whether one follows.
                if (handshakeTimeout !== undefined) startHandshakeTimeout();
            } else if (data.type === 'channel-handshake-request' || data.type === CORE_CALL) {
                clearHandshakeTimeout();
            }

            if (
                data.type === 'channel-handshake-request' ||
                data.type === POPUP.HANDSHAKE ||
                data.type === POPUP.CLOSED ||
                data.type === CORE_CALL_CANCEL ||
                data.type === CORE_CALL
            ) {
                const message: ConnectPopupMessage = data;
                setIncomingMessages(prev => [...prev, message]);
            }
        };

        broadcastChannel.addEventListener('message', onMessage);

        // TODO: replace this with broadcastChannel ping-pong
        // Stamped with the page id like every other reply, so only the page that owns the
        // channel learns that its popup closed.
        const onBeforeUnload = () => {
            broadcastChannel.postMessage({
                type: POPUP.CLOSED,
                channel: webChannel,
                ...(pageIdRef.current ? { pageId: pageIdRef.current } : {}),
            });
        };
        window.addEventListener('beforeunload', onBeforeUnload);

        return () => {
            clearTimeout(handshakeTimeout);
            broadcastChannel.removeEventListener('message', onMessage);
            broadcastChannel.close();
            window.removeEventListener('beforeunload', onBeforeUnload);
        };
    }, [dispatch]);
};

import { useEffect, useEffectEvent, useRef, useState } from 'react';

import { selectSuiteLifecycleStatus } from '@suite/suite-lifecycle';
import {
    CALL_SOURCE_WEB,
    type ManifestPartial,
    connectPopupActions,
    injectRequestPopupCall,
    selectConnectPopupCall,
} from '@suite-common/connect-popup';
import {
    CORE_CALL,
    CORE_CALL_CANCEL,
    type HostMethodKeys,
    POPUP,
    type PermissionRequest,
    RESPONSE_EVENT,
} from '@trezor/connect';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

/**
 * Normalized incoming message from either the web or webextension popup link.
 */
export type ConnectPopupMessage =
    | { type: 'channel-handshake-request' }
    | {
          type: typeof POPUP.HANDSHAKE;
          id: string;
          // Same shape as the wire message from connect-web's Popup, so both links can
          // forward it verbatim instead of remapping.
          payload: {
              manifest: ManifestPartial;
              version: string;
              requestedPermissions?: PermissionRequest[];
          };
      }
    | { type: typeof CORE_CALL; id: string; payload: { method: string; [key: string]: unknown } }
    | { type: typeof POPUP.CLOSED; payload?: { error?: string; callId?: string } | null }
    | { type: typeof CORE_CALL_CANCEL; payload?: { reason?: string; callId?: string } | null };

type PendingPopupCall = {
    // The id the app gave the call, by which its cancel names it. Suite runs the call under an id
    // of its own.
    callId?: string;
    abortController: AbortController;
};

/** Outgoing message shape. */
export type ConnectPopupOutgoingMessage = Record<string, unknown> & { type: string };

/**
 * Link adapter that each caller (web / webextension) must provide.
 * - `sendMessage` — delivers a message to the caller.
 * - `handshakeConfirmMessage` — the full message to send back for a channel-handshake-request.
 *   If omitted, a default `{ type: 'channel-handshake-confirm' }` is sent.
 */
export interface ConnectPopupLink {
    sendMessage: (message: ConnectPopupOutgoingMessage) => void;
    handshakeConfirmMessage?: ConnectPopupOutgoingMessage;
    /** The origin string to use as `source.origin` for the popup call thunk. */
    origin: string;
}

/**
 * Shared hook that implements the common connect popup protocol:
 * channel handshake, POPUP.HANDSHAKE, CORE_CALL dispatch, POPUP.CLOSED/CORE_CALL_CANCEL,
 * sending POPUP.CORE_LOADED when suite is ready, and replying to handshake.
 *
 * Link-specific concerns (how messages arrive / are sent) are delegated
 * to the `popupLink` parameter. Pass `null` when the link is not yet
 * available (e.g. extensionId not resolved yet) — the hook will be idle.
 */
export const useConnectPopup = (
    popupLink: ConnectPopupLink | null,
    incomingMessages: ConnectPopupMessage[],
    /** Called after the incoming messages slice has been consumed. */
    onMessagesConsumed: () => void,
) => {
    const { dispatch, requestPopupCall } = useServices(injectDispatch, injectRequestPopupCall);
    const lifecycleStatus = useSelector(selectSuiteLifecycleStatus);
    const popupCall = useSelector(selectConnectPopupCall);
    const manifest = useRef<ManifestPartial | undefined>(undefined);
    const requestedPermissions = useRef<PermissionRequest[] | undefined>(undefined);
    const pendingPopupCalls = useRef(new Set<PendingPopupCall>());
    const [pendingHandshake, setPendingHandshake] = useState<string | undefined>();
    const [responseSent, setResponseSent] = useState(false);

    const notifyMessagesConsumed = useEffectEvent(onMessagesConsumed);

    // Process incoming messages.
    useEffect(() => {
        if (!popupLink || incomingMessages.length === 0) return;

        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const message: (typeof incomingMessages)[number] = incomingMessages[0];
        notifyMessagesConsumed();

        // Cancels the call the app names, or all of its calls when it names none. That includes
        // the calls still waiting in the queue.
        const cancelPopupCalls = (callId: string | undefined, reason: string | undefined) => {
            pendingPopupCalls.current.forEach(pendingCall => {
                if (!callId || pendingCall.callId === callId) {
                    pendingCall.abortController.abort(reason);
                }
            });
            // The app has closed the popup as a whole, also one left open after its answer.
            if (!callId) dispatch(connectPopupActions.finishCall());
        };

        const processMessage = async (event: ConnectPopupMessage) => {
            if (event.type === 'channel-handshake-request') {
                popupLink.sendMessage(
                    popupLink.handshakeConfirmMessage ?? { type: 'channel-handshake-confirm' },
                );
            } else if (event.type === POPUP.HANDSHAKE) {
                manifest.current = {
                    ...event.payload.manifest,
                    npmVersion: event.payload.version,
                };
                requestedPermissions.current = event.payload.requestedPermissions;
                setPendingHandshake(event.id);
            } else if (event.type === CORE_CALL) {
                if (!manifest.current) {
                    return;
                }

                setResponseSent(false);
                const { method, ...params } = event.payload;
                const pendingCall: PendingPopupCall = {
                    callId: typeof params.callId === 'string' ? params.callId : undefined,
                    abortController: new AbortController(),
                };
                pendingPopupCalls.current.add(pendingCall);
                const response = await requestPopupCall({
                    method: method as HostMethodKeys,
                    payload: params,
                    source: {
                        type: CALL_SOURCE_WEB,
                        origin: popupLink.origin,
                        manifest: manifest.current,
                        requestedPermissions: requestedPermissions.current,
                    },
                    signal: pendingCall.abortController.signal,
                });
                pendingPopupCalls.current.delete(pendingCall);

                popupLink.sendMessage({
                    id: event.id,
                    type: RESPONSE_EVENT,
                    payload: response,
                });

                setResponseSent(true);
            } else if (event.type === POPUP.CLOSED) {
                cancelPopupCalls(event.payload?.callId, event.payload?.error);
            } else if (event.type === CORE_CALL_CANCEL) {
                cancelPopupCalls(event.payload?.callId, event.payload?.reason);
            }
        };

        processMessage(message);
    }, [incomingMessages, popupLink, dispatch, requestPopupCall]);

    // Send POPUP.CORE_LOADED when suite lifecycle becomes ready.
    useEffect(() => {
        if (lifecycleStatus !== 'ready' || !popupLink) return;
        popupLink.sendMessage({ type: POPUP.CORE_LOADED });
    }, [lifecycleStatus, popupLink]);

    // Signal to the caller that the popup is done once the call has finished
    // and we have confirmed the response was sent. The caller's Popup class
    // handles this by closing the popup window/tab.
    useEffect(() => {
        if (!popupLink || !responseSent || popupCall?.state !== 'finished') return;

        popupLink.sendMessage({ type: POPUP.CLOSED });
    }, [popupLink, responseSent, popupCall?.state]);

    // Reply to POPUP.HANDSHAKE once suite is ready and we have a pending handshake.
    useEffect(() => {
        if (lifecycleStatus !== 'ready' || !pendingHandshake || !popupLink) return;

        popupLink.sendMessage({
            id: pendingHandshake,
            type: POPUP.HANDSHAKE,
        });
        setPendingHandshake(undefined);
    }, [lifecycleStatus, pendingHandshake, popupLink]);

    // Fallback: if the caller's Popup class didn't close us after receiving
    // POPUP.CLOSED, close the window ourselves.
    useEffect(() => {
        if (!popupLink || !responseSent || popupCall?.state !== 'finished') return;

        window.close();
    }, [popupLink, responseSent, popupCall?.state]);
};

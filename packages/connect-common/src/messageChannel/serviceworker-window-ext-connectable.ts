import { resolveAfter } from '@trezor/utils';

import { AbstractMessageChannel, type AbstractMessageChannelConstructorParams } from './abstract';

/**
 * Communication channel between:
 * - here: chrome message port (in service worker)
 * - peer: window in popup opened via externallyConnectable
 *
 * Message flow:
 * 1. Service worker calls chrome.tabs.update() with URL hash containing message
 * 2. Popup page receives hashchange event, parses message from URL hash
 * 3. Popup sends response via chrome.runtime.sendMessage()
 * 4. Service worker receives via chrome.runtime.onMessageExternal listener
 *
 * Replies are accepted only from the tab this channel opened (when `currentId` is provided).
 * externally_connectable matches every tab on the popup origin and the channel tags are public
 * constants, so the origin on its own does not say that the sender is our popup.
 */
export class ServiceWorkerWindowExtConnectableChannel<
    IncomingMessages extends { type: string },
> extends AbstractMessageChannel<IncomingMessages> {
    private currentId?: () => Promise<number | undefined> | undefined;
    /**
     * Expected origin (scheme + host[:port]) of the popup page.
     * When set, onMessageExternal messages are accepted only when the parsed
     * `URL(sender.tab.url).origin` is strictly equal to `URL(allowedOrigin).origin`.
     * Senders whose URL is malformed, or whose origin does not match exactly,
     * are silently dropped. This is a defense-in-depth measure: the
     * externally_connectable manifest entry may match more origins than
     * intended (e.g. wildcards), so we double-check that only the popup we
     * actually opened can talk to us.
     */
    private allowedOrigin?: string;
    private messageListener?: (
        message: any,
        sender: chrome.runtime.MessageSender,
        sendResponse: (response?: any) => void,
    ) => void;

    /**
     * Serialization chain for outgoing messages.
     *
     * Messages are sent to the popup by updating the tab's URL hash via
     * chrome.tabs.update(). If two updates fire before the popup processes the
     * first hashchange, the browser coalesces them and only the last hash
     * value is seen — earlier messages are silently lost.
     *
     * To prevent this, every send is chained: the next tabs.update() only
     * runs after the previous one completes plus a short settling delay so the
     * popup has time to handle the hashchange event and clean the hash.
     */
    private sendChain: Promise<void> = Promise.resolve();

    /**
     * Minimum gap (ms) between consecutive chrome.tabs.update() calls.
     * Gives the popup time to process the hashchange event and clear the hash
     * via history.replaceState() before the next message arrives.
     */
    private static SEND_SETTLE_MS = 100;

    constructor({
        channel,
        logger,
        currentId,
        allowedOrigin,
    }: Pick<AbstractMessageChannelConstructorParams, 'channel' | 'logger'> & {
        currentId?: () => Promise<number | undefined> | undefined;
        allowedOrigin?: string;
    }) {
        super({
            channel,
            sendFn: (message: any) => {
                // Enqueue message into the serialization chain.
                // Each send waits for the previous one to finish + settle time.
                this.sendChain = this.sendChain
                    .then(() => this.doSend(message))
                    .then(() =>
                        resolveAfter(ServiceWorkerWindowExtConnectableChannel.SEND_SETTLE_MS),
                    )
                    // doSend logs its own failures. Catching here keeps a failed send from
                    // becoming an unhandled rejection and from blocking the next one.
                    .catch(() => {});
            },
            logger,
        });

        this.currentId = currentId;
        this.allowedOrigin = allowedOrigin;
    }

    /**
     * Send a single message to the popup via URL hash update.
     *
     * The popup window listens for hashchange events and parses the message
     * from the URL hash. This is the only direction available because a service
     * worker cannot use chrome.runtime.sendMessage to reach a regular web page.
     *
     * The reverse direction (popup → service worker) uses
     * chrome.runtime.sendMessage() which the service worker receives via its
     * onMessageExternal listener.
     */
    private async doSend(message: any): Promise<void> {
        try {
            const tabId = await this.currentId?.();
            this.logger?.debug('CHANNEL sending to tab:', tabId, 'message:', message);

            if (!tabId) {
                this.logger?.error('CHANNEL: No tab ID available, cannot send message');
                throw new Error('No tab ID available');
            }

            if (!message.id) {
                this.logger?.warn(
                    'CHANNEL: Message without ID, this might cause issues with response handling',
                    message,
                );
            }

            // Get the current tab to preserve its URL.
            // Note: tab.url is accessible because the manifest declares host_permissions
            // for the popup's origin. This is preferred over the broad "tabs" permission
            // which would expose URL info for all tabs.
            const tab = await Promise.race([
                new Promise<chrome.tabs.Tab>((resolve, reject) => {
                    chrome.tabs.get(tabId, t => {
                        if (chrome.runtime.lastError) {
                            this.logger?.error(
                                'CHANNEL: Error getting tab:',
                                chrome.runtime.lastError,
                            );
                            reject(chrome.runtime.lastError);
                        } else {
                            resolve(t);
                        }
                    });
                }),
                new Promise<chrome.tabs.Tab>((_, reject) =>
                    setTimeout(() => reject(new Error('chrome.tabs.get timeout after 5s')), 5000),
                ),
            ]);

            if (!tab?.url) {
                throw new Error(
                    'Trezor suite tab URL not available, the manifest must declare host_permissions matching the popup origin',
                );
            }

            const currentUrl = new URL(tab.url);
            // Firefox reports `about:blank` until the tab commits its first navigation, and updating
            // it then cancels the Suite Web load. The user may also have navigated the tab elsewhere.
            if (this.allowedOrigin && currentUrl.origin !== new URL(this.allowedOrigin).origin) {
                throw new Error(`Trezor suite tab is not on ${this.allowedOrigin}`);
            }

            const encodedMessage = encodeURIComponent(JSON.stringify(message));

            // todo: we should negotiate some token and send it instead of extension-id I think.
            //       maybe there are some security implications?
            //       on the other hand - extensions already have access to all tabs and can inject scripts etc. so maybe it does not matter.
            currentUrl.hash = `#extension-id=${chrome.runtime.id}&message=${encodedMessage}`;

            chrome.tabs.update(tabId, {
                url: currentUrl.toString(),
            });
        } catch (error) {
            this.logger?.error('CHANNEL: Error sending message via tab update:', error);
            throw error;
        }
    }

    /**
     * Reset the serialization chain so that the very next send goes out
     * immediately instead of waiting behind previously queued messages and
     * their settle delays.  Called before sending urgent messages such as
     * cancel / POPUP.CLOSED.
     *
     * Note: we intentionally do NOT resolve pending message promises here.
     * The popup will receive the cancel message and respond with a properly
     * typed error (e.g. Method_Cancel). If the popup dies before responding,
     * the close monitor in the Popup class will call emitClosed() which
     * resolves promises with Method_Interrupted.
     */
    override clearPendingSends(): void {
        this.sendChain = Promise.resolve();
    }

    /**
     * Whether a reply came from the tab this channel opened.
     *
     * The popup tab is resolved asynchronously: the page sends its handshake request as soon as
     * it loads, which can be before the tab create callback has resolved. Awaiting the same
     * promise for every message keeps their order, so a message is never delivered ahead of one
     * that arrived earlier. `sender.tab.id` is the browser's own account of the sender; the page
     * cannot supply it.
     */
    private async isPopupTab(
        currentId: () => Promise<number | undefined> | undefined,
        senderTabId: number | undefined,
    ): Promise<boolean> {
        if (senderTabId === undefined) {
            this.logger?.warn('CHANNEL: Sender without a tab id, ignoring');

            return false;
        }

        let popupTabId: number | undefined;
        try {
            popupTabId = await currentId();
        } catch (error) {
            this.logger?.warn('CHANNEL: Could not resolve the popup tab id, ignoring', error);

            return false;
        }

        // Without a known popup tab nothing can be verified, so a message is not accepted.
        if (popupTabId === undefined) {
            this.logger?.warn('CHANNEL: Popup tab id is unknown, ignoring');

            return false;
        }

        if (popupTabId !== senderTabId) {
            this.logger?.warn(
                `CHANNEL: Sender tab ${senderTabId} is not the popup tab ${popupTabId}, ignoring`,
            );

            return false;
        }

        return true;
    }

    connect() {
        // Prevent duplicate listeners
        if (this.messageListener) {
            this.logger?.debug('CHANNEL: Listener already registered, skipping');

            return;
        }

        this.logger?.debug('CHANNEL: connect called, setting up onMessageExternal listener');

        this.messageListener = (message, sender, sendResponse) => {
            this.logger?.debug('CHANNEL: onMessageExternal fired:', { message, sender });

            // Only accept messages originating from a web page tab
            if (!sender.tab) {
                this.logger?.warn('CHANNEL: Received message not from a tab, ignoring', sender);

                return false;
            }

            // Defense-in-depth: verify the sender's page origin matches the
            // popup we opened.  externally_connectable patterns may be broader
            // than our popup URL (e.g. wildcard sub-domains), so this ensures
            // only the exact popup origin is accepted.
            if (this.allowedOrigin) {
                if (!sender.tab.url) {
                    // tab.url is only populated when the extension has either
                    // the "tabs" permission or matching host_permissions; an
                    // empty URL means we cannot verify the sender, so reject.
                    this.logger?.warn(
                        `CHANNEL: Missing sender tab URL while allowed origin is configured (allowed=${this.allowedOrigin}). Ignoring.`,
                    );

                    return false;
                }

                let senderOrigin: string;
                let expectedOrigin: string;
                try {
                    senderOrigin = new URL(sender.tab.url).origin;
                    expectedOrigin = new URL(this.allowedOrigin).origin;
                } catch {
                    this.logger?.warn(
                        `CHANNEL: Could not parse sender or allowed origin (sender=${sender.tab.url}, allowed=${this.allowedOrigin}). Ignoring.`,
                    );

                    return false;
                }

                if (senderOrigin !== expectedOrigin) {
                    this.logger?.warn(
                        `CHANNEL: Sender origin mismatch — expected ${expectedOrigin}, got ${senderOrigin}. Ignoring.`,
                    );

                    return false;
                }
            }

            // Verify message comes from the correct extension context
            if (!message.channel) {
                this.logger?.warn('CHANNEL: Received message without channel info, ignoring');
                sendResponse({ error: 'Missing channel info' });

                return false;
            }

            // The channel tags are public constants and externally_connectable matches every tab
            // on the popup origin, so the origin alone does not say that the sender is our popup.
            // Only the tab this channel opened may speak for it. Without a tab provider nothing
            // can be checked, so the message is answered as the class always did.
            const { currentId } = this;
            if (!currentId) {
                this.logger?.debug('CHANNEL: No popup tab provider, skipping the sender tab check');
                this.onMessage(message);

                return false;
            }

            this.isPopupTab(currentId, sender.tab.id)
                .then(isPopupTab => {
                    if (!isPopupTab) return;

                    this.logger?.debug('CHANNEL: Processing message through onMessage');
                    this.onMessage(message);
                })
                // A handler that throws must not become an unhandled rejection in the service
                // worker; the listener used to run synchronously, where the browser logged it.
                .catch(error => this.logger?.error('CHANNEL: Failed to handle a message', error));

            return false;
        };

        chrome.runtime.onMessageExternal.addListener(this.messageListener);
        this.isConnected = true;
        this.logger?.debug('CHANNEL: Listener registered successfully');
    }

    disconnect() {
        if (!this.isConnected) return;

        // Remove the listener if it was registered
        if (this.messageListener) {
            chrome.runtime.onMessageExternal.removeListener(this.messageListener);
            this.messageListener = undefined;
        }

        this.clear();
        this.isConnected = false;
    }
}

import { WEBEXTENSION_SUITE_WEB_CHANNEL } from '@trezor/connect-common';
import { type CoreEventMessage } from '@trezor/connect-common/src/events';
import { type AbstractMessageChannel } from '@trezor/connect-common/src/messageChannel/abstract';
import { ServiceWorkerWindowExtConnectableChannel } from '@trezor/connect-common/src/messageChannel/serviceworker-window-ext-connectable';
import { type Log } from '@trezor/logger';
import { createDeferred } from '@trezor/utils';

import { Popup } from './abstract';

// Suite Web answers the extension through `externally_connectable`, which Firefox does not
// implement for web pages (https://bugzil.la/1319168), so the handshake could never complete there.
export const canSuiteWebReplyToExtension = () =>
    !chrome.runtime.getURL('').startsWith('moz-extension://');

// Callbacks, because `chrome.*` returns no promises in Firefox Manifest V2 extensions.
const callExtensionAPI = <T = unknown>(call: (callback: (result: T) => void) => void) =>
    new Promise<T>((resolve, reject) => {
        call(result => {
            const { lastError } = chrome.runtime;
            if (lastError) {
                reject(new Error(lastError.message));
            } else {
                resolve(result);
            }
        });
    });

const getSuiteWebErrorTabURL = (popupSrc: string, errorCode: string) => {
    const url = new URL(popupSrc);
    // Suite Web redirects to the trailing slash path and drops the query.
    if (!url.pathname.endsWith('/')) url.pathname += '/';
    url.searchParams.set('connect-popup-err', errorCode);

    return url.toString();
};

const focusWindow = (windowId: number) =>
    callExtensionAPI(callback => chrome.windows.update(windowId, { focused: true }, callback));

// Until a page starts loading in a new tab, Firefox reports the tab as `about:blank`, or with no
// URL when the extension lacks the "tabs" permission.
const getKnownURL = (tab: chrome.tabs.Tab) => (tab.url === 'about:blank' ? undefined : tab.url);

/**
 * Suite Web tab with the connect error screen. Repeated failures bring back the same tab
 * instead of opening a new one each time.
 */
export class SuiteWebErrorTab {
    private tabId?: number;
    // A URL hidden from the extension means another site, except in a new tab before Suite Web
    // starts loading in it.
    private isWaitingForSuiteWeb = false;
    private isListeningToTabUpdates = false;
    private isShowing = false;
    private readonly logger: Log;

    public constructor(logger: Log) {
        this.logger = logger;
    }

    public show(popupSrc: string, errorCode: string) {
        // Calls that fail at the same time share one tab.
        if (this.isShowing) return;

        this.isShowing = true;
        this.openOrFocus(popupSrc, errorCode)
            .catch(error => this.logger.error('Suite Web error tab:', error))
            .finally(() => {
                this.isShowing = false;
            });
    }

    private readonly onTabUpdated = (
        tabId: number,
        _changeInfo: chrome.tabs.OnUpdatedInfo,
        tab: chrome.tabs.Tab,
    ) => {
        if (tabId === this.tabId && getKnownURL(tab) !== undefined) {
            this.isWaitingForSuiteWeb = false;
        }
    };

    private async openOrFocus(popupSrc: string, errorCode: string) {
        const { os } = await callExtensionAPI<chrome.runtime.PlatformInfo>(callback =>
            chrome.runtime.getPlatformInfo(callback),
        );
        // Suite desktop does not run on Android, and Suite Web shows only its unsupported
        // browser page there.
        if (os === 'android') return;

        const url = getSuiteWebErrorTabURL(popupSrc, errorCode);
        const openTab = await this.findOpenTab(popupSrc);

        if (openTab) {
            const { tabId, windowId, isWaitingForSuiteWeb } = openTab;
            // Loading the URL again shows the error even after the user closed it in Suite Web.
            // A tab that has not started loading it yet only needs to come to the front.
            const updateProperties = isWaitingForSuiteWeb
                ? { active: true }
                : { url, active: true };
            await callExtensionAPI(callback =>
                chrome.tabs.update(tabId, updateProperties, callback),
            );
            await focusWindow(windowId);

            return;
        }

        if (!this.isListeningToTabUpdates) {
            chrome.tabs.onUpdated.addListener(this.onTabUpdated);
            this.isListeningToTabUpdates = true;
        }
        const tab = await callExtensionAPI<chrome.tabs.Tab>(callback =>
            chrome.tabs.create({ url }, callback),
        );
        this.tabId = tab.id;
        this.isWaitingForSuiteWeb = true;
        await focusWindow(tab.windowId);
    }

    private async findOpenTab(popupSrc: string) {
        const { tabId } = this;
        if (tabId === undefined) return undefined;

        // Fails when the user closed the tab.
        const tab = await callExtensionAPI<chrome.tabs.Tab>(callback =>
            chrome.tabs.get(tabId, callback),
        ).catch(() => undefined);
        if (!tab) return undefined;

        const { windowId } = tab;
        const knownURL = getKnownURL(tab);
        if (knownURL === undefined) {
            const isWaitingForSuiteWeb = this.isWaitingForSuiteWeb && tab.status === 'loading';

            return isWaitingForSuiteWeb ? { tabId, windowId, isWaitingForSuiteWeb } : undefined;
        }

        // A tab the user navigated to another site is left alone.
        const isOnSuiteWeb = new URL(knownURL).origin === new URL(popupSrc).origin;

        return isOnSuiteWeb ? { tabId, windowId, isWaitingForSuiteWeb: false } : undefined;
    }
}

export class WebExtensionPopup extends Popup {
    private popupWindow?: chrome.tabs.Tab;
    private popupWindowPromise = createDeferred<chrome.tabs.Tab>();
    private extensionTabId = 0;

    /**
     * Append extension ID via hash so the popup can identify the calling extension.
     */
    protected override buildPopupUrl(src: string): string {
        if (typeof chrome !== 'undefined' && chrome.runtime?.id) {
            const hashParams = new URLSearchParams();
            hashParams.set('extension-id', chrome.runtime.id);

            return src + '#' + hashParams.toString();
        }

        return src;
    }

    /**
     * Check if a tab exists (helper for lifecycle checks).
     */
    private checkIfTabExists(tabId: number): Promise<boolean> {
        return new Promise(resolve => {
            chrome.tabs.get(tabId, () => {
                resolve(!chrome.runtime.lastError);
            });
        });
    }

    private logChromeError(operation: string, error?: chrome.runtime.LastError): void {
        if (error) {
            this.logger.error(`Chrome ${operation} error:`, error);
        }
    }

    protected createChannel(origin: string): AbstractMessageChannel<CoreEventMessage> {
        return new ServiceWorkerWindowExtConnectableChannel<CoreEventMessage>({
            channel: {
                here: WEBEXTENSION_SUITE_WEB_CHANNEL.webextension,
                peer: WEBEXTENSION_SUITE_WEB_CHANNEL.suiteWeb,
            },
            currentId: () => this.popupWindowPromise?.promise.then(tab => tab.id),
            logger: this.logger,
            allowedOrigin: origin,
        });
    }

    protected open(): Promise<void> {
        this.popupWindowPromise = createDeferred<chrome.tabs.Tab>();
        // Prevent unhandled rejection when open fails (e.g. popup blocked).
        // The rejection is surfaced to callers via handleOpenFailure → handshakePromise.
        this.popupWindowPromise.promise.catch(() => {});
        const url = this.buildPopupUrl(this.popupSrc);

        chrome.windows.getCurrent(currentWindow => {
            this.logger.debug('opening popup. currentWindow type:', currentWindow.type);
            if (currentWindow.type !== 'normal') {
                this.openPopupInNewWindow(url);
            } else {
                this.openPopupInNewTab(url);
            }
        });

        if (!this.channel.isConnected) {
            this.channel.connect();
            this.channel.init().catch(error => {
                this.logger.error('Channel handshake failed:', error);
            });
        }

        return Promise.resolve();
    }

    private openPopupInNewWindow(url: string): void {
        chrome.windows.create({ url }, newWindow => {
            if (!newWindow) {
                this.popupWindowPromise?.reject(new Error('Failed to create popup window'));
                this.handleOpenFailure('Failed to create popup window');

                return;
            }
            chrome.tabs.query({ windowId: newWindow.id, active: true }, tabs => {
                // @ts-expect-error: indexing with noUncheckedIndexedAccess
                const tab: chrome.tabs.Tab = tabs[0];
                this.onPopupTabResolved(tab);
            });
        });
    }

    private openPopupInNewTab(url: string): void {
        chrome.tabs.query({ currentWindow: true, active: true }, tabs => {
            if (!tabs[0]?.id) {
                this.popupWindowPromise?.reject(new Error('No active tab found'));
                this.handleOpenFailure('No active tab found');

                return;
            }
            this.extensionTabId = tabs[0].id;
            chrome.tabs.create({ url, index: tabs[0].index + 1 }, tab =>
                this.onPopupTabResolved(tab),
            );
        });
    }

    private onPopupTabResolved(tab: chrome.tabs.Tab): void {
        this.popupWindow = tab;
        this.logger.debug('popup tab resolved:', tab.id);
        this.popupWindowPromise?.resolve(tab);
        this.startCloseMonitoring();
    }

    protected focusPopup(): void {
        if (this.popupWindow?.id) {
            chrome.tabs.update(this.popupWindow.id, { active: true });
        }
    }

    protected closePopup(): void {
        const tabId = this.popupWindow?.id;
        if (!tabId) return;

        chrome.tabs.remove(tabId, () => {
            this.logChromeError('close', chrome.runtime.lastError);
        });
        this.popupWindow = undefined;
    }

    protected isOpen(): Promise<boolean> {
        if (!this.popupWindow?.id) return Promise.resolve(false);

        return this.checkIfTabExists(this.popupWindow.id);
    }

    protected onReset(focus = true): void {
        if (!focus || !this.extensionTabId) return;

        this.logger.debug('Focusing back to extension tab:', this.extensionTabId);
        chrome.tabs.update(this.extensionTabId, { active: true }, () => {
            this.logChromeError('focus', chrome.runtime.lastError);
        });
        this.extensionTabId = 0;
    }
}

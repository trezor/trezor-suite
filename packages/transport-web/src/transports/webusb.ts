import {
    AbstractApiTransport,
    type AbstractTransportMethodParams,
    type AbstractTransportParams,
    UsbApi,
    type UsbInterfaceApi,
} from '@trezor/transport-common';

import { BrowserSessionsBackground } from '../sessions/background-browser';

// `process.env.ASSET_PREFIX` is substituted at build time by the bundler
// (webpack DefinePlugin); the package itself does not depend on Node.
declare const process: { env: { ASSET_PREFIX?: string } };

const getDefaultSessionsBackgroundUrl = () =>
    window.location.origin +
    `${process.env.ASSET_PREFIX || ''}/js/workers/sessions-background-sharedworker.js`
        // just in case so that whoever defines ASSET_PREFIX does not need to worry about trailing slashes
        .replace(/\/+/g, '/');

type WebUsbTransportParams = AbstractTransportParams & {
    sessionsBackgroundUrl?: string | null;
};

/**
 * WebUsbTransport
 * - chrome supported
 * - firefox not supported https://mozilla.github.io/standards-positions/#webusb
 */
export class WebUsbTransport extends AbstractApiTransport {
    public name = 'WebUsbTransport' as const;

    private readonly sessionsBackgroundUrl;

    private isWorkerConnected = false;

    constructor({ logger, sessionsBackgroundUrl, ...rest }: WebUsbTransportParams) {
        super({
            api: new UsbApi({
                // navigator.usb is the standard WebUSB API; cast to our
                // structural shape so we don't need @types/w3c-web-usb in
                // the package's published types.
                usbInterface: (navigator as unknown as { usb: UsbInterfaceApi }).usb,
                logger,
            }),
            logger,
            ...rest,
        });
        this.sessionsBackgroundUrl = sessionsBackgroundUrl ?? getDefaultSessionsBackgroundUrl();
    }

    private async trySetSessionsBackground() {
        // The worker never drops the port of a connection, so keep using the one that works.
        if (this.isWorkerConnected) return;

        try {
            const response = await fetch(this.sessionsBackgroundUrl, { method: 'HEAD' });
            if (!response.ok) {
                console.warn(
                    `Failed to fetch sessions-background SharedWorker from url: ${this.sessionsBackgroundUrl}`,
                );
            } else {
                this.sessionsBackground = new BrowserSessionsBackground(this.sessionsBackgroundUrl);
                // sessions client initiated with a request fn facilitating communication with a session backend (shared worker in case of webusb)
                this.sessionsClient.setBackground(this.sessionsBackground);
            }
        } catch (err) {
            console.warn(
                'Unable to load background-sharedworker. Falling back to use local module. Say bye bye to tabs synchronization. Error details: ',
                err.message,
            );
        }
    }

    public async init({ signal }: AbstractTransportMethodParams<'init'> = {}) {
        await this.trySetSessionsBackground();
        const result = await super.init({ signal });

        // A worker that did not answer the handshake may be dead, the next init() connects again.
        this.isWorkerConnected =
            result.success && this.sessionsBackground instanceof BrowserSessionsBackground;

        return result;
    }
}

import { connectHostMethods } from '@trezor/connect-common/src/callableMethods';
import { ERRORS } from '@trezor/connect-common/src/constants';
import { corsValidator, parseManifest } from '@trezor/connect-common/src/data';
import {
    DEEPLINK_VERSION,
    DEFAULT_DOMAIN_MAJOR_VER,
} from '@trezor/connect-common/src/data/version';
import { type CallMethodPayload, createErrorMessage } from '@trezor/connect-common/src/events';
import { factoryPublic } from '@trezor/connect-common/src/factory';
import type { ConnectMobileSettings, Manifest } from '@trezor/connect-common/src/types';
import type {
    TrezorConnectCore,
    TrezorConnectPublicAPI,
} from '@trezor/connect-common/src/types/api';
import {
    type CancelParams,
    normalizeCancelParams,
} from '@trezor/connect-common/src/utils/cancelParams';
import {
    createDeferredManager,
    getWeakRandomUUID,
    isArrayMember,
    removeTrailingSlashes,
} from '@trezor/utils';

type BuildUrlParams = {
    method: string;
    id: string;
    params: any;
    connectSrc: string | undefined;
    callbackUrl: string;
    manifest?: Manifest;
};

type TrezorConnectMobileAPI = TrezorConnectPublicAPI<ConnectMobileSettings> & {
    handleDeeplink: (url: string) => void;
};

const buildUrl = ({ method, id, params, connectSrc, callbackUrl, manifest }: BuildUrlParams) => {
    const urlWithParams = new URL(callbackUrl);
    urlWithParams.searchParams.set('id', id);

    return (
        removeTrailingSlashes(connectSrc || DEFAULT_DOMAIN_MAJOR_VER) +
        `/deeplink/${DEEPLINK_VERSION}/` +
        `?method=${method}` +
        `&params=${encodeURIComponent(JSON.stringify(params))}` +
        `&callback=${encodeURIComponent(urlWithParams.toString())}` +
        (manifest?.appName ? `&appName=${encodeURIComponent(manifest.appName)}` : '') +
        (manifest?.appIcon ? `&appIcon=${encodeURIComponent(manifest.appIcon)}` : '')
    );
};

export class TrezorConnectDeeplink implements TrezorConnectCore<ConnectMobileSettings> {
    // Prefer crypto.randomUUID, but fall back to a weak id where `crypto` is absent: connect-mobile
    // is a published deeplink transport for third-party React Native apps that may lack a `crypto`
    // polyfill. These ids are only request/response correlation keys, so the weak fallback is fine.
    private messages = createDeferredManager({
        generateId: () =>
            typeof globalThis.crypto?.randomUUID === 'function'
                ? globalThis.crypto.randomUUID()
                : getWeakRandomUUID(),
    });

    private manifest?: Manifest;

    private openDeeplink: (method: string, id: string, params: any) => Promise<void> = () => {
        throw ERRORS.TypedError('Init_NotInitialized');
    };

    public init({
        manifest,
        connectSrc,
        deeplinkOpen,
        deeplinkCallbackUrl,
    }: ConnectMobileSettings) {
        this.manifest = parseManifest(manifest);

        if (!this.manifest) {
            throw ERRORS.TypedError('Init_ManifestMissing');
        }
        if (!deeplinkOpen) {
            throw new Error('TrezorConnect native requires "deeplinkOpen" setting.');
        }
        if (!deeplinkCallbackUrl) {
            throw new Error('TrezorConnect native requires "deeplinkCallbackUrl" setting.');
        }
        try {
            new URL(deeplinkCallbackUrl);
        } catch {
            throw new Error('Provided "deeplinkCallbackUrl" is not valid.');
        }

        const validConnectSrc =
            connectSrc === 'trezorsuite://connect' ? connectSrc : corsValidator(connectSrc);

        this.openDeeplink = async (method, id, params) => {
            const url = buildUrl({
                method,
                id,
                params,
                connectSrc: validConnectSrc,
                callbackUrl: deeplinkCallbackUrl,
                manifest: this.manifest,
            });
            try {
                // It may return a promise, e.g. the one of React Native's `Linking.openURL`.
                await deeplinkOpen(url);
            } catch {
                // The caught message is not passed on, as it may quote the whole url with the params.
                throw new Error('Trezor Suite could not be opened.');
            }
        };

        return Promise.resolve();
    }

    public call(params: CallMethodPayload) {
        if (!isArrayMember(params.method, connectHostMethods)) {
            return Promise.resolve(
                createErrorMessage(
                    ERRORS.TypedError(
                        'Method_InvalidPackage',
                        `'${params.method}' is not part of TrezorConnect public API`,
                    ),
                ),
            );
        }

        const { promise, promiseId } = this.messages.create();
        const { method, ...restParams } = params;

        this.openDeeplink(method, promiseId, restParams).catch(error => {
            this.messages.resolve(promiseId, { id: promiseId, ...createErrorMessage(error) });
        });

        return promise;
    }

    public cancel(params?: CancelParams) {
        const { reason } = normalizeCancelParams(params);
        this.resolveMessagePromises(ERRORS.TypedError('Method_Cancel', reason));
    }

    public dispose() {
        this.manifest = undefined;
        this.openDeeplink = () => {
            throw ERRORS.TypedError('Init_NotInitialized');
        };
        this.resolveMessagePromises(
            ERRORS.TypedError('Method_Interrupted', 'TrezorConnect was disposed.'),
        );

        return Promise.resolve(undefined);
    }

    public handleDeeplink(url: string): void {
        let parsedUrl;
        try {
            parsedUrl = new URL(url);
        } catch {
            // The caught message is not passed on, as it may quote the whole url with the response.
            this.resolveMessagePromises(
                ERRORS.TypedError('Method_InvalidParameter', 'The provided url is not valid.'),
            );

            return;
        }

        const id = parsedUrl.searchParams.get('id');
        if (!id) {
            this.resolveMessagePromises(
                ERRORS.TypedError('Method_InvalidParameter', 'Missing `id` parameter.'),
            );

            return;
        }

        const responseParam = parsedUrl.searchParams.get('response');
        if (!responseParam) {
            this.messages.resolve(id, {
                id,
                ...createErrorMessage(
                    ERRORS.TypedError(
                        'Method_InvalidParameter',
                        'The provided url is missing `response` parameter.',
                    ),
                ),
            });

            return;
        }

        let parsedParams;
        try {
            parsedParams = JSON.parse(responseParam);
        } catch {
            /* empty */
        }

        // A successful call answers with `payload`, a failed one with `error`.
        const { success, payload, error, device } = parsedParams ?? {};
        if (
            typeof success !== 'boolean' ||
            (success ? payload === undefined : typeof error?.code !== 'string' || !error.code)
        ) {
            this.messages.resolve(id, {
                id,
                ...createErrorMessage(
                    ERRORS.TypedError('Method_InvalidParameter', 'Error parsing deeplink params.'),
                ),
            });

            return;
        }

        this.messages.resolve(
            id,
            success ? { id, success: true, payload, device } : { id, success: false, error },
        );
    }

    // Answers in the Connect response shape, so that callers can read `error.code` as with any other
    // failed call.
    private resolveMessagePromises(error: Parameters<typeof createErrorMessage>[0]) {
        this.messages.resolveAll(id => ({ id, ...createErrorMessage(error) }));
    }
}

const TrezorConnect: TrezorConnectMobileAPI = factoryPublic(new TrezorConnectDeeplink());

// eslint-disable-next-line import/no-default-export
export default TrezorConnect;
export * from '@trezor/connect-common/src/constants';
export * from '@trezor/connect-common/src/events';
export * from '@trezor/connect-common/src/types';

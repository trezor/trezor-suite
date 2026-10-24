import { type DesktopApiDep } from '@suite/desktop-app-api';
import { type Deferred, createDeferred } from '@trezor/utils';
import { ZodError, z } from '@trezor/zod';

import * as METADATA_PROVIDER from './metadataProviderConstants';

export type OauthDesktopApiDep = DesktopApiDep<
    'available' | 'getHttpReceiverAddress' | 'once' | 'removeAllListeners'
>;

// Copy-pasted from packages/suite/src/utils/suite/router.ts to break dependency
//
// Prefix a url with ASSET_PREFIX (eg. name of the branch in CI)
// Useful with next.js Router.push() that accepts `as` prop as second arg
export const getPrefixedURL = (pathname: string) => {
    // do not use object destructuring https://github.com/webpack/webpack/issues/5392
    const prefix = process.env.ASSET_PREFIX;

    return prefix && !pathname.startsWith(prefix) ? `${prefix}${pathname}` : pathname;
};

/**
 * For web, use oauth_receiver.html hosted on the same origin (localhost/sldev/trezor.io)
 */
export const getOauthReceiverUrl = (deps: OauthDesktopApiDep) => {
    if (!deps.desktopApi.available) {
        return new URL(
            getPrefixedURL('/static/oauth/oauth_receiver.html'),
            window.location.origin,
        ).toString();
    }

    return deps.desktopApi.getHttpReceiverAddress('/oauth');
};

const POPUP_TIMEOUT_MS = 60 * 1000;
const OAUTH_BROADCAST_CHANNEL_NAME = 'trezor-oauth';

const oauthResponseMessage = z
    .object({
        key: z.literal('trezor-oauth'),
        search: z.string().startsWith('?'),
    })
    .or(
        z.object({
            key: z.literal('trezor-oauth'),
            hash: z.string().startsWith('#'),
        }),
    );

type OAuthResponseMessage = z.infer<typeof oauthResponseMessage>;

const oauthResult = oauthResponseMessage.transform(value => {
    const searchOrHash = 'search' in value ? value.search : value.hash;

    return Object.fromEntries(new URLSearchParams(searchOrHash.slice(1)).entries());
});

const oauthResultParams = z.object({
    access_token: z.string().optional(),
    code: z.string().optional(),
    state: z.string().optional(),
    error: z.string().optional(),
    error_description: z.string().optional(),
});

type OAuthResultParams = z.infer<typeof oauthResultParams>;
type OAuthCredentials = Pick<OAuthResultParams, 'code' | 'access_token'>;

const oauthOriginalParams = z.object({
    state: z.string().nonempty(),
});

function handleResponseError(error?: string, errorDescription?: string) {
    if (!error) {
        return;
    }

    switch (error) {
        case 'access_denied':
            // user clicks cancel in popup interface. This is the same as if user closed the window,
            return new Error('Window closed');
        default:
            // otherwise just show error. This should not happen often, most of the errors can be caused by improper
            // implementation only. Possibly "temporarily_unavailable" or "server_error" may appear
            // see possible errors in oauth protocol described here https://tools.ietf.org/html/rfc6749#section-4.1.2.1
            return new Error(`${error}: ${errorDescription?.replace(/\+/g, ' ')}`);
    }
}

const handleResponse = (
    response: OAuthResponseMessage,
    originalParams: URLSearchParams,
    onSuccess: (result: OAuthCredentials) => void,
    onError: (error: Error) => void,
) => {
    try {
        const resultParams = oauthResult.parse(response);
        const parsedResultParams = oauthResultParams.parse(resultParams);
        const parsedOriginalParams = oauthOriginalParams.parse({
            state: originalParams.get('state'),
        });

        const { code, access_token, state, error_description, error } = parsedResultParams;

        if (state !== parsedOriginalParams.state) {
            return onError(new Error('Invalid response from data provider'));
        }

        const responseError = handleResponseError(error, error_description);
        if (responseError) {
            return onError(responseError);
        }

        onSuccess({ code, access_token });
    } catch (error) {
        if (error instanceof ZodError) {
            console.error(error);

            return onError(new Error('Invalid response from data provider'));
        }

        onError(
            error instanceof Error ? error : new Error('Unexpected response form data provider'),
        );
    }
};

// keep handler function instance in top level scope
let desktopHandlerInstance: (message: OAuthResponseMessage) => void;

const getDesktopHandlerInstance = (
    deps: OauthDesktopApiDep,
    dfd: Deferred<OAuthCredentials>,
    originalParams: URLSearchParams,
) => {
    desktopHandlerInstance = message => {
        handleResponse(
            message,
            originalParams,
            credentials => {
                deps.desktopApi.removeAllListeners('oauth/response');
                dfd.resolve(credentials);
            },
            error => {
                deps.desktopApi.removeAllListeners('oauth/response');
                dfd.reject(error);
            },
        );
    };

    return desktopHandlerInstance;
};

const createWebBroadcastChannel = (
    dfd: Deferred<OAuthCredentials>,
    originalParams: URLSearchParams,
) => {
    const channel = new BroadcastChannel(OAUTH_BROADCAST_CHANNEL_NAME);

    channel.addEventListener('message', (e: MessageEvent) => {
        try {
            const parsedMessage = oauthResponseMessage.parse(e.data);
            handleResponse(
                parsedMessage,
                originalParams,
                credentials => dfd.resolve(credentials),
                error => dfd.reject(error),
            );
        } catch (error) {
            console.error(error);
        }
    });

    return channel;
};

/**
 * Handle extraction of authorization code from Oauth2 protocol
 */
export const extractCredentialsFromAuthorizationFlow = (deps: OauthDesktopApiDep, url: URL) => {
    const dfd = createDeferred<OAuthCredentials>();

    if (deps.desktopApi.available) {
        // to make sure that there is always only one listener registered remove all listeners before creating a new one
        deps.desktopApi.removeAllListeners('oauth/response');
        // this listener may never be called in some cases
        deps.desktopApi.once(
            'oauth/response',
            getDesktopHandlerInstance(deps, dfd, url.searchParams),
        );
        window.open(url, METADATA_PROVIDER.AUTH_WINDOW_TITLE, METADATA_PROVIDER.AUTH_WINDOW_PROPS);

        // Safety timeout — the redirect may never reach the receiver at all, e.g. the
        // implicit flow returns its parameters in the URL fragment, which the browser
        // never sends to the server. Settle the flow instead of waiting forever.
        const timeoutId = window.setTimeout(() => {
            dfd.reject(new Error('window closed'));
        }, POPUP_TIMEOUT_MS);

        void dfd.promise
            .finally(() => {
                window.clearTimeout(timeoutId);
                deps.desktopApi.removeAllListeners('oauth/response');
            })
            // the rejection itself is handled by the caller awaiting dfd.promise;
            // this derived promise only cleans up and must not surface as unhandled
            .catch(() => {});
    } else {
        const channel = createWebBroadcastChannel(dfd, url.searchParams);

        const popup = window.open(
            url,
            METADATA_PROVIDER.AUTH_WINDOW_TITLE,
            METADATA_PROVIDER.AUTH_WINDOW_PROPS,
        );

        if (!popup) {
            channel.close();
            dfd.reject(new Error('window closed'));

            return dfd.promise;
        }

        // Safety timeout — COOP prevents detecting popup closure via popup.closed,
        // so we rely on BroadcastChannel as the primary signal and timeout as fallback.
        const timeoutId = window.setTimeout(() => {
            channel.close();
            dfd.reject(new Error('window closed'));
        }, POPUP_TIMEOUT_MS);

        void dfd.promise
            .finally(() => {
                window.clearTimeout(timeoutId);
                channel.close();

                try {
                    popup.close();
                } catch {
                    // COOP may block access to the popup.
                }
            })
            // the rejection itself is handled by the caller awaiting dfd.promise;
            // this derived promise only cleans up and must not surface as unhandled
            .catch(() => {});
    }

    return dfd.promise;
};

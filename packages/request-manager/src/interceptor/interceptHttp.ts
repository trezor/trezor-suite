import http from 'http';
import https from 'https';

import { isWhitelistedHost } from '@trezor/utils';

import { type Interceptor } from './interceptorTypes';
import { overloadHttpRequest } from './overloadHttpRequest';

type InterceptModuleParams = Parameters<Interceptor>[0] & {
    module: typeof http | typeof https;
    protocol: 'http' | 'https';
};

const interceptModule = ({ module, protocol, context, validateRequest }: InterceptModuleParams) => {
    const originalRequest = module.request;

    const request: typeof http.request = (...args) => {
        const [url, options, callback] = args;

        const overload = overloadHttpRequest({
            context,
            protocol,
            url,
            options,
            callback,
            validateRequest,
        });

        if (overload) {
            const { identity, requestArgs } = overload;

            return context.requestPool(
                (originalRequest as (...a: typeof requestArgs) => http.ClientRequest)(
                    ...requestArgs,
                ),
                identity,
            );
        }

        // In cases that are not considered above we pass the args as they came.
        return originalRequest(...(args as Parameters<typeof http.request>));
    };

    // The original `get` calls the original `request` internally, which would skip the
    // interception above.
    const get: typeof http.get = (...args) => {
        const [url] = args;

        // @trezor/blockchain-link is adding an SocksProxyAgent to each connection
        // related to https://github.com/trezor/trezor-suite/issues/7689
        // this condition should be removed once suite will stop using TrezorConnect.updateConnectSettings
        if (
            typeof url === 'object' &&
            isWhitelistedHost(url.host, context.notRequiredTorDomainsList) &&
            'agent' in url
        ) {
            delete url.agent;
        }

        const clientRequest = request(...(args as Parameters<typeof http.request>));
        clientRequest.end();

        return clientRequest;
    };

    module.request = request;
    module.get = get;
};

export const interceptHttp: Interceptor = params => {
    interceptModule({ module: http, protocol: 'http', ...params });
    interceptModule({ module: https, protocol: 'https', ...params });
};

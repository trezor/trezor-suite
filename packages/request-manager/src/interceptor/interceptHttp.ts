import http from 'http';
import https from 'https';

import { type Interceptor } from './interceptorTypes';
import { overloadHttpRequest } from './overloadHttpRequest';
import { overloadWebsocketHandshake } from './overloadWebsocketHandshake';

type InterceptModuleParams = Parameters<Interceptor>[0] & {
    module: typeof http | typeof https;
    protocol: 'http' | 'https';
};

const interceptModule = ({ module, protocol, context, validateRequest }: InterceptModuleParams) => {
    const intercept =
        (
            original: typeof http.request,
            overloadRequest: typeof overloadHttpRequest | typeof overloadWebsocketHandshake,
        ): typeof http.request =>
        (...args) => {
            const [url, options, callback] = args;

            const overload = overloadRequest({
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
                    (original as (...a: typeof requestArgs) => http.ClientRequest)(...requestArgs),
                    identity,
                );
            }

            // In cases that are not considered above we pass the args as they came.
            return original(...(args as Parameters<typeof http.request>));
        };

    module.request = intercept(module.request, overloadHttpRequest);
    module.get = intercept(module.get, overloadWebsocketHandshake);
};

export const interceptHttp: Interceptor = params => {
    interceptModule({ module: http, protocol: 'http', ...params });
    interceptModule({ module: https, protocol: 'https', ...params });
};

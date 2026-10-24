import { sanitizeUrl } from '@braintree/sanitize-url';
import { randomUUID } from 'crypto';
import * as http from 'http';
import type * as net from 'net';

import type { Log } from '@trezor/logger';
import type { RequiredKey } from '@trezor/type-utils';
import { TypedEmitter, arrayPartition } from '@trezor/utils';

import { findProcessFromIncomingPort } from './findProcessFromIncomingPort';
import { formatRequestUrl, parseRequestUrl } from './parseRequestUrl';

const DEFAULT_TOKEN_TTL_MS = 60 * 60 * 1000;

type Request = RequiredKey<http.IncomingMessage, 'url'>;
const isRequest = (request: http.IncomingMessage): request is Request => request.url !== undefined;
type EventMap = { [event: string]: any };

export type RequestWithParams<B = unknown, P = unknown> = Request & {
    params: P;
    body: B;
};

export type Response = http.ServerResponse;

type NextHandler<Body = unknown, Params = unknown> = (
    request: RequestWithParams<Body, Params>,
    response: http.ServerResponse,
) => void;

export type RequestHandler<CurrentBody, NextBody, CurrentParams = unknown, NextParams = unknown> = (
    request: RequestWithParams<CurrentBody, CurrentParams>,
    response: Response,
    next: NextHandler<NextBody, NextParams>,
    { logger }: { logger: Log },
) => void;

type AnyRequestHandler = RequestHandler<any, any, any, any>;

type FirstHandler<T extends unknown[]> = T extends readonly [infer First, ...unknown[]]
    ? First
    : RequestHandler<unknown, unknown, unknown, unknown>;

type LastHandler<T extends unknown[]> = T extends readonly [...unknown[], infer Last]
    ? Last
    : RequestHandler<unknown, unknown, unknown, unknown>;

export type ParamsValidatorHandler<Valid extends Record<string, any>> = RequestHandler<
    unknown,
    unknown,
    Record<string, unknown>,
    Valid
>;

type UnwrapHandler<Handler, Field extends keyof RequestWithParams<any, any>> = Handler extends (
    ...args: any[]
) => any
    ? Parameters<Handler>[0] extends RequestWithParams<any, any>
        ? Parameters<Handler>[0][Field]
        : never
    : never;

type ResolveHandler<First, Last> = Last extends (...args: any[]) => any
    ? First extends ParamsValidatorHandler<Record<string, any>>
        ? (
              req: Parameters<Last>[2] & {
                  params: UnwrapHandler<Parameters<First>[2], 'params'>;
                  body: UnwrapHandler<Parameters<Last>[2], 'body'>;
              },
              res: Parameters<Last>[1],
          ) => void
        : Parameters<Last>[2]
    : [unknown, unknown];

type Route = {
    method: 'GET' | 'POST' | 'PUT' | 'DELETE' | '*';
    pathname: string;
    params: string[];
    handler: AnyRequestHandler[];
    isActive: boolean;
    /** Live tokens issued for this route, mapped to their absolute expiry timestamp (ms). */
    tokens: Map<string, number>;
};

/**
 * Result of activating a route: a base URL pointing at the route on this server,
 * and a single-use token that must be presented by the incoming request to be
 * accepted by the `requireToken` middleware.
 */
export type ActivatedRoute = {
    url: string;
    token: string;
};
/**
 * Events that may be emitted or listened to by HttpServer
 */
type BaseEvents = {
    'server/listening': NonNullable<net.AddressInfo>;
    'server/closing': void;
    'server/closed': void;
    'server/error': string;
};

type StartResult =
    | { success: true; payload: net.AddressInfo }
    | {
          success: false;
          error: 'port already in use';
          message: string;
      }
    | {
          success: false;
          error: 'other error';
          message: string;
      };

/**
 * Http server listening on localhost.
 */
export class HttpServer<T extends EventMap> extends TypedEmitter<T & BaseEvents> {
    public server: http.Server;
    public logger: Log;
    private routes: Route[] = [];
    private readonly emitter: TypedEmitter<BaseEvents> = this;
    private readonly ports: number[];
    // The port the OS assigned when a random port (0) was requested, reused on restart.
    private assignedRandomPort: number | undefined;
    private address: string;
    private sockets: Record<number, net.Socket> = {};
    private onConnection?: (socket: net.Socket) => void;
    private onError?: (e: Error) => void;
    private tokenTtlMs: number;

    constructor({
        logger,
        port,
        ports,
        address = '127.0.0.1',
        tokenTtlMs = DEFAULT_TOKEN_TTL_MS,
    }: {
        logger: Log;
        port?: number;
        ports?: number[];
        address?: string;
        tokenTtlMs?: number;
    }) {
        super();

        if (ports && ports.length > 0) {
            this.ports = ports;
        } else if (port) {
            this.ports = [port];
        } else {
            this.ports = [0]; // this will pick a random free ports
        }

        this.logger = logger;
        this.server = http.createServer(this.onRequest);
        this.address = address;
        this.tokenTtlMs = tokenTtlMs;
    }

    get logName() {
        return `http: ${this.ports[0] || 'unknown port'}`;
    }

    public getServerAddress() {
        if (!this.server.listening) {
            // this happens when port was already in use at the time of starting the server
            throw new Error(`Server is not listening`);
        }
        const address = this.server.address();
        if (!address || typeof address === 'string') {
            // this is only for typescript
            // net.AddressInfo may also be string for a server listening on a pipe or Unix domain socket, the name is returned as a string.
            throw new Error(`Unexpected server address: ${address}`);
        }

        return address;
    }

    public getInfo() {
        const address = this.getServerAddress();

        return {
            url: `http://${address.address}:${address.port}`,
        };
    }

    /**
     * Returns the URL for a registered route without activating it or issuing a
     * token. Suitable for routes that don't use the `requireToken` middleware
     * (e.g. always-on transport-bridge endpoints).
     */
    public getRouteAddress(pathname: string) {
        const address = this.getServerAddress();
        const route = this.routes.find(r => r.pathname === pathname);
        if (!route) return;

        return `http://${address.address}:${address.port}${route.pathname}`;
    }

    public start() {
        return this.startOnPort(0);
    }

    // Every start tries the ports from the first one, so a restart returns to the preferred
    // port once it is free again.
    private startOnPort(portIndex: number): Promise<StartResult> {
        const requestedPort = this.ports[portIndex];
        if (requestedPort === undefined) {
            // this should not happen
            throw new Error('There is no port available in ports array');
        }
        const port = requestedPort === 0 ? (this.assignedRandomPort ?? 0) : requestedPort;

        return new Promise<StartResult>(resolve => {
            let nextSocketId = 0;
            this.onConnection = socket => {
                // Add a newly connected socket
                const socketId = nextSocketId++;
                this.sockets[socketId] = socket;
                // Remove the socket when it closes
                socket.on('close', () => {
                    delete this.sockets[socketId];
                });
            };
            this.server.on('connection', this.onConnection);

            const onListening = () => {
                this.logger.info('Server started, listening on port: ', port);
                const address = this.getServerAddress();
                if (address) {
                    this.emitter.emit('server/listening', address);
                }
                if (requestedPort === 0) {
                    this.assignedRandomPort = address.port;
                }

                return resolve({ success: true, payload: address });
            };

            this.onError = async e => {
                // A failed listen() keeps its callback registered, it would fire on the next port.
                this.server.off('listening', onListening);
                this.server.close();
                // @ts-expect-error - type is missing
                const errorCode: string = e.code;
                const portOccupied = errorCode === 'EADDRINUSE' || errorCode === 'EACCES';

                if (portIndex + 1 < this.ports.length) {
                    // Never reject: callers (e.g. transport-bridge) await start() without try/catch.
                    // stop() also drops consumer server/* listeners across this retry.
                    try {
                        return resolve(
                            await this.stop().then(() => this.startOnPort(portIndex + 1)),
                        );
                    } catch (retryError) {
                        const retryMessage =
                            retryError instanceof Error ? retryError.message : String(retryError);
                        this.logger.error(retryMessage);

                        return resolve({
                            success: false,
                            error: 'other error',
                            message: retryMessage,
                        });
                    }
                }

                if (portOccupied) {
                    const processInfo = await findProcessFromIncomingPort(port).catch(() => {});
                    const errorMessage = processInfo
                        ? `Port ${port} is occupied by process ${processInfo.name} (${processInfo.pid})`
                        : 'process info not found';
                    this.logger.error(errorMessage);

                    return resolve({
                        success: false,
                        error: 'port already in use',
                        message: errorMessage,
                    });
                }
                const errorMessage = `Start error code: ${errorCode}`;

                this.logger.error(errorMessage);

                return resolve({
                    success: false,
                    error: 'other error',
                    message: errorMessage,
                });
            };
            this.server.on('error', this.onError);

            this.server.listen(port, this.address, undefined, onListening);
        });
    }

    public stop() {
        // note that this method only stops listening but keeps existing connections open and thus port blocked
        this.emitter.removeAllListeners();
        if (this.onConnection) {
            this.server.off('connection', this.onConnection);
            this.onConnection = undefined;
        }
        if (this.onError) {
            this.server.off('error', this.onError);
            this.onError = undefined;
        }

        return new Promise<void>(resolve => {
            this.emitter.emit('server/closing');
            this.server.closeAllConnections();
            this.server.close(err => {
                if (err) {
                    this.logger.info('trying to close server which was not running');
                }
                this.logger.info('Server stopped');
                this.emitter.emit('server/closed');
                resolve();
            });
            Object.values(this.sockets).forEach(socket => {
                socket.destroy();
            });
        });
    }

    /**
     * split /a/:b/:c
     * to [a] and [:b, :c]
     */
    private splitSegments(pathname: string) {
        const [baseSegments, paramsSegments] = arrayPartition(
            pathname.split('/').filter(segment => segment),
            segment => !segment.includes(':'),
        );

        return [baseSegments, paramsSegments];
    }

    private registerRoute(pathname: string, method: Route['method'], handler: AnyRequestHandler[]) {
        const segments = this.splitSegments(pathname);
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const baseSegments: string[] = segments[0];
        // @ts-expect-error: indexing with noUncheckedIndexedAccess
        const paramsSegments: string[] = segments[1];
        const basePathname = baseSegments.join('/');
        this.routes.push({
            method,
            pathname: `/${basePathname}`,
            params: paramsSegments,
            handler,
            isActive: true,
            tokens: new Map(),
        });
    }

    public post<R extends AnyRequestHandler[]>(
        pathname: string,
        handler: [...R, ResolveHandler<FirstHandler<R>, LastHandler<R>>],
    ) {
        this.registerRoute(pathname, 'POST', handler);
    }

    public get(pathname: string, handler: AnyRequestHandler[]) {
        this.registerRoute(pathname, 'GET', handler);
    }

    public delete(pathname: string, handler: AnyRequestHandler[]) {
        this.registerRoute(pathname, 'DELETE', handler);
    }

    /**
     * Register common handlers that are run for all requests before route handlers
     */
    public use(handler: AnyRequestHandler[]) {
        this.routes.push({
            method: '*',
            pathname: '*',
            handler,
            params: [],
            isActive: true,
            tokens: new Map(),
        });
    }

    /**
     * Activate a route and issue a single-use token for the next incoming request.
     * The token must be passed in the URL by the caller and validated by the
     * `requireToken` middleware on the route. Returns the base URL and the token,
     * or `undefined` if the route is unknown or the server is not listening.
     *
     * `ttlMs` overrides the server-wide token lifetime for this one token. Use it
     * for routes whose token is only redeemed after a long detour through a third
     * party; the token stays unguessable and single-use either way.
     */
    public activateRoute(
        pathname: string,
        { ttlMs = this.tokenTtlMs }: { ttlMs?: number } = {},
    ): ActivatedRoute | undefined {
        const route = this.routes.find(r => r.pathname === pathname);
        if (!route) return;

        let address;
        try {
            address = this.getServerAddress();
        } catch {
            return;
        }

        const token = randomUUID();
        this.purgeExpiredTokens(route);
        route.tokens.set(token, Date.now() + ttlMs);
        route.isActive = true;

        return {
            url: `http://${address.address}:${address.port}${route.pathname}`,
            token,
        };
    }

    public deactivateRoute(pathname: string) {
        const route = this.routes.find(r => r.pathname === pathname);
        if (route) {
            route.isActive = false;
            route.tokens.clear();
        }
    }

    private purgeExpiredTokens(route: Route) {
        const now = Date.now();
        for (const [t, exp] of route.tokens) {
            if (exp <= now) route.tokens.delete(t);
        }
    }

    /**
     * Middleware that requires a valid single-use token in the request query.
     * The token is consumed on success; once a route has no live tokens left,
     * it is automatically deactivated (subsequent unauthenticated probes get 404).
     *
     * `from` selects the query parameter name carrying the token (default `token`).
     * Use `from: 'state'` for OAuth flows where the provider only echoes the
     * `state` parameter back to the redirect URL.
     *
     * `onReject` is called before the rejection is written. The rejected request
     * never reaches the route handler, so a route whose caller is waiting for an
     * event needs this hook to report the failure instead of waiting forever.
     */
    public requireToken({
        from = 'token',
        onReject,
    }: { from?: string; onReject?: (request: Request) => void } = {}): AnyRequestHandler {
        return (request, response, next, { logger }) => {
            // Reject with a bare 404 that is indistinguishable from the "route not
            // found / inactive" response produced by `onRequest`. Upstream common
            // middleware may already have set headers (e.g. a global Content-Type),
            // so strip them to avoid leaking that the route exists and is currently
            // activated (route-discovery signal). `getHeaderNames` lists only what
            // was set explicitly, so Node's own Date/Connection stay untouched.
            const reject = () => {
                onReject?.(request);
                response.getHeaderNames().forEach(name => response.removeHeader(name));
                response.statusCode = 404;

                return response.end();
            };

            const { pathname, query } = parseRequestUrl(request.url);
            // Resolve the route the same way `onRequest` does (parameterized paths,
            // method), so the middleware can never disagree with the server about
            // which route is currently being handled.
            const route = pathname
                ? this.findBestMatchingRoute(pathname, request.method)
                : undefined;
            if (!route) {
                return reject();
            }

            this.purgeExpiredTokens(route);
            if (route.tokens.size === 0) {
                route.isActive = false;
            }

            const raw = query?.[from];
            const token = Array.isArray(raw) ? raw[0] : raw;
            if (!token) {
                return reject();
            }
            if (!route.tokens.has(token)) {
                logger.info(`Token rejected for ${pathname} (param '${from}')`);

                return reject();
            }

            route.tokens.delete(token);
            if (route.tokens.size === 0) {
                route.isActive = false;
            }

            next(request, response);
        };
    }

    private getSafeDecodedURI(param: string) {
        try {
            return decodeURIComponent(param);
        } catch (e) {
            this.logger.error(`Failed to decode param: ${e.message}`);
        }
    }

    /**
     * Find the best matching route using express.js-like matching logic.
     *
     * Rules:
     * 1. Route method must match (exact method or wildcard '*')
     * 2. Request path segments must equal base segments + parameter count
     * 3. Base segments must match exactly
     * 4. Remaining segments fill in the expected parameters
     * 5. Return the most specific match (most base segments)
     *
     * Examples:
     * - /enumerate matches POST /enumerate (1 base segment, 0 params)
     * - /enumerate does NOT match POST /enumerate/extra (1 base segment ≠ 2 request segments)
     * - /acquire/:path/:previous matches POST /acquire/1/2 (1 base + 2 params = 3 segments)
     * - / matches POST / (0 base segments, 0 params)
     * - / does NOT match POST /xyz (0 base segments ≠ 1 request segment)
     */
    private findBestMatchingRoute = (pathname: string, method = 'GET') => {
        // Split and filter to get only actual path segments (no empty strings from leading/trailing /)
        const requestSegments = pathname.split('/').filter(s => s);
        const routes = this.routes.filter(r => r.method === method || r.method === '*');

        let bestMatch: { route: Route; specificity: number } | undefined;

        for (const route of routes) {
            // Split and filter to get only actual route segments
            const routeSegments = route.pathname.split('/').filter(s => s);
            const expectedSegmentCount = routeSegments.length + route.params.length;

            // Request must have exactly the number of segments expected by this route
            if (requestSegments.length !== expectedSegmentCount) {
                continue;
            }

            // Verify that all base route segments match the request segments exactly
            let segmentsMatch = true;
            for (let i = 0; i < routeSegments.length; i++) {
                if (requestSegments[i] !== routeSegments[i]) {
                    segmentsMatch = false;
                    break;
                }
            }

            if (!segmentsMatch) {
                continue;
            }

            // This route matches! Calculate specificity as the number of base segments.
            // More specific routes (with more fixed segments vs parameters) should win.
            const specificity = routeSegments.length;

            if (!bestMatch || specificity > bestMatch.specificity) {
                bestMatch = { route, specificity };
            }
        }

        return bestMatch?.route;
    };
    /**
     * Entry point for handling requests
     */
    private onRequest = (request: http.IncomingMessage, response: http.ServerResponse) => {
        // mostly ts stuff. request should always have url defined.
        if (!isRequest(request)) {
            this.logger.warn('Unexpected incoming message (no url)');
            this.emitter.emit('server/error', 'Unexpected incoming message');

            return;
        }

        // The query string is left out of the logs, because it can carry an access token.
        const [loggedUrl] = request.url.split('?');

        request.on('aborted', () => {
            this.logger.info(`Request ${request.method} ${loggedUrl} aborted`);
        });

        const { protocol, hostname, pathname, query } = parseRequestUrl(request.url);

        if (!pathname) {
            const msg = `url ${loggedUrl} has no usable pathname`;
            this.emitter.emit('server/error', msg);
            this.logger.warn(msg);
            response.statusCode = 400;
            response.end();

            return;
        }

        if (query) {
            for (const key in query) {
                if (Object.prototype.hasOwnProperty.call(query, key) && query[key] !== undefined) {
                    const allParamsOfSameKey = [query[key]].flat();
                    let isParamInvalid = false;

                    query[key] = allParamsOfSameKey.map(singleParam => {
                        const decoded = this.getSafeDecodedURI(singleParam);
                        const sanitized = sanitizeUrl(decoded);
                        // remove trailing slash from sanitized URL
                        if (sanitized.replace(/\/$/, '') !== decoded) isParamInvalid = true;

                        return sanitized;
                    });

                    if (isParamInvalid) {
                        response.statusCode = 403;

                        return response.end();
                    }
                }
            }
        }
        request.url = formatRequestUrl({ protocol, hostname, pathname, query });

        this.logger.info(`Handling request for ${request.method} ${pathname}`);

        const route = this.findBestMatchingRoute(pathname, request.method);
        if (!route) {
            this.emitter.emit('server/error', `Route not found for ${request.method} ${pathname}`);
            this.logger.warn(`Route not found for ${request.method} ${pathname}`);
            response.statusCode = 404;
            response.end();

            return;
        }

        if (!route.handler.length) {
            this.emitter.emit('server/error', `No handlers registered for route ${pathname}`);
            this.logger.warn(`No handlers registered for route ${pathname}`);
            response.statusCode = 500;
            response.end();

            return;
        }

        if (!route.isActive) {
            response.statusCode = 404;
            response.end();

            return;
        }

        const paramsSegments = pathname
            .replace(route.pathname, '')
            .split('/')
            .filter(segment => segment);

        let isSegmentInvalid = false;
        const requestWithParams = request as RequestWithParams;

        requestWithParams.params = route.params.reduce<Record<string, string>>(
            (acc, param, index) => {
                const paramsSegment = paramsSegments[index];
                if (!paramsSegment) return acc;
                const sanitized = sanitizeUrl(paramsSegment);
                if (sanitized !== paramsSegment) {
                    isSegmentInvalid = true;
                }

                acc[param.replace(':', '')] = sanitized;

                return acc;
            },
            {},
        );
        if (isSegmentInvalid) {
            response.statusCode = 403;

            return response.end();
        }

        const handlers = [
            ...this.routes
                .filter(r => r.method === '*' && r.pathname === '*')
                .flatMap(r => r.handler),
            ...route.handler,
        ];

        const run =
            ([handler, ...rest]: AnyRequestHandler[]) =>
            (req: RequestWithParams, res: http.ServerResponse) =>
                handler?.(req, res, run(rest), { logger: this.logger });
        run(handlers)(requestWithParams, response);
    };
}

export const checkOrigin = ({
    request,
    allowedOrigin,
    pathname,
    logger,
}: {
    request: Request;
    allowedOrigin: string[];
    pathname: string;
    logger: Log;
}) => {
    const { origin } = request.headers;
    const origins = allowedOrigin ?? [];
    let isOriginAllowed = false;
    // Allow all origins
    if (origins.includes('*')) {
        isOriginAllowed = true;
    }

    if (origin) {
        try {
            const checkedHostname = `.${new URL(origin).hostname}`;
            isOriginAllowed = origins.some(o =>
                // match from the end to allow subdomains
                checkedHostname.endsWith('.' + o),
            );
        } catch (error) {
            // If parsing URL fails we don't want it to crash but silently logs error.
            logger.error(`Failed parsing URL: ${error}`);
        }
    }

    if (!isOriginAllowed) {
        logger.warn(`Origin rejected for ${pathname}`);
        logger.warn(`- Received: origin: '${origin}'`);
        logger.warn(`- Allowed origins: ${origins.map(o => `'${o}'`).join(', ')}`);

        return false;
    }

    return true;
};

const checkReferer = ({
    request,
    allowedReferer,
    logger,
}: {
    request: Request;
    allowedReferer: string[];
    logger: Log;
}) => {
    const { referer, origin } = request.headers;
    // The query strings are left out of the logs, because they can carry an access token.
    const [loggedUrl] = request.url.split('?');
    const loggedReferer = referer?.split('?')[0];
    const referers = allowedReferer ?? [];
    let isRefererAllowed: boolean;
    // Allow all origins
    if (referers.includes('*')) {
        isRefererAllowed = true;
    }

    // If referer is not defined, check if empty referrers are allowed
    else if (referer === undefined) {
        isRefererAllowed = referers.includes('');
    } else {
        // Domain of referer has to be in the allowed origins for that endpoint
        let domain: string | undefined;
        try {
            domain = new URL(referer).hostname;
        } catch {
            logger.warn(`Invalid referer ${loggedReferer}`);
        }

        isRefererAllowed =
            domain !== undefined &&
            referers.some(r => {
                // Wildcard for subdomains
                if (r.startsWith('*')) {
                    return domain.endsWith(r.substring(1));
                }

                return r.includes(domain);
            });
    }

    if (!isRefererAllowed) {
        logger.warn(`Referer rejected for ${loggedUrl}`);
        logger.warn(`- Received: referer: '${loggedReferer}', origin: '${origin}'`);
        logger.warn(`- Allowed referers: ${referers.map(o => `'${o}'`).join(', ')}`);

        return false;
    }

    return true;
};

/**
 * Built-middleware "allow referers"
 * A request with a rejected referer is answered with 403, so it never stays pending.
 */
export const allowReferers =
    (allowedReferer: string[]): AnyRequestHandler =>
    (request, response, next, { logger }) => {
        if (
            checkReferer({
                request,
                allowedReferer,
                logger,
            })
        ) {
            next(request, response);

            return;
        }

        response.statusCode = 403;
        response.end();
    };

export const parseBodyTextHelper = (request: Request) =>
    new Promise<string>(resolve => {
        const hasData =
            (request.headers['content-length'] &&
                Number.parseInt(request.headers['content-length']) > 0) ||
            request.headers['transfer-encoding'] === 'chunked';

        if (!hasData) {
            return resolve('');
        }
        const tmp: Buffer[] = [];
        request
            .on('data', chunk => {
                tmp.push(chunk);
            })
            .on('end', () => {
                const body = Buffer.concat(tmp).toString();
                // at this point, `body` has the entire request body stored in it as a string
                resolve(body);
            });
    });

/**
 * set request.body as parsed JSON
 */
export const parseBodyJSON: RequestHandler<unknown, JSON> = (request, response, next) => {
    parseBodyTextHelper(request)
        .then(body => {
            if (!body) {
                return {};
            }

            return JSON.parse(body);
        })
        .then(body => {
            next({ ...request, body }, response);
        })
        .catch(error => {
            response.statusCode = 400;
            response.end(JSON.stringify({ error: `Invalid json body: ${error.message}` }));
        });
};

/**
 * Factory that creates a body parser middleware with a maximum body size limit.
 * Returns 413 if the body exceeds the limit.
 */
export const parseBodyJSONWithLimit =
    (maxBytes: number): RequestHandler<unknown, JSON> =>
    (request, response, next) => {
        const hasData =
            (request.headers['content-length'] &&
                Number.parseInt(request.headers['content-length']) > 0) ||
            request.headers['transfer-encoding'] === 'chunked';

        if (!hasData) {
            next(
                Object.assign(request, { body: {} }) as unknown as RequestWithParams<JSON>,
                response,
            );

            return;
        }

        const chunks: Buffer[] = [];
        let size = 0;
        let rejected = false;

        request
            .on('data', (chunk: Buffer) => {
                if (rejected) return;
                size += chunk.length;
                if (size > maxBytes) {
                    rejected = true;
                    request.resume();
                    response.statusCode = 413;
                    response.end(JSON.stringify({ error: 'Payload too large' }));

                    return;
                }
                chunks.push(chunk);
            })
            .on('end', () => {
                if (rejected) return;
                try {
                    const text = Buffer.concat(chunks).toString();
                    const body = text ? JSON.parse(text) : {};
                    next(Object.assign(request, { body }), response);
                } catch (error) {
                    response.statusCode = 400;
                    response.end(
                        JSON.stringify({
                            error: `Invalid json body: ${error instanceof Error ? error.message : String(error)}`,
                        }),
                    );
                }
            });
    };

/**
 * set request.body as string
 */
export const parseBodyText: RequestHandler<unknown, string> = (request, response, next) => {
    parseBodyTextHelper(request).then(body => {
        next({ ...request, body }, response);
    });
};

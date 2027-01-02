import type { Log } from '@trezor/logger';

import { getFreePort } from './getFreePort';
import {
    HttpServer,
    type ParamsValidatorHandler,
    type RequestHandler,
    allowReferers,
    parseBodyJSON,
    parseBodyJSONWithLimit,
    parseBodyText,
} from './http';
import { parseRequestUrl } from './parseRequestUrl';

type Events = {
    foo: (arg: string) => void;
};

const muteLogger = {
    info: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    debug: jest.fn(),
} as any as Log;

describe('HttpServer', () => {
    let server: HttpServer<Events>;
    beforeEach(() => {
        server = new HttpServer<Events>({
            logger: muteLogger,
        });
    });

    afterEach(
        () =>
            new Promise<void>(done => {
                server.stop().finally(() => {
                    done();
                });
            }),
    );

    test('getServerAddress before server start', () => {
        expect(() => server.getServerAddress()).toThrow();
    });

    test('getServerAddress after server start', async () => {
        await server.start();
        expect(server.getServerAddress()).toMatchObject({
            address: '127.0.0.1',
            family: 'IPv4',
            port: expect.any(Number),
        });
    });

    test('getInfo', async () => {
        await server.start();
        expect(server.getInfo()).toMatchObject({
            url: expect.any(String),
        });
    });

    test('a port can be passed to the constructor', async () => {
        server = new HttpServer<Events>({ logger: muteLogger, port: 65526 });
        await server.start();
        expect(server.getServerAddress()).toMatchObject({
            port: 65526,
        });
    });

    test('register a route and activate it', async () => {
        const handler = jest.fn((_request, response, _next) => {
            response.end('ok');
        });
        server.get('/foo', [handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res = await fetch(`http://${address.address}:${address.port}/foo`);
        expect(res.status).toEqual(200);
        expect(handler).toHaveBeenCalled();

        const activated = server.activateRoute('/foo');
        expect(activated?.url).toEqual(`http://${address.address}:${address.port}/foo`);
        expect(activated?.token).toEqual(expect.any(String));
        expect(activated?.token.length).toBeGreaterThan(0);
    });

    test('set response headers in a custom middleware handler', async () => {
        const middlewareHandler = jest.fn((request, response, next) => {
            response.setHeader('foo', 'bar');
            next(request, response);
        });
        const handler = jest.fn((_request, response) => {
            response.end('ok');
        });
        server.get('/foo', [middlewareHandler, handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res = await fetch(`http://${address.address}:${address.port}/foo`);
        expect(res.headers.get('foo')).toEqual('bar');
    });

    test('calling endpoint which as no defined handler', async () => {
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();

        fetch(`http://${address.address}:${address.port}/foo`).catch(_err => {});

        await new Promise(resolve => setTimeout(resolve, 1000));

        server.stop();

        await new Promise<void>(resolve => {
            server.on('server/closed', () => {
                resolve();
            });
        });
    });

    test('aborting request', async () => {
        const controller = new AbortController();
        const { signal } = controller;
        server.get('/foo', [
            (_request, response) => {
                setTimeout(() => response.end('ok'), 1000);
            },
        ]);
        await server.start();

        const address = server.getServerAddress();
        expect(address).toBeDefined();
        fetch(`http://${address.address}:${address.port}/foo`, { signal }).catch(_err => {});
        await new Promise(resolve => setTimeout(resolve, 500));
        controller.abort();
        await new Promise(resolve => setTimeout(resolve, 500));
        expect(muteLogger.info).toHaveBeenLastCalledWith('Request GET /foo aborted');
    });

    test('query string of an aborted request is not logged', async () => {
        const controller = new AbortController();
        const requestReceived = new Promise<void>(resolve => {
            server.get('/foo', [() => resolve()]);
        });
        await server.start();

        const { address, port } = server.getServerAddress();
        fetch(`http://${address}:${port}/foo?token=secret`, {
            signal: controller.signal,
        }).catch(() => {});
        await requestReceived;

        const aborted = new Promise<string>(resolve => {
            (muteLogger.info as jest.Mock).mockImplementationOnce(resolve);
        });
        controller.abort();

        expect(await aborted).toBe('Request GET /foo aborted');
    });

    test('query string of a request with no usable pathname is not logged', async () => {
        await server.start();

        const { address, port } = server.getServerAddress();
        const res = await fetch(`http://${address}:${port}//foo?token=secret`);

        expect(res.status).toBe(400);
        expect(muteLogger.warn).toHaveBeenLastCalledWith('url //foo has no usable pathname');
    });

    test('allowReferer middleware lets request with allowed referer through', async () => {
        const handler = jest.fn((_request, response) => {
            response.end('ok');
        });

        server.get('/foo', [allowReferers(['*']), allowReferers(['*.meow.com']), handler]);

        server.get('/foo-bar', [
            // empty string is allowed origin when referer is not defined
            allowReferers(['']),
            handler,
        ]);
        await server.start();

        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res1 = await fetch(`http://${address.address}:${address.port}/foo`, {
            headers: {
                referer: 'http://sub.meow.com',
            },
        });

        const res2 = await fetch(`http://${address.address}:${address.port}/foo-bar`);

        expect(res1.status).toEqual(200);
        expect(res2.status).toEqual(200);
    });

    test.each([
        { name: 'referer not in the allowed list', referer: 'https://accounts.example.com/' },
        { name: 'missing referer when empty referer is not allowed', referer: undefined },
        { name: 'invalid referer', referer: 'not a url' },
    ])('allowReferer middleware answers 403 for $name', async ({ referer }) => {
        const handler = jest.fn((_request, response) => {
            response.end('ok');
        });
        server.get('/foo', [allowReferers(['www.meow.com']), handler]);
        await server.start();

        const address = server.getServerAddress();
        const res = await fetch(`http://${address.address}:${address.port}/foo`, {
            headers: referer ? { referer } : {},
            signal: AbortSignal.timeout(2000),
        });

        expect(res.status).toEqual(403);
        expect(handler).not.toHaveBeenCalled();
        expect(muteLogger.warn).toHaveBeenCalledWith('Referer rejected for /foo');
    });

    test('handler order', async () => {
        const calledHandlers: string[] = [];
        const handler =
            (name: string, end?: boolean): RequestHandler<any, any> =>
            (req, res, next) => {
                calledHandlers.push(name);
                if (end) res.end('ok');
                else next(req, res);
            };

        server.use([handler('use1'), handler('use2')]);
        server.post('/foo', [
            (_req, res) => {
                calledHandlers.push('post1');
                res.end('ok');
            },
        ]);
        server.get('/foo', [handler('get1', true)]);

        await server.start();
        const { address, port } = server.getServerAddress();

        await fetch(`http://${address}:${port}/foo`);

        expect(calledHandlers).toStrictEqual(['use1', 'use2', 'get1']);
    });

    test('handlers with params and body validation', async () => {
        type Session = `${number}`;
        type Body = { foo: 'bar' }[];

        const paramsValidator: ParamsValidatorHandler<{
            session: Session;
        }> = (request, response, next) => {
            if (
                typeof request.params.session === 'string' &&
                /^\d+$/.test(request.params.session)
            ) {
                next(request as Parameters<typeof next>[0], response);
            } else {
                response.statusCode = 400;
                response.end(JSON.stringify({ error: 'Invalid params' }));
            }
        };
        const bodyValidator: RequestHandler<JSON, Body> = (request, response, next) => {
            if (Array.isArray(request.body)) {
                next({ ...request, body: request.body }, response);
            } else {
                response.statusCode = 400;
                response.end(JSON.stringify({ error: 'Invalid body' }));
            }
        };

        const isSession = jest.fn((_val: Session) => {});
        const isValidJSON = jest.fn((_val: Body) => {});

        // case with params validator and body parser
        server.post('/foo-1/:session', [
            paramsValidator,
            parseBodyJSON,
            bodyValidator,
            ({ body, params }, res) => {
                isSession(params.session);
                isValidJSON(body);
                res.end('ok');
            },
        ]);

        // case with params validator without body parser
        server.post('/foo-2/:session', [
            paramsValidator,
            ({ body, params }, res) => {
                isSession(params.session);
                // @ts-expect-error body = unknown
                isValidJSON(body);
                res.end('ok');
            },
        ]);

        // case without params validator with body parser
        server.post('/foo-3/:session', [
            parseBodyJSON,
            bodyValidator,
            ({ body, params }, res) => {
                // @ts-expect-error params = unknown
                isSession(params.session);
                isValidJSON(body);
                res.end('ok');
            },
        ]);

        // case without params validator and without body parser
        server.post('/foo-4/:session', [
            ({ body, params }, res) => {
                // @ts-expect-error params = unknown
                isSession(params.session);
                // @ts-expect-error body = unknown
                isValidJSON(body);
                res.end('ok');
            },
        ]);

        await server.start();
        const { address, port } = server.getServerAddress();

        const post = (path: string, body: any) =>
            fetch(`http://${address}:${port}/${path}`, {
                method: 'POST',
                body: body ? JSON.stringify(body) : undefined,
            });

        let res;
        res = await post('foo-1/321', { foo: 'bar' }); // body != array, fails in bodyValidator
        expect(res.status).toEqual(400);
        expect(await res.json()).toEqual({ error: 'Invalid body' });

        res = await post('foo-1/321', undefined); // body != array, fails in parseBodyJSON
        expect(res.status).toEqual(400);
        const { error } = await res.json();
        expect(error).toMatch('Invalid body');

        res = await post('foo-1/not-a-number', { foo: 'bar' });
        expect(res.status).toEqual(400);
        expect(await res.json()).toEqual({ error: 'Invalid params' });

        res = await post('foo-1/321', [{ foo: 'bar' }]);
        expect(res.status).toEqual(200);

        expect(isSession).toHaveBeenLastCalledWith('321');
        expect(isValidJSON).toHaveBeenLastCalledWith([{ foo: 'bar' }]);

        res = await post('foo-2/321', {});
        expect(res.status).toEqual(200);
        expect(isSession).toHaveBeenLastCalledWith('321');
        expect(isValidJSON).toHaveBeenLastCalledWith(undefined);

        res = await post('foo-3/not-a-number', []);
        expect(res.status).toEqual(200);
        expect(isSession).toHaveBeenLastCalledWith('not-a-number');
        expect(isValidJSON).toHaveBeenLastCalledWith([]);

        res = await post('foo-4/not-a-number', {});
        expect(res.status).toEqual(200);
        expect(isSession).toHaveBeenLastCalledWith('not-a-number');
        expect(isValidJSON).toHaveBeenLastCalledWith(undefined);
    });

    test('endpoint with params returns params in response', async () => {
        const handler = jest.fn((request, response) => {
            response.end(JSON.stringify(request.params));
        });
        server.get('/foo/:id', [handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res = await fetch(`http://${address.address}:${address.port}/foo/123`);
        expect(res.status).toEqual(200);
        expect(await res.json()).toEqual({ id: '123' });
    });

    test('sending request body, parsing it as JSON using parseBodyJSON and returning it in response', async () => {
        const handler = jest.fn((request, response) => {
            response.end(JSON.stringify(request.body));
        });
        server.post('/foo', [parseBodyJSON, handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res = await fetch(`http://${address.address}:${address.port}/foo`, {
            method: 'POST',
            body: JSON.stringify({ foo: 'bar' }),
        });
        expect(res.status).toEqual(200);
        expect(await res.json()).toEqual({ foo: 'bar' });
    });

    test('sending request body, parsing it as text using parseBodyText and returning it in response', async () => {
        const handler = jest.fn((request, response) => {
            response.end(request.body);
        });
        server.post('/foo', [parseBodyText, handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res = await fetch(`http://${address.address}:${address.port}/foo`, {
            method: 'POST',
            body: 'foo',
        });
        expect(res.status).toEqual(200);
        expect(await res.text()).toEqual('foo');
    });

    test('query string as array', async () => {
        const handler = jest.fn((request, response) => {
            const { search } = parseRequestUrl(request.url);
            response.end(search);
        });
        server.post('/foo', [parseBodyText, handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res = await fetch(`http://${address.address}:${address.port}/foo?a=1&a=2&b=3`, {
            method: 'POST',
            body: 'foo',
        });
        expect(res.status).toEqual(200);
        expect(await res.text()).toEqual('?a=1&a=2&b=3');
    });

    test('should get query string as url when using encoded parameters', async () => {
        const handler = jest.fn((request, response) => {
            const { search } = parseRequestUrl(request.url);
            response.end(search);
        });
        server.post('/foo', [parseBodyText, handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res = await fetch(
            `http://${address.address}:${address.port}/foo?c=%2Fredirect%2Fdetail`,
            {
                method: 'POST',
                body: 'foo',
            },
        );
        expect(res.status).toEqual(200);
        expect(await res.text()).toEqual('?c=%2Fredirect%2Fdetail');
    });

    test('should not get query string as url when using invalid encoded parameters', async () => {
        const handler = jest.fn((request, response) => {
            const { search } = parseRequestUrl(request.url);
            response.end(search);
        });
        server.post('/foo', [parseBodyText, handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res = await fetch(`http://${address.address}:${address.port}/foo?c=%E0%A4%A`, {
            method: 'POST',
            body: 'foo',
        });
        expect(res.status).toEqual(403);
        expect(await res.text()).toEqual('');
    });

    test('query string sanitization', async () => {
        const handler = jest.fn((request, response) => {
            const { search } = parseRequestUrl(request.url);
            response.end(search);
        });
        server.post('/foo', [parseBodyText, handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res = await fetch(
            `http://${address.address}:${address.port}/foo?ok=meow&notok=javascript:alert(1)`,
            {
                method: 'POST',
                body: 'foo',
            },
        );
        expect(res.status).toEqual(403);
    });

    test('params segment sanitization', async () => {
        const handler = jest.fn((request, response) => {
            response.end(JSON.stringify(request.params));
        });
        server.post('/foo/:id', [parseBodyText, handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        const res = await fetch(
            `http://${address.address}:${address.port}/foo/javascript:alert(1)`,
            {
                method: 'POST',
                body: 'foo',
            },
        );
        expect(res.status).toEqual(403);
    });

    test('request target that cannot be parsed', async () => {
        await server.start();
        const address = server.getServerAddress();
        const res = await fetch(`http://${address.address}:${address.port}//[`);
        expect(res.status).toEqual(400);
    });

    test('request target starting with // is not routed', async () => {
        const handler = jest.fn((_request, response) => {
            response.end('ok');
        });
        server.get('/enumerate', [handler]);
        await server.start();
        const address = server.getServerAddress();
        const res = await fetch(`http://${address.address}:${address.port}//enumerate`);
        expect(res.status).toEqual(400);
        expect(handler).not.toHaveBeenCalled();
    });

    test('any registered route is active  by default and can be deactivated', async () => {
        const handler = jest.fn((_request, response) => {
            response.end('ok');
        });
        server.get('/foo', [handler]);
        server.get('/bar', [handler]);
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        let res = await fetch(`http://${address.address}:${address.port}/foo`);
        expect(res.status).toEqual(200);
        res = await fetch(`http://${address.address}:${address.port}/bar`);
        expect(res.status).toEqual(200);

        server.deactivateRoute('/foo');
        res = await fetch(`http://${address.address}:${address.port}/foo`);
        expect(res.status).toEqual(404);
        res = await fetch(`http://${address.address}:${address.port}/bar`);
        expect(res.status).toEqual(200);
    });

    describe('requireToken middleware', () => {
        const setup = async () => {
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });
            server.get('/foo', [server.requireToken(), handler]);
            server.deactivateRoute('/foo');
            await server.start();
            const address = server.getServerAddress();

            return { handler, base: `http://${address.address}:${address.port}` };
        };

        test('rejects request without token', async () => {
            const { handler, base } = await setup();
            const activated = server.activateRoute('/foo');
            expect(activated).toBeDefined();

            const res = await fetch(`${base}/foo`);
            expect(res.status).toEqual(404);
            expect(handler).not.toHaveBeenCalled();
        });

        test('rejects request with wrong token', async () => {
            const { handler, base } = await setup();
            server.activateRoute('/foo');

            const res = await fetch(`${base}/foo?token=not-the-real-one`);
            expect(res.status).toEqual(404);
            expect(handler).not.toHaveBeenCalled();
        });

        test('rejection response strips headers set by common middleware (stealth 404)', async () => {
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });
            // common middleware sets a Content-Type for every request, before the
            // per-route requireToken runs
            server.use([
                (request, response, next) => {
                    response.setHeader('Content-Type', 'text/html; charset=UTF-8');
                    response.setHeader('X-Content-Type-Options', 'nosniff');
                    next(request, response);
                },
            ]);
            server.get('/foo', [server.requireToken(), handler]);
            server.deactivateRoute('/foo');
            await server.start();
            const address = server.getServerAddress();
            const base = `http://${address.address}:${address.port}`;

            // route is activated, so common middleware runs, but the token is wrong →
            // the 404 must not carry the Content-Type header, otherwise a probe could
            // tell an activated route apart from an unregistered/inactive one
            server.activateRoute('/foo');
            const res = await fetch(`${base}/foo?token=wrong`);
            expect(res.status).toEqual(404);
            expect(handler).not.toHaveBeenCalled();

            // the whole header set must match the 404 of a never registered route,
            // not just the one header the common middleware happens to set today
            const unregistered = await fetch(`${base}/not-a-route`);
            expect(unregistered.status).toEqual(404);
            expect([...res.headers.keys()]).toEqual([...unregistered.headers.keys()]);
        });

        test('accepts valid token, then auto-deactivates after single use', async () => {
            const { handler, base } = await setup();
            const activated = server.activateRoute('/foo')!;

            const res1 = await fetch(`${base}/foo?token=${activated.token}`);
            expect(res1.status).toEqual(200);
            expect(handler).toHaveBeenCalledTimes(1);

            // same token replayed → 404 (consumed) AND route auto-closed
            const res2 = await fetch(`${base}/foo?token=${activated.token}`);
            expect(res2.status).toEqual(404);
            expect(handler).toHaveBeenCalledTimes(1);
        });

        test('two parallel activations issue distinct tokens, both work, route closes after both consumed', async () => {
            const { handler, base } = await setup();
            const a = server.activateRoute('/foo')!;
            const b = server.activateRoute('/foo')!;
            expect(a.token).not.toEqual(b.token);

            expect((await fetch(`${base}/foo?token=${a.token}`)).status).toEqual(200);
            // after first consume, route still active because b is live
            expect((await fetch(`${base}/foo?token=${b.token}`)).status).toEqual(200);
            // both consumed → 404
            expect((await fetch(`${base}/foo?token=${a.token}`)).status).toEqual(404);
            expect(handler).toHaveBeenCalledTimes(2);
        });

        test('expired token is rejected', async () => {
            server = new HttpServer<Events>({ logger: muteLogger, tokenTtlMs: 0 });
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });
            server.get('/foo', [server.requireToken(), handler]);
            server.deactivateRoute('/foo');
            await server.start();
            const address = server.getServerAddress();
            const activated = server.activateRoute('/foo')!;

            // wait one tick so token is past TTL
            await new Promise(r => setTimeout(r, 10));
            const res = await fetch(
                `http://${address.address}:${address.port}/foo?token=${activated.token}`,
            );
            expect(res.status).toEqual(404);
            expect(handler).not.toHaveBeenCalled();
        });

        test('per-activation ttlMs overrides the server-wide token lifetime', async () => {
            // server-wide TTL is already expired, so only the override can keep a token alive
            server = new HttpServer<Events>({ logger: muteLogger, tokenTtlMs: 0 });
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });
            server.get('/foo', [server.requireToken(), handler]);
            server.deactivateRoute('/foo');
            await server.start();
            const address = server.getServerAddress();
            const base = `http://${address.address}:${address.port}`;
            const longLived = server.activateRoute('/foo', { ttlMs: 24 * 60 * 60 * 1000 })!;

            await new Promise(r => setTimeout(r, 10));
            expect((await fetch(`${base}/foo?token=${longLived.token}`)).status).toEqual(200);
            expect(handler).toHaveBeenCalledTimes(1);
        });

        test('reads token from custom query param (state) for OAuth flows', async () => {
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });
            server.get('/oauth', [server.requireToken({ from: 'state' }), handler]);
            server.deactivateRoute('/oauth');
            await server.start();
            const address = server.getServerAddress();
            const activated = server.activateRoute('/oauth')!;
            const base = `http://${address.address}:${address.port}`;

            // ?token= should NOT work
            expect((await fetch(`${base}/oauth?token=${activated.token}`)).status).toEqual(404);
            // ?state= should
            expect((await fetch(`${base}/oauth?state=${activated.token}`)).status).toEqual(200);
            expect(handler).toHaveBeenCalledTimes(1);
        });

        test('accepts a valid token on a parameterized route', async () => {
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });
            server.get('/param/:id', [server.requireToken(), handler]);
            server.deactivateRoute('/param');
            await server.start();
            const address = server.getServerAddress();
            const base = `http://${address.address}:${address.port}`;
            const activated = server.activateRoute('/param')!;

            expect((await fetch(`${base}/param/42?token=${activated.token}`)).status).toEqual(200);
            expect(handler).toHaveBeenCalledTimes(1);
        });

        test('token issued for one method is not accepted by another method on the same pathname', async () => {
            const getHandler = jest.fn((_request, response) => {
                response.end('ok');
            });
            const deleteHandler = jest.fn((_request, response) => {
                response.end('ok');
            });
            server.get('/dual', [server.requireToken(), getHandler]);
            server.delete('/dual', [server.requireToken(), deleteHandler]);
            await server.start();
            const address = server.getServerAddress();
            const base = `http://${address.address}:${address.port}`;
            // the token is issued to the first registered /dual route, the GET one
            const activated = server.activateRoute('/dual')!;

            const deleted = await fetch(`${base}/dual?token=${activated.token}`, {
                method: 'DELETE',
            });
            expect(deleted.status).toEqual(404);
            expect(deleteHandler).not.toHaveBeenCalled();

            expect((await fetch(`${base}/dual?token=${activated.token}`)).status).toEqual(200);
            expect(getHandler).toHaveBeenCalledTimes(1);
        });

        test('calls onReject when the token is missing or wrong', async () => {
            const onReject = jest.fn();
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });
            server.get('/foo', [server.requireToken({ onReject }), handler]);
            server.deactivateRoute('/foo');
            await server.start();
            const address = server.getServerAddress();
            const base = `http://${address.address}:${address.port}`;
            const activated = server.activateRoute('/foo')!;

            expect((await fetch(`${base}/foo`)).status).toEqual(404);
            expect((await fetch(`${base}/foo?token=wrong`)).status).toEqual(404);
            expect(onReject).toHaveBeenCalledTimes(2);

            // a valid token goes to the handler, not to onReject
            expect((await fetch(`${base}/foo?token=${activated.token}`)).status).toEqual(200);
            expect(handler).toHaveBeenCalledTimes(1);
            expect(onReject).toHaveBeenCalledTimes(2);
        });

        test('deactivateRoute clears all live tokens', async () => {
            const { handler, base } = await setup();
            const activated = server.activateRoute('/foo')!;

            server.deactivateRoute('/foo');
            const res = await fetch(`${base}/foo?token=${activated.token}`);
            expect(res.status).toEqual(404);
            expect(handler).not.toHaveBeenCalled();
        });
    });

    test('port negotiation, first available port is occupied, second is free', async () => {
        const freePorts = await getFreePort(2);
        const freePort1 = freePorts[0] ?? 0;
        const freePort2 = freePorts[1] ?? 0;
        // start server using 'ports' array. first port is empty and will be used
        server = new HttpServer<Events>({ logger: muteLogger, port: freePort1 });
        await server.start();
        expect(server.getServerAddress()).toMatchObject({
            port: freePort1,
        });

        const server2 = new HttpServer<Events>({
            logger: muteLogger,
            ports: [freePort1, freePort2],
        });

        await server2.start();
        expect(server2.getServerAddress()).toMatchObject({
            port: freePort2,
        });

        await Promise.all([server.stop(), server2.stop()]);
    });

    test('port negotiation - it is possible to start and stop server multiple times', async () => {
        const freePorts2 = await getFreePort(1);
        const freePort1 = freePorts2[0] ?? 0;

        server = new HttpServer<Events>({ logger: muteLogger, ports: [freePort1] });
        await server.start();
        expect(server.getServerAddress()).toMatchObject({
            port: freePort1,
        });

        await server.stop();
        await server.start();
        expect(server.getServerAddress()).toMatchObject({
            port: freePort1,
        });

        await server.stop();
    });

    // Previously this test pinned the leak (see #27981): `HttpServer.stop()` did not
    // remove the 'connection'/'error' listeners that `start()` attached to the underlying
    // `http.Server`, only the TypedEmitter wrapper ones. The fix removes them surgically
    // (`server.off(event, handler)`) so Node's built-in `connectionListener` — attached
    // once by `http.createServer` and responsible for HTTP parsing — is preserved across
    // start/stop cycles. Two cycles cover both halves: cleanup after stop() and
    // non-accumulation across the next start().
    test('repeated start()/stop() does not leak connection/error listeners on the underlying http.Server', async () => {
        const underlyingServer = server.server;
        const connectionBaseline = underlyingServer.listenerCount('connection');

        await server.start();
        expect(underlyingServer.listenerCount('connection')).toBe(connectionBaseline + 1);
        expect(underlyingServer.listenerCount('error')).toBe(1);

        await server.stop();
        expect(underlyingServer.listenerCount('connection')).toBe(connectionBaseline);
        expect(underlyingServer.listenerCount('error')).toBe(0);

        await server.start();
        expect(underlyingServer.listenerCount('connection')).toBe(connectionBaseline + 1);
        expect(underlyingServer.listenerCount('error')).toBe(1);

        await server.stop();
        expect(underlyingServer.listenerCount('connection')).toBe(connectionBaseline);
        expect(underlyingServer.listenerCount('error')).toBe(0);
    });

    // Regression for an earlier iteration of the fix that called
    // `this.server.removeAllListeners('connection')` in stop(). That wiped out Node's
    // built-in `connectionListener` (the one `http.createServer` attaches), so the next
    // start() accepted TCP connections without ever parsing them as HTTP and clients
    // got `socket hang up`. The surgical `.off(event, storedHandler)` cleanup leaves
    // Node's parser listener intact across cycles.
    test('HTTP requests still work after a stop()/start() cycle', async () => {
        server.get('/ping', [
            (_request, response) => {
                response.end('pong');
            },
        ]);

        await server.start();
        const firstAddr = server.getServerAddress();
        const firstRes = await fetch(`http://${firstAddr.address}:${firstAddr.port}/ping`);
        expect(firstRes.status).toBe(200);
        expect(await firstRes.text()).toBe('pong');

        await server.stop();
        await server.start();
        const secondAddr = server.getServerAddress();
        const secondRes = await fetch(`http://${secondAddr.address}:${secondAddr.port}/ping`);
        expect(secondRes.status).toBe(200);
        expect(await secondRes.text()).toBe('pong');
    });

    test('port negotiation - even when started using random port, the resulting port is stored for future use', async () => {
        server = new HttpServer<Events>({ logger: muteLogger, ports: [0] });
        await server.start();
        const address = server.getServerAddress();
        expect(address).toBeDefined();
        expect(address.port).toBeGreaterThan(0);

        // stop and start again, the port should be the same
        await server.stop();
        await server.start();
        const newAddress = server.getServerAddress();
        expect(newAddress.port).toEqual(address.port);
    });

    test('port negotiation - restart tries the ports from the first one again', async () => {
        const [freePort1 = 0, freePort2 = 0] = await getFreePort(2);

        server = new HttpServer<Events>({ logger: muteLogger, ports: [freePort1, freePort2] });
        await server.start();
        expect(server.getServerAddress()).toMatchObject({ port: freePort1 });

        await server.stop();
        await server.start();
        expect(server.getServerAddress()).toMatchObject({ port: freePort1 });
    });

    // Regression for #28825: a restart onto an occupied port must not loop.
    test('port negotiation - restart falls back to the next port while the first one is occupied', async () => {
        const [freePort1 = 0, freePort2 = 0] = await getFreePort(2);

        server = new HttpServer<Events>({ logger: muteLogger, ports: [freePort1, freePort2] });
        await server.start();
        await server.stop();

        const blocker = new HttpServer<Events>({ logger: muteLogger, port: freePort1 });
        await blocker.start();
        try {
            const result = await server.start();
            expect(result).toMatchObject({ success: true, payload: { port: freePort2 } });
        } finally {
            await blocker.stop();
        }

        await server.stop();
        await server.start();
        expect(server.getServerAddress()).toMatchObject({ port: freePort1 });
    });

    test('port negotiation - restart resolves with an error when all ports are occupied', async () => {
        const [freePort1 = 0, freePort2 = 0] = await getFreePort(2);

        server = new HttpServer<Events>({ logger: muteLogger, ports: [freePort1, freePort2] });
        await server.start();
        await server.stop();

        const blockers = [freePort1, freePort2].map(
            port => new HttpServer<Events>({ logger: muteLogger, port }),
        );
        await Promise.all(blockers.map(blocker => blocker.start()));
        try {
            const result = await server.start();
            expect(result).toMatchObject({ success: false, error: 'port already in use' });
        } finally {
            await Promise.all(blockers.map(blocker => blocker.stop()));
        }
    });

    // The 'other error' branch used to return instead of resolve(), so start() hung.
    test('start() resolves with "other error" on a non-port server error', async () => {
        const underlying = (server as any).server;
        // Emit a non-port error (neither EADDRINUSE nor EACCES) while start() is pending.
        jest.spyOn(underlying, 'listen').mockImplementation(() => {
            const error = Object.assign(new Error('synthetic'), { code: 'EOTHER' });
            underlying.emit('error', error);

            return underlying;
        });

        await expect(server.start()).resolves.toEqual({
            success: false,
            error: 'other error',
            message: 'Start error code: EOTHER',
        });
    });

    // The port-fallback retry must settle the original start() promise.
    test('start() resolves via the port-fallback retry when the first port is occupied', async () => {
        const [freePort1, freePort2] = await getFreePort(2);

        const blocker = new HttpServer<Events>({ logger: muteLogger, port: freePort1 ?? 0 });
        await blocker.start();

        server = new HttpServer<Events>({
            logger: muteLogger,
            ports: [freePort1 ?? 0, freePort2 ?? 0],
        });

        const result = await server.start();
        expect(result).toMatchObject({ success: true });
        expect(server.getServerAddress()).toMatchObject({ port: freePort2 });

        await blocker.stop();
    });

    // Consumers await start() without try/catch, so exhausted fallbacks must resolve, not reject.
    test('start() resolves (never rejects) when every fallback port is occupied', async () => {
        const [freePort1, freePort2] = await getFreePort(2);

        const blocker1 = new HttpServer<Events>({ logger: muteLogger, port: freePort1 ?? 0 });
        const blocker2 = new HttpServer<Events>({ logger: muteLogger, port: freePort2 ?? 0 });
        await blocker1.start();
        await blocker2.start();

        server = new HttpServer<Events>({
            logger: muteLogger,
            ports: [freePort1 ?? 0, freePort2 ?? 0],
        });

        const result = await server.start();
        expect(result).toMatchObject({ success: false });

        await Promise.all([blocker1.stop(), blocker2.stop()]);
    });

    describe('route matching logic (express.js-like)', () => {
        test('unregistered route does not match any registered route', async () => {
            const handler1 = jest.fn((_request, response) => {
                response.end('enumerate');
            });
            const handler2 = jest.fn((_request, response) => {
                response.end('listen');
            });

            server.post('/enumerate', [handler1]);
            server.post('/listen', [handler2]);

            await server.start();
            const { address, port } = server.getServerAddress();

            // Request to unregistered route /abort/1 should NOT match /enumerate or /listen
            const res = await fetch(`http://${address}:${port}/abort/1`, {
                method: 'POST',
            });

            expect(res.status).toEqual(404);
            expect(handler1).not.toHaveBeenCalled();
            expect(handler2).not.toHaveBeenCalled();
        });

        test('route with params does not match request with extra segments', async () => {
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });

            // Route expects exactly /acquire/:path/:previous (4 segments total)
            server.post('/acquire/:path/:previous', [handler]);

            await server.start();
            const { address, port } = server.getServerAddress();

            // Request with 5 segments should NOT match
            const res = await fetch(`http://${address}:${port}/acquire/1/2/extra`, {
                method: 'POST',
            });

            expect(res.status).toEqual(404);
            expect(handler).not.toHaveBeenCalled();
        });

        test('route with params does not match request with missing segments', async () => {
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });

            // Route expects exactly /acquire/:path/:previous (4 segments total)
            server.post('/acquire/:path/:previous', [handler]);

            await server.start();
            const { address, port } = server.getServerAddress();

            // Request with 3 segments (missing :previous) should NOT match
            const res = await fetch(`http://${address}:${port}/acquire/1`, {
                method: 'POST',
            });

            expect(res.status).toEqual(404);
            expect(handler).not.toHaveBeenCalled();
        });

        test('route with params matches request with exact segments', async () => {
            const handler = jest.fn((request, response) => {
                response.end(JSON.stringify(request.params));
            });

            server.post('/acquire/:path/:previous', [handler]);

            await server.start();
            const { address, port } = server.getServerAddress();

            // Request with exactly 4 segments should match
            const res = await fetch(`http://${address}:${port}/acquire/1/2`, {
                method: 'POST',
            });

            expect(res.status).toEqual(200);
            expect(handler).toHaveBeenCalledWith(
                expect.objectContaining({
                    params: { path: '1', previous: '2' },
                }),
                expect.anything(),
                expect.anything(),
                expect.anything(),
            );
        });

        test('single param route matches correctly', async () => {
            const handler = jest.fn((request, response) => {
                response.end(JSON.stringify(request.params));
            });

            server.post('/release/:session', [handler]);

            await server.start();
            const { address, port } = server.getServerAddress();

            // Request with exactly 3 segments should match
            const res = await fetch(`http://${address}:${port}/release/123`, {
                method: 'POST',
            });

            expect(res.status).toEqual(200);
            expect(handler).toHaveBeenCalledWith(
                expect.objectContaining({
                    params: { session: '123' },
                }),
                expect.anything(),
                expect.anything(),
                expect.anything(),
            );
        });

        test('exact route takes precedence over parameterized route', async () => {
            const paramHandler = jest.fn((_request, response) => {
                response.end('param');
            });
            const exactHandler = jest.fn((_request, response) => {
                response.end('exact');
            });

            server.post('/user/:id', [paramHandler]);
            server.post('/user/me', [exactHandler]);

            await server.start();
            const { address, port } = server.getServerAddress();

            const res = await fetch(`http://${address}:${port}/user/me`, {
                method: 'POST',
            });

            expect(res.status).toEqual(200);
            await expect(res.text()).resolves.toEqual('exact');
            expect(exactHandler).toHaveBeenCalled();
            expect(paramHandler).not.toHaveBeenCalled();
        });

        test('more specific route takes precedence over less specific route', async () => {
            const lessSpecificHandler = jest.fn((_request, response) => {
                response.end('less');
            });
            const moreSpecificHandler = jest.fn((_request, response) => {
                response.end('more');
            });

            // /a/:b has 1 fixed segment, 1 param
            server.post('/a/:b', [lessSpecificHandler]);
            // /a/x/:c has 2 fixed segments, 1 param (more specific)
            server.post('/a/x/:c', [moreSpecificHandler]);

            await server.start();
            const { address, port } = server.getServerAddress();

            const res = await fetch(`http://${address}:${port}/a/x/y`, {
                method: 'POST',
            });

            expect(res.status).toEqual(200);
            await expect(res.text()).resolves.toEqual('more');
            expect(moreSpecificHandler).toHaveBeenCalled();
            expect(lessSpecificHandler).not.toHaveBeenCalled();
        });

        test('method mismatch does not match route', async () => {
            const getHandler = jest.fn((_request, response) => {
                response.end('get');
            });
            const postHandler = jest.fn((_request, response) => {
                response.end('post');
            });

            server.get('/foo', [getHandler]);
            server.post('/foo', [postHandler]);

            await server.start();
            const { address, port } = server.getServerAddress();

            // Request with PUT method should not match either route
            const res = await fetch(`http://${address}:${port}/foo`, {
                method: 'PUT',
            });

            expect(res.status).toEqual(404);
            expect(getHandler).not.toHaveBeenCalled();
            expect(postHandler).not.toHaveBeenCalled();
        });

        test('deeply nested parameterized route matches correctly', async () => {
            const handler = jest.fn((request, response) => {
                response.end(JSON.stringify(request.params));
            });

            server.post('/call/:session', [handler]);

            await server.start();
            const { address, port } = server.getServerAddress();

            const res = await fetch(`http://${address}:${port}/call/abc123`, {
                method: 'POST',
            });

            expect(res.status).toEqual(200);
            expect(handler).toHaveBeenCalledWith(
                expect.objectContaining({
                    params: { session: 'abc123' },
                }),
                expect.anything(),
                expect.anything(),
                expect.anything(),
            );
        });

        test('routes with similar prefixes do not cross-match', async () => {
            const enumerateHandler = jest.fn((_request, response) => {
                response.end('enumerate');
            });
            const acquireHandler = jest.fn((_request, response) => {
                response.end('acquire');
            });

            server.post('/enumerate', [enumerateHandler]);
            server.post('/acquire/:path/:previous', [acquireHandler]);

            await server.start();
            const { address, port } = server.getServerAddress();

            // /enumerate/1 should not match /acquire/:path/:previous
            const res = await fetch(`http://${address}:${port}/enumerate/1`, {
                method: 'POST',
            });

            expect(res.status).toEqual(404);
            expect(enumerateHandler).not.toHaveBeenCalled();
            expect(acquireHandler).not.toHaveBeenCalled();
        });

        test('root route does not match non-root paths', async () => {
            const rootHandler = jest.fn((_request, response) => {
                response.end('root');
            });
            const enumerateHandler = jest.fn((_request, response) => {
                response.end('enumerate');
            });

            // Register both root and specific route
            server.post('/', [rootHandler]);
            server.post('/enumerate', [enumerateHandler]);

            await server.start();
            const { address, port } = server.getServerAddress();

            // Request to /enumerate should match /enumerate route, not /
            const res1 = await fetch(`http://${address}:${port}/enumerate`, {
                method: 'POST',
            });
            expect(res1.status).toEqual(200);
            await expect(res1.text()).resolves.toEqual('enumerate');
            expect(enumerateHandler).toHaveBeenCalled();
            expect(rootHandler).not.toHaveBeenCalled();

            // Request to /xyz should return 404, not match root /
            const res2 = await fetch(`http://${address}:${port}/xyz`, {
                method: 'POST',
            });
            expect(res2.status).toEqual(404);
            expect(rootHandler).not.toHaveBeenCalled();

            // Only explicit request to / should match root
            const res3 = await fetch(`http://${address}:${port}/`, {
                method: 'POST',
            });
            expect(res3.status).toEqual(200);
            await expect(res3.text()).resolves.toEqual('root');
            expect(rootHandler).toHaveBeenCalled();
        });
    });

    describe('DELETE route', () => {
        test('DELETE route matches DELETE requests', async () => {
            const handler = jest.fn((_request, response) => {
                response.end('deleted');
            });

            server.delete('/resource', [handler]);
            await server.start();
            const { address, port } = server.getServerAddress();

            const res = await fetch(`http://${address}:${port}/resource`, {
                method: 'DELETE',
            });

            expect(res.status).toEqual(200);
            await expect(res.text()).resolves.toEqual('deleted');
            expect(handler).toHaveBeenCalled();
        });

        test('DELETE route does not match GET, POST, or PUT', async () => {
            const handler = jest.fn((_request, response) => {
                response.end('deleted');
            });

            server.delete('/resource', [handler]);
            await server.start();
            const { address, port } = server.getServerAddress();

            for (const method of ['GET', 'POST', 'PUT']) {
                const res = await fetch(`http://${address}:${port}/resource`, { method });
                expect(res.status).toEqual(404);
            }
            expect(handler).not.toHaveBeenCalled();
        });
    });

    describe('parseBodyJSONWithLimit', () => {
        test('rejects body larger than limit with 413', async () => {
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });

            server.post('/upload', [parseBodyJSONWithLimit(100), handler]);
            await server.start();
            const { address, port } = server.getServerAddress();

            const res = await fetch(`http://${address}:${port}/upload`, {
                method: 'POST',
                body: JSON.stringify({ data: 'x'.repeat(200) }),
                headers: { 'Content-Type': 'application/json' },
            });

            expect(res.status).toEqual(413);
            const body = await res.json();
            expect(body.error).toContain('Payload too large');
            expect(handler).not.toHaveBeenCalled();
        });

        test('rejects invalid JSON with 400', async () => {
            const handler = jest.fn((_request, response) => {
                response.end('ok');
            });

            server.post('/upload', [parseBodyJSONWithLimit(1024), handler]);
            await server.start();
            const { address, port } = server.getServerAddress();

            const res = await fetch(`http://${address}:${port}/upload`, {
                method: 'POST',
                body: '{invalid json!!!',
                headers: { 'Content-Type': 'application/json' },
            });

            expect(res.status).toEqual(400);
            const body = await res.json();
            expect(body.error).toContain('Invalid json body');
            expect(handler).not.toHaveBeenCalled();
        });

        test('parses valid JSON within limit', async () => {
            const handler = jest.fn((request, response) => {
                response.end(JSON.stringify(request.body));
            });

            server.post('/upload', [parseBodyJSONWithLimit(1024), handler]);
            await server.start();
            const { address, port } = server.getServerAddress();

            const res = await fetch(`http://${address}:${port}/upload`, {
                method: 'POST',
                body: JSON.stringify({ foo: 'bar' }),
                headers: { 'Content-Type': 'application/json' },
            });

            expect(res.status).toEqual(200);
            expect(await res.json()).toEqual({ foo: 'bar' });
        });

        test('treats empty body as empty object', async () => {
            const handler = jest.fn((request, response) => {
                response.end(JSON.stringify(request.body));
            });

            server.post('/upload', [parseBodyJSONWithLimit(1024), handler]);
            await server.start();
            const { address, port } = server.getServerAddress();

            const res = await fetch(`http://${address}:${port}/upload`, {
                method: 'POST',
            });

            expect(res.status).toEqual(200);
            expect(await res.json()).toEqual({});
        });
    });
});

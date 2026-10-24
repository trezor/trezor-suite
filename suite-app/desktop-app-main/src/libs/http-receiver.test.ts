import { fixtures } from './__fixtures__/http';
import { createHttpReceiver } from './http-receiver';
import { Logger } from './logger';

const logger = new Logger('mute');

describe('http receiver', () => {
    it('start should emit started event', async () => {
        const receiver = createHttpReceiver({ logger, port: 0 });

        const spy = jest.spyOn(receiver, 'emit');
        const startResult = await receiver.start();
        expect(startResult.success).toBe(true);
        if (startResult.success) {
            expect(spy).toHaveBeenCalledWith('server/listening', {
                port: startResult.payload.port,
                address: '127.0.0.1',
                family: 'IPv4',
            });
        }
        await receiver.stop();
    });

    const cases = fixtures.map(fixture => ({
        ...fixture,
        referer: fixture.headers?.referer ?? 'none',
    }));

    it.each(cases)('$method: $path (referer: $referer)', async fixture => {
        const { method, path, search, headers, result } = fixture;
        const receiver = createHttpReceiver({ logger, port: 0 });
        const spy = jest.spyOn(receiver, 'emit');

        try {
            const startResult = await receiver.start();
            if (!startResult.success) {
                throw new Error(`Server failed to start: ${startResult.message}`);
            }

            const address = receiver.getServerAddress();
            if (!address) return; // ts-stuff
            const url = `http://${address.address}:${address.port}${path}${search}`;

            receiver.activateRoute(path);
            expect(spy).toHaveBeenLastCalledWith('server/listening', {
                port: startResult.payload.port,
                address: '127.0.0.1',
                family: 'IPv4',
            });

            const response = await fetch(url, {
                method,
                headers,
                signal: AbortSignal.timeout(2000),
            });

            if (result.emit) {
                expect(spy).toHaveBeenLastCalledWith(...result.emit);
            }
            if (result.notEmit) {
                expect(spy).not.toHaveBeenCalledWith(result.notEmit, expect.anything());
            }

            expect(response.status).toEqual(result.response.status);
        } finally {
            await receiver.stop();
        }
    });

    it('buy-post does not forward the receiver token to the partner form', async () => {
        const receiver = createHttpReceiver({ logger, port: 0 });
        try {
            const startResult = await receiver.start();
            if (!startResult.success) throw new Error('start failed');
            const address = receiver.getServerAddress();

            const activated = receiver.activateRoute('/buy-post');
            expect(activated).toBeDefined();

            const action = 'https://partner.example/pay';
            const url =
                `http://${address.address}:${address.port}/buy-post` +
                `?a=${encodeURIComponent(action)}&amount=42&token=${activated!.token}`;
            const res = await fetch(url);
            const body = await res.text();

            expect(res.status).toEqual(200);
            // partner fields are forwarded as hidden inputs...
            expect(body).toContain('name="amount"');
            // ...but the receiver-internal token must never leak to the partner
            expect(body).not.toContain('name="token"');
            expect(body).not.toContain(activated!.token);
        } finally {
            await receiver.stop();
        }
    });

    it('buy-post forwards a partner field named token appended after the receiver one', async () => {
        const receiver = createHttpReceiver({ logger, port: 0 });
        try {
            const startResult = await receiver.start();
            if (!startResult.success) throw new Error('start failed');
            const address = receiver.getServerAddress();

            const activated = receiver.activateRoute('/buy-post');
            expect(activated).toBeDefined();

            // Suite appends the partner fields after its own `token` and `a`
            const action = 'https://partner.example/pay';
            const url =
                `http://${address.address}:${address.port}/buy-post` +
                `?token=${activated!.token}&a=${encodeURIComponent(action)}` +
                `&token=partner-session-123&amount=42`;
            const res = await fetch(url);
            const body = await res.text();

            expect(res.status).toEqual(200);
            expect(body).toContain('name="amount"');
            // the partner's own `token` field survives...
            expect(body).toContain('value="partner-session-123"');
            // ...while the receiver's single-use token never reaches the partner
            expect(body).not.toContain(activated!.token);
        } finally {
            await receiver.stop();
        }
    });
});

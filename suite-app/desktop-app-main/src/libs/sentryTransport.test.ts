import type { ElectronMainOptions, makeElectronTransport } from '@sentry/electron/main';

import { redactUserPathTransport } from './sentryTransport';

type Transport = ReturnType<NonNullable<ElectronMainOptions['transport']>>;
type Envelope = Parameters<Transport['send']>[0];
type NetTransportOptions = Parameters<typeof makeElectronTransport>[0];

const SENT_AT = '2026-11-30T00:00:00.000Z';

const createTransport = (homePath: string) => {
    const options: NetTransportOptions = {
        url: 'https://sentry.example/api/1/envelope/',
        recordDroppedEvent: jest.fn(),
    };
    const inner = {
        send: jest.fn((_envelope: Envelope) => Promise.resolve({ statusCode: 200 })),
        flush: jest.fn((_timeout?: number) => Promise.resolve(true)),
    };
    const makeInner = jest.fn((_options: NetTransportOptions) => inner);
    const transport = redactUserPathTransport(makeInner, homePath)(options);

    return { transport, inner, makeInner, options };
};

// The envelope is redacted in place, so the event shows what was sent.
const sendMessage = async (homePath: string, message: string) => {
    const { transport, inner } = createTransport(homePath);
    const event = { message };
    const envelope: Envelope = [{ event_id: '1', sent_at: SENT_AT }, [[{ type: 'event' }, event]]];

    await transport.send(envelope);
    expect(inner.send).toHaveBeenCalledWith(envelope);

    return event.message;
};

describe('redactUserPathTransport', () => {
    const WINDOWS_HOME = 'C:\\Users\\Jiří Novák';

    it.each([
        [
            'as is',
            'C:\\Users\\Jiří Novák\\AppData\\Local\\x.log',
            'C:\\Users\\[*]\\AppData\\Local\\x.log',
        ],
        [
            'in a file URL',
            'file:///C:/Users/Jiří Novák/AppData/x.js',
            'file:///C:/Users/[*]/AppData/x.js',
        ],
        [
            'percent-encoded',
            'file:///C:/Users/Ji%C5%99%C3%AD%20Nov%C3%A1k/AppData/x.js',
            'file:///C:/Users/[*]/AppData/x.js',
        ],
        ['in other case', 'c:\\users\\jiří novák\\x.log', 'c:\\users\\[*]\\x.log'],
        ['at the end', 'cwd C:\\Users\\Jiří Novák', 'cwd C:\\Users\\[*]'],
    ])('redacts the Windows home %s', async (_, message, expected) => {
        expect(await sendMessage(WINDOWS_HOME, message)).toBe(expected);
    });

    it.each([
        ['D:\\Profiles\\jnovak', 'D:\\Profiles\\jnovak\\x.log', 'D:\\Profiles\\[*]\\x.log'],
        ['D:\\Profiles\\jnovak', '/D:/Profiles/jnovak/x.js', '/D:/Profiles/[*]/x.js'],
        ['/home/jnovak', '/home/jnovak/.config/x', '/home/[*]/.config/x'],
        ['/home/jnovak/', 'file:///home/jnovak/x.js', 'file:///home/[*]/x.js'],
    ])('redacts the home %s outside a Users directory', async (homePath, message, expected) => {
        expect(await sendMessage(homePath, message)).toBe(expected);
    });

    it('leaves a longer name that starts with the username', async () => {
        expect(await sendMessage('/home/jnovak', '/home/jnovakova/x /home/jnovak.old/x')).toBe(
            '/home/jnovakova/x /home/jnovak.old/x',
        );
    });

    it('redacts other paths in a Users directory, but not twice', async () => {
        expect(
            await sendMessage(
                '/home/jnovak',
                'C:\\Users\\JNOVAK~1\\Temp /Users/someone/x /Users/[*]/y',
            ),
        ).toBe('C:\\Users\\[*]\\Temp /Users/[*]/x /Users/[*]/y');
    });

    it('keeps text that only looks like the start of a path', async () => {
        expect(await sendMessage('/home/jnovak', 'C:\\Users\nfoo\t"quoted"')).toBe(
            'C:\\Users\nfoo\t"quoted"',
        );
    });

    it('changes nothing for a home at the root', async () => {
        expect(await sendMessage('/', '/usr/lib/x.so')).toBe('/usr/lib/x.so');
        expect(await sendMessage('C:\\', 'C:\\Program Files\\x.dll')).toBe(
            'C:\\Program Files\\x.dll',
        );
    });

    it('redacts headers, keys, values and text attachments, and keeps binary data and dates', async () => {
        const { transport } = createTransport('/home/jnovak');
        const extra: Record<string, unknown> = {
            '/home/jnovak/data': ['/home/jnovak/a', 1],
            since: new Date(0),
        };
        extra.self = extra;
        const textAttachment = new TextEncoder().encode('read /home/jnovak/log.txt');
        const minidump = Buffer.from([0x4d, 0x44, 0x4d, 0x50, 0, ...Buffer.from('/home/jnovak')]);
        const envelope: Envelope = [
            {
                event_id: '1',
                sent_at: SENT_AT,
                trace: {
                    trace_id: '1',
                    public_key: 'key',
                    transaction: '/home/jnovak/app/index.html',
                },
            },
            [
                [{ type: 'event' }, { message: 'at /home/jnovak/x.js', extra }],
                [
                    {
                        type: 'attachment',
                        length: textAttachment.length,
                        filename: '/home/jnovak/a.log',
                    },
                    textAttachment,
                ],
                [{ type: 'attachment', length: 23, filename: 'b.log' }, 'read /home/jnovak/b.log'],
                [{ type: 'attachment', length: minidump.length, filename: 'c.dmp' }, minidump],
            ],
        ];

        await transport.send(envelope);

        const [headers, [event, text, string, binary]] = envelope;
        expect(headers.trace?.transaction).toBe('/home/[*]/app/index.html');
        expect(event?.[1]).toEqual({
            message: 'at /home/[*]/x.js',
            extra: { '/home/[*]/data': ['/home/[*]/a', 1], since: new Date(0), self: extra },
        });
        expect(extra.since).toBeInstanceOf(Date);
        const redactedText = new TextEncoder().encode('read /home/[*]/log.txt');
        expect(text).toEqual([
            { type: 'attachment', length: redactedText.length, filename: '/home/[*]/a.log' },
            redactedText,
        ]);
        expect(string).toEqual([
            { type: 'attachment', length: 20, filename: 'b.log' },
            'read /home/[*]/b.log',
        ]);
        expect(binary?.[1]).toBe(minidump);
        expect(binary?.[0]).toEqual({
            type: 'attachment',
            length: minidump.length,
            filename: 'c.dmp',
        });
    });

    it('redacts span attributes', async () => {
        const { transport } = createTransport('/home/jnovak');
        const data = { 'sentry.segment.name': '/home/jnovak/app/index.html' };
        const envelope: Envelope = [
            { sent_at: SENT_AT },
            [[{ type: 'span' }, { span_id: '1', trace_id: '1', start_timestamp: 0, data }]],
        ];

        await transport.send(envelope);

        expect(data).toEqual({ 'sentry.segment.name': '/home/[*]/app/index.html' });
    });

    it("doesn't send an envelope it can't redact, and records it as dropped", async () => {
        const { transport, inner, options } = createTransport('/home/jnovak');
        const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});

        await expect(
            transport.send([
                { event_id: '1', sent_at: SENT_AT },
                [[{ type: 'event' }, Object.freeze({ message: '/home/jnovak/x' })]],
            ]),
        ).resolves.toEqual({});

        expect(inner.send).not.toHaveBeenCalled();
        expect(options.recordDroppedEvent).toHaveBeenCalledWith('internal_sdk_error', 'error');
        expect(warn).toHaveBeenCalledTimes(1);
        warn.mockRestore();
    });

    it('sends a read-only payload with nothing to redact', async () => {
        const { transport, inner } = createTransport('/home/jnovak');

        await transport.send([
            { event_id: '1', sent_at: SENT_AT },
            [[{ type: 'event' }, Object.freeze({ message: 'nothing here' })]],
        ]);

        expect(inner.send).toHaveBeenCalledTimes(1);
    });

    it('creates the wrapped transport with the same options and flushes it', async () => {
        const { transport, inner, makeInner, options } = createTransport('/home/jnovak');

        await expect(transport.flush(1000)).resolves.toBe(true);
        expect(makeInner).toHaveBeenCalledWith(options);
        expect(inner.flush).toHaveBeenCalledWith(1000);
    });
});

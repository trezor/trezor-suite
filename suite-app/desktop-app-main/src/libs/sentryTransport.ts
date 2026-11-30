import type { ElectronMainOptions } from '@sentry/electron/main';
import os from 'os';

import { startOfUserPathRegex, unique } from '@trezor/utils';

type TransportFactory = NonNullable<ElectronMainOptions['transport']>;
type Transport = ReturnType<TransportFactory>;
type Envelope = Parameters<Transport['send']>[0];
type RecordDroppedEvent = Parameters<TransportFactory>[0]['recordDroppedEvent'];
type DataCategory = Parameters<RecordDroppedEvent>[1];

const REDACTED = '[*]';

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder('utf-8', { fatal: true });

// The SDK's data category per envelope item type (`envelopeItemTypeToDataCategory` in @sentry/core).
const ITEM_DATA_CATEGORIES: Record<string, DataCategory> = {
    event: 'error',
    transaction: 'transaction',
    span: 'span',
    attachment: 'attachment',
    session: 'session',
    sessions: 'session',
    profile: 'profile',
    profile_chunk: 'profile',
    client_report: 'internal',
    log: 'log_item',
    feedback: 'feedback',
    check_in: 'monitor',
};

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
    if (typeof value !== 'object' || value === null) return false;
    const prototype = Object.getPrototypeOf(value);

    return prototype === Object.prototype || prototype === null;
};

/**
 * Redacts the username in the home directory, in every form it takes in what Sentry receives: as is, with forward
 * slashes and percent-encoded (as in a file URL). It matches only up to the end of the username, so `/root` doesn't
 * match `/rootfs`.
 */
const createHomePathRedactor = (homePath: string) => {
    const home = homePath.replace(/[/\\]+$/, '');
    const username = home.split(/[/\\]/).at(-1);
    // A home at the root of a drive or of the file system has no username in it.
    if (!username || /^[a-z]:$/i.test(username)) return (text: string) => text;

    const withForwardSlashes = home.replaceAll('\\', '/');
    const patterns = unique([home, withForwardSlashes, encodeURI(withForwardSlashes)]).map(
        form => new RegExp(`${escapeRegExp(form)}(?![\\p{L}\\p{N}._-])`, 'giu'),
    );
    // Keeps the matched text as it is (Windows paths can come in any case), only without the username.
    const redactMatch = (match: string) => match.replace(/[^/\\]+$/, REDACTED);

    return (text: string) =>
        patterns.reduce((result, pattern) => result.replace(pattern, redactMatch), text);
};

// Same as `redactUserPathFromString`, but it leaves an already redacted path as it is.
const redactUsersPath = (text: string) =>
    text.replace(startOfUserPathRegex, (match, prefix: string, name: string) =>
        name ? `${prefix}${REDACTED}` : match,
    );

/**
 * Redacts every string in plain objects and arrays, object keys included, in place. Other objects (dates) are left
 * for the SDK to serialize, and a value seen before isn't walked again, so a cycle ends.
 */
const redactStrings = (value: unknown, redact: (text: string) => string, seen: WeakSet<object>) => {
    if (typeof value !== 'object' || value === null || seen.has(value)) return;
    seen.add(value);

    if (Array.isArray(value)) {
        const array: unknown[] = value;
        array.forEach((item, index) => {
            if (typeof item === 'string') {
                const redactedItem = redact(item);
                if (redactedItem !== item) array[index] = redactedItem;
            } else {
                redactStrings(item, redact, seen);
            }
        });
    } else if (isPlainObject(value)) {
        Object.entries(value).forEach(([key, item]) => {
            const redactedKey = redact(key);
            const redactedItem = typeof item === 'string' ? redact(item) : item;
            if (redactedKey !== key) {
                Reflect.deleteProperty(value, key);
                value[redactedKey] = redactedItem;
            } else if (redactedItem !== item) {
                value[key] = redactedItem;
            }
            redactStrings(item, redact, seen);
        });
    }
};

// Text (a log, JSON) is valid UTF-8 without NUL bytes; anything else (a minidump, an image) is binary.
const decodeText = (bytes: Uint8Array) => {
    try {
        const text = textDecoder.decode(bytes);

        return text.includes('\0') ? undefined : text;
    } catch {
        return undefined;
    }
};

// The redacted payload, or undefined when it isn't text or has nothing to redact.
const redactTextPayload = (payload: string | Uint8Array, redact: (text: string) => string) => {
    const text = typeof payload === 'string' ? payload : decodeText(payload);
    if (text === undefined) return undefined;
    const redactedText = redact(text);
    if (redactedText === text) return undefined;

    return typeof payload === 'string' ? redactedText : textEncoder.encode(redactedText);
};

const redactItem = (item: unknown[], redact: (text: string) => string, seen: WeakSet<object>) => {
    const [headers, payload] = item;
    redactStrings(headers, redact, seen);

    if (typeof payload !== 'string' && !(payload instanceof Uint8Array)) {
        redactStrings(payload, redact, seen);

        return;
    }

    const redactedPayload = redactTextPayload(payload, redact);
    if (redactedPayload === undefined) return;

    item[1] = redactedPayload;
    // A `length` header is the payload's size in bytes, so it has to follow the redacted payload.
    if (isPlainObject(headers) && typeof headers.length === 'number') {
        headers.length =
            typeof redactedPayload === 'string'
                ? textEncoder.encode(redactedPayload).length
                : redactedPayload.length;
    }
};

const recordDroppedEnvelope = (envelope: Envelope, recordDroppedEvent: RecordDroppedEvent) => {
    const [, items] = envelope;
    items.forEach(([{ type }]) =>
        recordDroppedEvent('internal_sdk_error', ITEM_DATA_CATEGORIES[type] ?? 'default'),
    );
};

/**
 * Wraps the network transport, which every envelope desktop sends reaches last: from the main process, the renderer
 * and utility processes alike, and envelopes replayed from the offline queue. Redacting user paths there covers every
 * kind of data, whatever the SDK puts in it. The envelope is redacted in place; if that fails, it isn't sent.
 */
export const redactUserPathTransport =
    <Options extends { recordDroppedEvent: RecordDroppedEvent }>(
        makeTransport: (options: Options) => Transport,
        homePath = os.homedir(),
    ) =>
    (options: Options): Transport => {
        const transport = makeTransport(options);
        const redactHomePath = createHomePathRedactor(homePath);
        const redact = (text: string) => redactUsersPath(redactHomePath(text));

        return {
            send: envelope => {
                try {
                    const seen = new WeakSet<object>();
                    const [headers, items] = envelope;
                    redactStrings(headers, redact, seen);
                    items.forEach(item => redactItem(item, redact, seen));
                } catch (error) {
                    console.warn('Sentry envelope not sent, redacting user paths failed', error);
                    recordDroppedEnvelope(envelope, options.recordDroppedEvent);

                    return Promise.resolve({});
                }

                return transport.send(envelope);
            },
            flush: timeout => transport.flush(timeout),
        };
    };

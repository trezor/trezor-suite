/* eslint-disable no-console, import/no-extraneous-dependencies, import/order */
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { parseArgs } from 'node:util';

// @trezor/connect and @trezor/protobuf are intentionally not in this package's
// package.json deps — pulling them in would create a circular dependency
// (@trezor/connect already devDeps on @trezor/emulator-wrapper for the
// firmware-update e2e test). This script is dev tooling run via tsx, never
// imported from other packages; the modules resolve through the monorepo's
// hoisted node_modules at runtime.
import TrezorConnect, { DEVICE_EVENT, TRANSPORT_EVENT } from '@trezor/connect';
import { protobufManager } from '@trezor/protobuf';
import { isTransportInstance } from '@trezor/transport-common';

import { FrameReassembler } from '../src/frameReassembler';
import type {
    RecordedEvent,
    RecordedFrameEvent,
    RecordedMarkerEvent,
    RecordingFixture,
} from '../src/recordedFrame';
import { RecordingNodeUsbTransport } from './recordingNodeUsbTransport';

const REPO_PACKAGES_ROOT = path.resolve(__dirname, '../../');
const MODELS = ['T1B1', 'T2T1', 'T2B1', 'T3B1', 'T3T1', 'T3W1'];

const findBundledFirmware = (model: string) => {
    if (!MODELS.includes(model)) return;
    const directory = path.resolve(
        REPO_PACKAGES_ROOT,
        'connect-data/files/firmware',
        model.toLowerCase(),
    );
    const prefix = `trezor-${model.toLowerCase()}-`;
    const latest = fs
        .readdirSync(directory)
        .filter(
            file =>
                file.startsWith(prefix) && /^\d+\.\d+\.\d+\.bin$/.test(file.slice(prefix.length)),
        )
        .sort((a, b) => a.localeCompare(b, 'en', { numeric: true }))
        .at(-1);

    return latest && path.join(directory, latest);
};

const printUsage = () => {
    console.log(`Usage:
  yarn workspace @trezor/emulator-wrapper record:firmware-update \\
      --model <T2T1|T3T1|T2B1|T3B1|T3W1|T1B1> \\
      [--firmware <path-to-target-firmware.bin>] \\
      [--from-fw <current-version-on-device>] \\
      [--out <path-to-output-fixture.json>]

Defaults:
  --firmware  derived from --model (latest .bin bundled in packages/connect-data)
  --from-fw   "unknown" (only metadata; edit later if needed)
  --out       .context/firmware-update-<model>-<binary-name>.json (in workspace root)

What this does:
  1. Initializes TrezorConnect with a recording USB transport.
  2. Calls firmwareUpdate() against the physically connected device.
  3. Collects USB chunks in both directions, reassembles them into protobuf
     frames, and detects device-disconnect / -reconnect events.
  4. When the device emits a ButtonRequest, prints a hint so you know to press
     the physical button. Connect handles ButtonAck automatically.
  5. Writes the captured events as a JSON fixture you can hand back for
     wrapper interceptor work.

Make sure:
  - The device is connected via USB before starting the run.
  - No other process (Bridge, Suite, browser) is talking to the device.
`);
};

const { values } = parseArgs({
    options: {
        model: { type: 'string' },
        'from-fw': { type: 'string' },
        firmware: { type: 'string' },
        out: { type: 'string' },
        help: { type: 'boolean', short: 'h' },
    },
    allowPositionals: false,
    strict: false,
});

if (values.help) {
    printUsage();
    process.exit(0);
}

const requireArg = (name: string, value: unknown): string => {
    if (typeof value !== 'string' || value.length === 0) {
        printUsage();
        console.error(`\nMissing required --${name}`);
        process.exit(2);
    }

    return value;
};

const optionalArg = (value: unknown): string | undefined =>
    typeof value === 'string' && value.length > 0 ? value : undefined;

const model = requireArg('model', values.model);
const firmwarePath = optionalArg(values.firmware) ?? findBundledFirmware(model);
if (!firmwarePath) {
    printUsage();
    console.error(
        `\nMissing --firmware and no default known for model "${model}". Known models: ${MODELS.join(', ')}`,
    );
    process.exit(2);
}
const fromVersion = optionalArg(values['from-fw']) ?? 'unknown';
const outPath: string =
    optionalArg(values.out) ??
    path.resolve(
        REPO_PACKAGES_ROOT,
        '../.context',
        `firmware-update-${model}-${path.basename(firmwarePath, '.bin')}.json`,
    );

const firmwareBuffer = fs.readFileSync(path.resolve(firmwarePath));
if (firmwareBuffer.subarray(0, 40).toString().startsWith('version https://git-lfs.github.com/')) {
    console.error('Firmware is a Git LFS pointer. Fetch the binary before recording.');
    process.exit(2);
}
const firmwareSha256 = createHash('sha256').update(firmwareBuffer).digest('hex');

const events: RecordedEvent[] = [];
const lookupMessageName = (id: number) => {
    try {
        return protobufManager.findSchema(id).messageName;
    } catch {
        return undefined;
    }
};
const reassemblers = {
    out: new FrameReassembler('out', lookupMessageName),
    in: new FrameReassembler('in', lookupMessageName),
};

const formatFrame = (frame: RecordedFrameEvent): string =>
    `[${frame.dir.padEnd(3)}] type=${frame.messageType} ${frame.name} (${frame.hex.length / 2} B)`;

const handleFrame = (frame: RecordedFrameEvent) => {
    events.push(frame);
    console.log(formatFrame(frame));
    if (frame.dir === 'in' && frame.name === 'ButtonRequest') {
        console.log(
            '\n  >>> Device is waiting for user input. Press the corresponding button on the physical device.\n',
        );
    }
};

const pushMarker = (marker: RecordedMarkerEvent) => {
    events.push(marker);
    console.log(`[mark] ${marker.type}`);
};

let knownDevicePath: string | undefined;
let deviceReady = false;

const observeChunks = (dir: 'out' | 'in', chunk: Buffer, ts: number) => {
    const frame = reassemblers[dir].addChunk(chunk, ts);
    if (frame) {
        handleFrame(frame);
    }
};

const toFixtureEvent = (event: RecordedEvent): RecordedEvent => {
    if (event.kind === 'marker') return event;

    switch (event.name) {
        case 'Initialize':
        case 'Features': {
            const frame = Buffer.from(event.hex, 'hex');
            const header = frame.subarray(0, 9);
            const { message } = protobufManager.decode(event.messageType, frame.subarray(9));
            const fields = Object.fromEntries(
                Object.entries(message).filter(([, value]) => value != null),
            );
            delete fields.session_id;
            delete fields.label;
            if (fields.device_id) fields.device_id = '000000000000000000000001';
            const body = protobufManager.encode(event.name, fields).message;
            header.writeUInt32BE(body.length, 5);

            return { ...event, hex: Buffer.concat([header, body]).toString('hex') };
        }
        case 'Cancel':
        case 'GetFeatures':
        case 'RebootToBootloader':
        case 'ButtonRequest':
        case 'ButtonAck':
        case 'FirmwareErase':
        case 'FirmwareRequest':
        case 'FirmwareUpload':
        case 'GetFirmwareHash':
        case 'FirmwareHash':
        case 'Failure':
        case 'Success':
            return event;
        default:
            throw new Error('Unsupported message in firmware recording');
    }
};

const writeFixture = () => {
    const fixture: RecordingFixture = {
        meta: {
            model,
            fromVersion,
            toVersion: 'unknown',
            firmwareSha256,
            firmwareSize: firmwareBuffer.length,
            recordedAt: new Date().toISOString(),
            protocol: 'v1',
        },
        events: events.map(toFixtureEvent),
    };
    const resolvedOut = path.resolve(outPath);
    fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
    fs.writeFileSync(resolvedOut, JSON.stringify(fixture, null, 2));
    console.log(`\nFixture written to ${resolvedOut} (${events.length} events)`);
};

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

console.log('=== Recorder script started ===');

(async () => {
    console.log('[1] creating RecordingNodeUsbTransport...');
    const transport = new RecordingNodeUsbTransport({ id: 'recording-node-usb' }, observeChunks);
    console.log(
        `[2] transport created — name=${transport.name}, apiType=${transport.apiType}, isTransportInstance=${isTransportInstance(transport)}`,
    );

    console.log('[3] manual transport.init() preflight (bypasses TrezorConnect)...');
    const preflight = await transport.init();
    console.log(`[3a] preflight result: success=${preflight.success}`);
    if (preflight.success) {
        transport.listen();
        const enumerateRes = await transport.enumerate();
        console.log(
            `[3b] enumerate result:`,
            enumerateRes.success
                ? `${enumerateRes.payload.length} device(s)`
                : 'enumeration failed',
        );
    }
    transport.stop();
    console.log('[3c] preflight transport stopped, handing to TrezorConnect');

    const transportForConnect = new RecordingNodeUsbTransport(
        { id: 'recording-node-usb' },
        observeChunks,
    );

    TrezorConnect.on(TRANSPORT_EVENT, event => {
        console.log(`[TRANSPORT_EVENT]`, event.type);
    });

    TrezorConnect.on(DEVICE_EVENT, event => {
        console.log(`[DEVICE_EVENT]`, event.type);
        if (event.type === 'device-connect' || event.type === 'device-changed') {
            if (!deviceReady) {
                deviceReady = true;
                knownDevicePath = event.payload.path;
            } else if (event.payload.path !== knownDevicePath) {
                pushMarker({ kind: 'marker', ts: Date.now(), type: 'device-reconnect' });
                knownDevicePath = event.payload.path;
            }
        }
        if (event.type === 'device-disconnect') {
            knownDevicePath = undefined;
            pushMarker({ kind: 'marker', ts: Date.now(), type: 'device-disconnect' });
        }
    });

    console.log('[4] calling TrezorConnect.init with transports: [transportForConnect]');
    await TrezorConnect.init({
        manifest: {
            appUrl: 'emulator-wrapper-recorder',
            appName: 'Emulator Wrapper Recorder',
            email: 'noreply@trezor.io',
        },
        transports: [transportForConnect],
        debug: false,
    });
    console.log('[5] TrezorConnect.init resolved, sleeping 2s for transport to settle');
    await sleep(2000);

    console.log(`\nFirmware: ${firmwarePath}`);
    console.log(`  size: ${firmwareBuffer.length} bytes`);
    console.log(`  sha256: ${firmwareSha256}`);
    console.log(`\n[6] calling TrezorConnect.firmwareUpdate()`);

    try {
        const binary = firmwareBuffer.buffer.slice(
            firmwareBuffer.byteOffset,
            firmwareBuffer.byteOffset + firmwareBuffer.byteLength,
        ) as ArrayBuffer;
        const result = await TrezorConnect.firmwareUpdate({ binary });
        if (!result.success) {
            throw new Error('Firmware update failed');
        }
        writeFixture();
    } finally {
        await TrezorConnect.dispose();
    }
})().catch(() => {
    console.error('Firmware recording failed. No usable fixture was produced.');
    process.exit(1);
});

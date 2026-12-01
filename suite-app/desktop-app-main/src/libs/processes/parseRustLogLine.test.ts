import { parseRustLogLine } from './parseRustLogLine';

describe('parseRustLogLine', () => {
    it.each([
        [
            ' INFO  trezor_bluetooth::server::message_handler    > Method: "StartScan"',
            'info',
            'Method: "StartScan"',
        ],
        [' DEBUG trezor_bluetooth::server > Request', 'debug', 'Request'],
        [' TRACE trezor_bluetooth::server > Frame', 'debug', 'Frame'],
        [' WARN  trezor_bluetooth::server > Retry', 'warn', 'Retry'],
        ['ERROR trezor_bluetooth::server > Failed', 'error', 'Failed'],
    ] as const)('reads %p as a %s line without its prefix', (line, level, message) => {
        expect(parseRustLogLine(line, 'stderr')).toEqual({ level, message });
    });

    it.each([
        ['Server start error: boom', 'stderr', 'error'],
        ['plain output', 'stdout', 'info'],
        ['INFO without a target', 'stderr', 'error'],
    ] as const)('keeps %p intact and falls back to the %s level', (line, stream, level) => {
        expect(parseRustLogLine(line, stream)).toEqual({ level, message: line });
    });
});

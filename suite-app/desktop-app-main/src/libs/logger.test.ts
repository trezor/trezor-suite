/* eslint-disable no-console */
import fs from 'fs';
import path from 'path';

import { Logger, type Options } from './logger';

const testOptions = {
    colors: false,
    logFormat: '%lvl(%top): %rep%msg',
    outputFile: 'test-log.txt',
    outputPath: __dirname,
    dedupeTimeout: 0,
} as Options;
const output = path.join(testOptions.outputPath ?? '', testOptions.outputFile ?? '');

describe('logger', () => {
    let spy: any;
    const withSwitches = (switches: string[], run: (logger: Logger) => void) => {
        const originalArgv = process.argv;
        process.argv = [...originalArgv, ...switches];
        try {
            run(new Logger('debug', testOptions));
        } finally {
            process.argv = originalArgv;
        }
    };
    beforeEach(() => {
        spy = jest.spyOn(global.console, 'log').mockImplementation();
    });
    afterEach(() => {
        spy.mockRestore();
    });
    afterAll(() => {
        // Clean up (delete log file)
        fs.unlinkSync(output);
    });

    it('Level "mute" should not log any messages', () => {
        const logger = new Logger('mute', testOptions);
        logger.error('test', 'A');
        logger.warn('test', 'B');
        logger.info('test', 'C');
        logger.debug('test', 'D');
        expect(spy).toHaveBeenCalledTimes(0);
    });
    it('Level "error" should only show error messages', () => {
        const logger = new Logger('error', testOptions);
        logger.error('test', 'A');
        logger.warn('test', 'B');
        logger.info('test', 'C');
        logger.debug('test', 'D');
        expect(console.log).toHaveBeenCalledTimes(1);
        expect(spy.mock.calls).toEqual([['ERROR(test): A']]);
    });
    it('Level "warn" should show error and warning messages', () => {
        const logger = new Logger('warn', testOptions);
        logger.error('test', 'A');
        logger.warn('test', 'B');
        logger.info('test', 'C');
        logger.debug('test', 'D');
        expect(console.log).toHaveBeenCalledTimes(2);
        expect(spy.mock.calls).toEqual([['ERROR(test): A'], ['WARN(test): B']]);
    });
    it('Level "info" should show all messages except debug', () => {
        const logger = new Logger('info', testOptions);
        logger.error('test', 'A');
        logger.warn('test', 'B');
        logger.info('test', 'C');
        logger.debug('test', 'D');
        expect(console.log).toHaveBeenCalledTimes(3);
        expect(spy.mock.calls).toEqual([['ERROR(test): A'], ['WARN(test): B'], ['INFO(test): C']]);
    });
    it('Level "debug" should not log all messages', () => {
        const logger = new Logger('debug', testOptions);
        logger.error('test', 'A');
        logger.warn('test', 'B');
        logger.info('test', 'C');
        logger.debug('test', 'D');
        expect(console.log).toHaveBeenCalledTimes(4);
        expect(spy.mock.calls).toEqual([
            ['ERROR(test): A'],
            ['WARN(test): B'],
            ['INFO(test): C'],
            ['DEBUG(test): D'],
        ]);
    });
    it('Output file should be written', async () => {
        const logger = new Logger('debug', {
            ...testOptions,
            writeToDisk: true,
        });
        logger.error('test', 'A');
        logger.warn('test', 'B');
        logger.info('test', 'C');
        logger.debug('test', 'D');
        logger.exit();

        // Delay for file to finish writing
        await new Promise(res => setTimeout(res, 1000));

        const logFile = fs.readFileSync(output, { encoding: 'utf8' });
        expect(logFile).toBe('ERROR(test): A\nWARN(test): B\nINFO(test): C\nDEBUG(test): D\n');
    });
    it('Deduplication', async () => {
        const logger = new Logger('debug', {
            ...testOptions,
            dedupeTimeout: 1,
        });

        logger.warn('test', 'A');
        logger.info('test', 'A');
        logger.info('test', 'A');
        logger.warn('test', 'A');
        logger.warn('test', 'A');
        logger.warn('test2', 'A');
        logger.warn('test2', 'B');

        await new Promise(res => setTimeout(res, 10));

        expect(console.log).toHaveBeenCalledTimes(5);
        expect(spy.mock.calls).toEqual([
            ['WARN(test): A'],
            ['INFO(test): (2x) A'],
            ['WARN(test): (2x) A'],
            ['WARN(test2): A'],
            ['WARN(test2): B'],
        ]);
    });
    it('--silent switch should mute the default level', () => {
        const originalArgv = process.argv;
        process.argv = [...originalArgv, '--silent', '--log-level=debug'];
        try {
            jest.isolateModules(() => {
                const { Logger: IsolatedLogger } = jest.requireActual<{ Logger: typeof Logger }>(
                    './logger',
                );
                const logger = new IsolatedLogger(undefined, testOptions);
                expect(logger.level).toBe('mute');
            });
        } finally {
            process.argv = originalArgv;
        }
    });
    it('.log() should use the "info" level', () => {
        const logger = new Logger('info', testOptions);
        logger.log('test', 'A');
        expect(spy.mock.calls).toEqual([['INFO(test): A']]);
    });
    it('mutes connect and transport by default while network topics and errors are logged', () => {
        const logger = new Logger('debug', testOptions);
        logger.debug('process-trezor-bluetooth', 'A');
        logger.debug('connect-ws', 'B');
        logger.debug('request-filter', 'C');
        logger.info('response-headers', 'D');
        logger.error('connect-ws', 'E');
        logger.debug('other-topic', 'F');

        expect(spy.mock.calls).toEqual([
            ['DEBUG(request-filter): C'],
            ['INFO(response-headers): D'],
            ['ERROR(connect-ws): E'],
            ['DEBUG(other-topic): F'],
        ]);
    });
    it('--log-topics switch enables the muted topics it names', () => {
        withSwitches(['--log-topics=process-trezor-bluetooth, @trezor/connect'], logger => {
            logger.debug('process-trezor-bluetooth', 'A');
            logger.debug('connect-ws', 'B');
            logger.debug('@trezor/connect/Device', 'C');
        });

        expect(spy.mock.calls).toEqual([
            ['DEBUG(process-trezor-bluetooth): A'],
            ['DEBUG(@trezor/connect/Device): C'],
        ]);
    });
    it('--log-topics group enables every topic in the group', () => {
        withSwitches(['--log-topics=transport'], logger => {
            logger.debug('process-trezor-bluetooth', 'A');
            logger.debug('bridge', 'B');
            logger.debug('@trezor/connect/Core', 'C');
            logger.debug('connect-ws', 'D');
        });

        expect(spy.mock.calls).toEqual([
            ['DEBUG(process-trezor-bluetooth): A'],
            ['DEBUG(bridge): B'],
        ]);
    });
    it('--log-topics-exclude silences a topic or group that was enabled', () => {
        withSwitches(
            ['--log-topics=all', '--log-topics-exclude=request-filter,connect'],
            logger => {
                logger.debug('request-filter', 'A');
                logger.debug('response-headers', 'B');
                logger.debug('bridge', 'C');
                logger.debug('connect-ws', 'D');
            },
        );

        expect(spy.mock.calls).toEqual([['DEBUG(response-headers): B'], ['DEBUG(bridge): C']]);
    });
    it('mutes child topics of a grouped parent', () => {
        const logger = new Logger('debug', testOptions);
        logger.debug('@trezor/connect/Core', 'A');
        logger.debug('@trezor/connect/Device', 'B');
        logger.debug('@trezor/blockchain-core', 'C');
        logger.error('@trezor/connect/Device', 'D');

        expect(spy.mock.calls).toEqual([
            ['DEBUG(@trezor/blockchain-core): C'],
            ['ERROR(@trezor/connect/Device): D'],
        ]);
    });
    it('--log-topics group enables child topics as well', () => {
        withSwitches(['--log-topics=connect'], logger => {
            logger.debug('@trezor/connect/Device', 'A');
            logger.debug('@trezor/transport', 'B');
        });

        expect(spy.mock.calls).toEqual([['DEBUG(@trezor/connect/Device): A']]);
    });
    it('--log-topics-exclude silences a single child topic', () => {
        withSwitches(
            ['--log-topics=connect', '--log-topics-exclude=@trezor/connect/Device'],
            logger => {
                logger.debug('@trezor/connect/Device', 'A');
                logger.debug('@trezor/connect/Core', 'B');
            },
        );

        expect(spy.mock.calls).toEqual([['DEBUG(@trezor/connect/Core): B']]);
    });
    it('--log-topics-exclude can mute a group that is on by default', () => {
        withSwitches(['--log-topics-exclude=network'], logger => {
            logger.debug('request-filter', 'A');
            logger.debug('@trezor/blockchain-core', 'B');
            logger.debug('connect-ws', 'C');
            logger.debug('other-topic', 'D');
        });

        expect(spy.mock.calls).toEqual([['DEBUG(other-topic): D']]);
    });
    it('runtime groups unlock topics per logger instance', () => {
        const first = new Logger('debug', testOptions);
        const second = new Logger('debug', testOptions);
        first.debug('connect-ws', 'A');
        first.setEnabledTopicGroups(['connect']);
        first.debug('connect-ws', 'B');
        second.debug('connect-ws', 'C');
        first.debug('process-trezor-bluetooth', 'D');

        expect(spy.mock.calls).toEqual([['DEBUG(connect-ws): B']]);
    });
});

import { ChildProcess, spawn } from 'child_process';

import type { ILogger } from '../logger';
import { BaseProcess, type BaseProcessOptions, type Status } from './BaseProcess';

jest.mock('electron', () => ({
    app: { isPackaged: false },
}));

jest.mock('child_process', () => ({
    ...jest.requireActual('child_process'),
    spawn: jest.fn(),
}));

const TOPIC = 'process-test';
const MAX_SIGKILL_ATTEMPTS = 3;

class FakeChildProcess extends ChildProcess {
    override pid = 4242;
    override killed = false;
    override exitCode: number | null = null;
    override signalCode: NodeJS.Signals | null = null;
    override kill = jest.fn((_signal?: NodeJS.Signals | number) => {
        this.killed = true;

        return true;
    });

    exit() {
        this.exitCode = 0;
    }
}

const createLogger = (): ILogger => ({
    exit: jest.fn(),
    error: jest.fn(),
    warn: jest.fn(),
    info: jest.fn(),
    log: jest.fn(),
    debug: jest.fn(),
    level: 'mute',
    config: {
        colors: false,
        writeToConsole: false,
        writeToDisk: false,
        outputFile: '',
        outputPath: '',
        logFormat: '',
        dedupeTimeout: 0,
        memoryCap: 0,
    },
    getLog: () => [],
});

class TestProcess extends BaseProcess {
    status = jest.fn((): Promise<Status> =>
        Promise.resolve({ service: false, process: !!this.process }),
    );

    constructor(options: BaseProcessOptions = {}, logger = createLogger()) {
        super({ resourceName: 'test', processName: 'test', options, logger });
    }

    attach(child: ChildProcess | null) {
        this.process = child;
    }

    hasProcess() {
        return this.process !== null;
    }
}

const fastForward = (seconds: number) => jest.advanceTimersByTimeAsync(seconds * 1000);

const watchPromiseSettled = (promise: Promise<void>) => {
    const state = { settled: false };
    const markSettled = () => {
        state.settled = true;
    };
    promise.then(markSettled, markSettled);

    return state;
};

describe('BaseProcess.stop', () => {
    beforeAll(() => {
        global.resourcesPath = '/tmp/resources';
    });

    beforeEach(() => {
        jest.useFakeTimers();
        jest.mocked(spawn).mockReset();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    describe('when there is no process', () => {
        it('resolves immediately and warns that the process is already stopped', async () => {
            const logger = createLogger();
            const testProcess = new TestProcess({}, logger);

            await testProcess.stop();

            expect(logger.warn).toHaveBeenCalledWith(
                TOPIC,
                "Couldn't stop process (already stopped)",
            );
            expect(logger.info).not.toHaveBeenCalledWith(TOPIC, 'Stopping process');
        });

        it('does not schedule any timers', async () => {
            const testProcess = new TestProcess();

            await testProcess.stop();

            expect(jest.getTimerCount()).toBe(0);
        });
    });

    describe('when the process exits after SIGTERM', () => {
        it('sends SIGTERM (default kill signal) right away', () => {
            const testProcess = new TestProcess();
            const child = new FakeChildProcess();
            testProcess.attach(child);

            testProcess.stop();

            expect(child.kill).toHaveBeenCalledTimes(1);
            expect(child.kill).toHaveBeenCalledWith();
        });

        it('does not resolve before the first check', async () => {
            const testProcess = new TestProcess();
            const child = new FakeChildProcess();
            testProcess.attach(child);
            child.exit();

            const state = watchPromiseSettled(testProcess.stop());
            await fastForward(0.9);

            expect(state.settled).toBe(false);

            await fastForward(0.5);
            expect(state.settled).toBe(true);
        });

        it('resolves on the first check when exit code is set, and clears the process', async () => {
            const logger = createLogger();
            const testProcess = new TestProcess({}, logger);
            const child = new FakeChildProcess();
            testProcess.attach(child);
            child.exit();

            const stopPromise = testProcess.stop();
            await fastForward(1);
            await stopPromise;

            expect(logger.info).toHaveBeenCalledWith(TOPIC, 'Stopping process');
            expect(logger.info).toHaveBeenCalledWith(TOPIC, 'Killed successfully');
            expect(testProcess.hasProcess()).toBe(false);
            expect(jest.getTimerCount()).toBe(0);
        });

        it('resolves when the process was terminated by a signal (signalCode set)', async () => {
            const testProcess = new TestProcess();
            const child = new FakeChildProcess();
            child.signalCode = 'SIGTERM';
            testProcess.attach(child);

            const stopPromise = testProcess.stop();
            await fastForward(1);
            await stopPromise;

            expect(testProcess.hasProcess()).toBe(false);
            expect(child.kill).toHaveBeenCalledTimes(1);
        });

        it('resolves after several checks when the process exits later', async () => {
            const testProcess = new TestProcess({ stopKillWait: 10 });
            const child = new FakeChildProcess();
            testProcess.attach(child);

            const state = watchPromiseSettled(testProcess.stop());
            await fastForward(3);
            expect(state.settled).toBe(false);

            child.exit();
            await fastForward(1);

            expect(state.settled).toBe(true);
            expect(testProcess.hasProcess()).toBe(false);
            expect(child.kill).toHaveBeenCalledTimes(1);
        });

        it('resolves when the process reference is cleared in the meantime (e.g. on close event)', async () => {
            const logger = createLogger();
            const testProcess = new TestProcess({ stopKillWait: 10 }, logger);
            const child = new FakeChildProcess();
            testProcess.attach(child);

            const state = watchPromiseSettled(testProcess.stop());
            await fastForward(2);
            expect(state.settled).toBe(false);

            testProcess.attach(null);
            await fastForward(1);

            expect(state.settled).toBe(true);
            expect(logger.info).toHaveBeenCalledWith(TOPIC, 'Killed successfully');
            expect(child.kill).toHaveBeenCalledTimes(1);
        });
    });

    describe('when the process is slow to exit', () => {
        it('resolves right away on the close event without waiting for the next check', async () => {
            const logger = createLogger();
            const testProcess = new TestProcess({}, logger);
            const child = new FakeChildProcess();
            testProcess.attach(child);

            const state = watchPromiseSettled(testProcess.stop());
            child.exit();
            child.emit('close', 0);
            await fastForward(0);

            expect(state.settled).toBe(true);
            expect(logger.info).toHaveBeenCalledWith(TOPIC, 'Killed successfully');
            expect(testProcess.hasProcess()).toBe(false);
            expect(jest.getTimerCount()).toBe(0);
            expect(child.listenerCount('close')).toBe(0);
        });

        it('removes the close listener once the check resolves stop()', async () => {
            const testProcess = new TestProcess();
            const child = new FakeChildProcess();
            testProcess.attach(child);
            child.exit();

            const stopPromise = testProcess.stop();
            await fastForward(1);
            await stopPromise;

            expect(child.listenerCount('close')).toBe(0);
        });

        it('does not treat `killed` flag alone as exited', async () => {
            const testProcess = new TestProcess({ stopKillWait: 10 });
            const child = new FakeChildProcess();
            testProcess.attach(child);

            const state = watchPromiseSettled(testProcess.stop());
            await fastForward(5);

            expect(child.killed).toBe(true);
            expect(state.settled).toBe(false);
            expect(testProcess.hasProcess()).toBe(true);
        });

        it('keeps polling for `stopKillWait` seconds without sending SIGKILL', async () => {
            const logger = createLogger();
            const testProcess = new TestProcess({ stopKillWait: 3 }, logger);
            const child = new FakeChildProcess();
            testProcess.attach(child);

            testProcess.stop();
            await fastForward(3);

            expect(logger.info).toHaveBeenCalledTimes(1 + 3); // 'Stopping process' + 3x 'Still alive, checking again...'
            expect(logger.info).toHaveBeenCalledWith(TOPIC, 'Still alive, checking again...');
            expect(child.kill).toHaveBeenCalledTimes(1);
            expect(child.kill).not.toHaveBeenCalledWith('SIGKILL');
        });

        it('escalates to SIGKILL once `stopKillWait` seconds elapsed', async () => {
            const logger = createLogger();
            const testProcess = new TestProcess({ stopKillWait: 3 }, logger);
            const child = new FakeChildProcess();
            testProcess.attach(child);

            testProcess.stop();
            await fastForward(4);

            expect(logger.info).toHaveBeenCalledWith(TOPIC, 'Still alive, going for the SIGKILL');
            expect(child.kill).toHaveBeenCalledTimes(2);
            expect(child.kill).toHaveBeenLastCalledWith('SIGKILL');
        });

        it('resolves when the process exits after SIGKILL', async () => {
            const logger = createLogger();
            const testProcess = new TestProcess({ stopKillWait: 1 }, logger);
            const child = new FakeChildProcess();
            testProcess.attach(child);

            const state = watchPromiseSettled(testProcess.stop());
            await fastForward(3);
            expect(child.kill).toHaveBeenCalledWith('SIGKILL');
            expect(state.settled).toBe(false);

            child.exit();
            await fastForward(1);

            expect(state.settled).toBe(true);
            expect(logger.info).toHaveBeenCalledWith(TOPIC, 'Killed successfully');
            expect(logger.error).not.toHaveBeenCalled();
            expect(testProcess.hasProcess()).toBe(false);
        });

        it('sends SIGKILL on every check until the process exits', async () => {
            const testProcess = new TestProcess({
                stopKillWait: 1,
                maxKillAttempts: MAX_SIGKILL_ATTEMPTS,
            });
            const child = new FakeChildProcess();
            testProcess.attach(child);

            testProcess.stop();
            await fastForward(1 + MAX_SIGKILL_ATTEMPTS); // 1 wait tick, then the SIGKILL attempts

            const sigkillCalls = child.kill.mock.calls.filter(([signal]) => signal === 'SIGKILL');
            expect(sigkillCalls).toHaveLength(MAX_SIGKILL_ATTEMPTS);
        });

        it('skips the polling wait and goes straight to SIGKILL when `stopKillWait` is 0', async () => {
            const testProcess = new TestProcess({ stopKillWait: 0 });
            const child = new FakeChildProcess();
            testProcess.attach(child);

            testProcess.stop();
            await fastForward(1);

            expect(child.kill).toHaveBeenCalledTimes(2);
            expect(child.kill).toHaveBeenLastCalledWith('SIGKILL');
        });
    });

    describe('when the process never exits', () => {
        it('gives up after the maximum number of SIGKILL attempts, logs an error with pid and resolves', async () => {
            const logger = createLogger();
            const testProcess = new TestProcess(
                { stopKillWait: 2, maxKillAttempts: MAX_SIGKILL_ATTEMPTS },
                logger,
            );
            const child = new FakeChildProcess();
            testProcess.attach(child);

            const state = watchPromiseSettled(testProcess.stop());
            await fastForward(2 + MAX_SIGKILL_ATTEMPTS); // wait ticks + SIGKILL attempts
            expect(state.settled).toBe(false);

            await fastForward(1);

            expect(state.settled).toBe(true);
            expect(logger.error).toHaveBeenCalledWith(
                TOPIC,
                'Process did not exit after SIGKILL, giving up... (pid: 4242)',
            );
            expect(logger.info).not.toHaveBeenCalledWith(TOPIC, 'Killed successfully');
            expect(testProcess.hasProcess()).toBe(true);
        });

        it('sends exactly one SIGTERM and the maximum number of SIGKILLs', async () => {
            const testProcess = new TestProcess({
                stopKillWait: 2,
                maxKillAttempts: MAX_SIGKILL_ATTEMPTS,
            });
            const child = new FakeChildProcess();
            testProcess.attach(child);

            const stopPromise = testProcess.stop();
            await fastForward(2 + MAX_SIGKILL_ATTEMPTS + 1);
            await stopPromise;

            expect(child.kill).toHaveBeenCalledTimes(1 + MAX_SIGKILL_ATTEMPTS);
            expect(child.kill.mock.calls.filter(([signal]) => signal === 'SIGKILL')).toHaveLength(
                MAX_SIGKILL_ATTEMPTS,
            );
        });

        it('stops polling after giving up', async () => {
            const testProcess = new TestProcess({
                stopKillWait: 1,
                maxKillAttempts: MAX_SIGKILL_ATTEMPTS,
            });
            const child = new FakeChildProcess();
            testProcess.attach(child);

            const stopPromise = testProcess.stop();
            await fastForward(1 + 1 + MAX_SIGKILL_ATTEMPTS + 1);
            await stopPromise;

            expect(jest.getTimerCount()).toBe(0);
            expect(child.listenerCount('close')).toBe(0);
        });
    });

    describe('auto restart', () => {
        const startWithFakeChild = async (options: BaseProcessOptions) => {
            const testProcess = new TestProcess(options);
            const child = new FakeChildProcess();
            jest.mocked(spawn).mockReturnValue(child);

            await testProcess.start();

            return { testProcess, child };
        };

        it('does not restart the process that exited because of stop()', async () => {
            const { testProcess, child } = await startWithFakeChild({
                autoRestart: 2,
                stopKillWait: 10,
            });
            expect(spawn).toHaveBeenCalledTimes(1);

            const stopPromise = testProcess.stop();
            child.exit();
            child.emit('close', 0);
            await fastForward(1);
            await stopPromise;
            await fastForward(10);

            expect(spawn).toHaveBeenCalledTimes(1);
            expect(testProcess.hasProcess()).toBe(false);
        });

        it('restarts the process that exited on its own (control case)', async () => {
            const { child } = await startWithFakeChild({ autoRestart: 2 });
            expect(spawn).toHaveBeenCalledTimes(1);

            child.emit('close', 1);
            await fastForward(2);

            expect(spawn).toHaveBeenCalledTimes(2);
        });

        it('can be started again after stop()', async () => {
            const { testProcess, child } = await startWithFakeChild({
                autoRestart: 2,
                stopKillWait: 10,
            });

            const stopPromise = testProcess.stop();
            child.exit();
            child.emit('close', 0);
            await fastForward(1);
            await stopPromise;

            jest.mocked(spawn).mockReturnValue(new FakeChildProcess());
            await testProcess.start();

            expect(spawn).toHaveBeenCalledTimes(2);
            expect(testProcess.hasProcess()).toBe(true);
        });
    });

    describe('concurrent calls', () => {
        it('resolves every pending stop() once the process exits', async () => {
            const testProcess = new TestProcess({ stopKillWait: 10 });
            const child = new FakeChildProcess();
            testProcess.attach(child);

            const first = watchPromiseSettled(testProcess.stop());
            const second = watchPromiseSettled(testProcess.stop());
            await fastForward(2);
            expect(first.settled).toBe(false);
            expect(second.settled).toBe(false);

            child.exit();
            await fastForward(1);

            expect(first.settled).toBe(true);
            expect(second.settled).toBe(true);
            expect(testProcess.hasProcess()).toBe(false);
        });
    });
});

describe('BaseProcess.start', () => {
    // Readiness checks without `autoRestart`: the first one 20 ms after the spawn, then 40, 80 and 160 ms
    // later, and every 200 ms from there on.
    const CHECK_TIMES_MS = [20, 60, 140, 300, 500, 700];

    beforeEach(() => {
        global.resourcesPath = '/tmp/resources';
        jest.useFakeTimers();
        jest.mocked(spawn).mockReset();
    });

    afterEach(() => {
        jest.useRealTimers();
    });

    // The service listens from the given readiness check on; the first status call is the pre-start check.
    const startWithServiceUpOnCheck = (serviceUpOnCheck: number) => {
        const child = new FakeChildProcess();
        jest.mocked(spawn).mockReturnValue(child);
        const testProcess = new TestProcess({ autoRestart: 0 });
        let statusCalls = 0;
        testProcess.status.mockImplementation(() => {
            statusCalls += 1;

            return Promise.resolve({
                service: statusCalls > serviceUpOnCheck,
                process: true,
            });
        });
        const started = testProcess.start();
        // A rejection is asserted explicitly where expected; the watcher keeps it from being unhandled.
        const state = watchPromiseSettled(started);

        return { testProcess, child, started, state };
    };

    it('resolves on the first readiness check when the service listens right away', async () => {
        const { testProcess, state } = startWithServiceUpOnCheck(1);

        await jest.advanceTimersByTimeAsync(CHECK_TIMES_MS[0]! - 1);
        expect(state.settled).toBe(false);
        expect(testProcess.status).toHaveBeenCalledTimes(1);

        await jest.advanceTimersByTimeAsync(1);
        expect(state.settled).toBe(true);
        expect(testProcess.status).toHaveBeenCalledTimes(2);
    });

    it('backs off between readiness checks and caps the delay', async () => {
        const { testProcess, state } = startWithServiceUpOnCheck(CHECK_TIMES_MS.length);

        let elapsedMs = 0;
        for (const [index, checkTimeMs] of CHECK_TIMES_MS.entries()) {
            await jest.advanceTimersByTimeAsync(checkTimeMs - 1 - elapsedMs);
            expect(testProcess.status).toHaveBeenCalledTimes(index + 1);
            expect(state.settled).toBe(false);

            await jest.advanceTimersByTimeAsync(1);
            elapsedMs = checkTimeMs;
            expect(testProcess.status).toHaveBeenCalledTimes(index + 2);
        }

        expect(state.settled).toBe(true);
    });

    it('stops listening for the spawn failure once the service listens', async () => {
        const { child } = startWithServiceUpOnCheck(1);

        await jest.advanceTimersByTimeAsync(CHECK_TIMES_MS[0]!);

        // Only the exit handler installed for every process stays attached.
        expect(child.listenerCount('close')).toBe(1);
    });

    it('keeps checking while an earlier status request is still pending', async () => {
        const child = new FakeChildProcess();
        jest.mocked(spawn).mockReturnValue(child);
        const testProcess = new TestProcess({ autoRestart: 0 });
        testProcess.status
            // The pre-start check, then a first readiness check that never settles.
            .mockResolvedValueOnce({ service: false, process: false })
            .mockReturnValueOnce(new Promise<Status>(() => {}))
            .mockResolvedValue({ service: true, process: true });
        const state = watchPromiseSettled(testProcess.start());

        await jest.advanceTimersByTimeAsync(CHECK_TIMES_MS[1]!);

        expect(testProcess.status).toHaveBeenCalledTimes(3);
        expect(state.settled).toBe(true);
    });

    it('rejects when the process closes before the service listens and checks no further', async () => {
        const { testProcess, child, started } = startWithServiceUpOnCheck(Number.MAX_SAFE_INTEGER);

        await jest.advanceTimersByTimeAsync(CHECK_TIMES_MS[0]!);
        expect(testProcess.status).toHaveBeenCalledTimes(2);

        child.emit('close', 1);
        await expect(started).rejects.toThrow('Process test not started. 1');
        expect(testProcess.hasProcess()).toBe(false);

        await jest.advanceTimersByTimeAsync(1000);
        expect(testProcess.status).toHaveBeenCalledTimes(2);
    });

    it('rejects and stops the process when the service never answers within `readinessTimeout`', async () => {
        const child = new FakeChildProcess();
        jest.mocked(spawn).mockReturnValue(child);
        const testProcess = new TestProcess({ autoRestart: 0, readinessTimeout: 1000 });
        testProcess.status.mockResolvedValue({ service: false, process: true });
        const started = testProcess.start();
        const state = watchPromiseSettled(started);

        await jest.advanceTimersByTimeAsync(999);
        expect(state.settled).toBe(false);

        await jest.advanceTimersByTimeAsync(1);
        await expect(started).rejects.toThrow(
            'Process test not started. Readiness check timed out after 1000 ms.',
        );
        expect(child.kill).toHaveBeenCalled();
        expect(state.settled).toBe(true);
    });

    it('does not time out once the service answered', async () => {
        const child = new FakeChildProcess();
        jest.mocked(spawn).mockReturnValue(child);
        const logger = createLogger();
        const testProcess = new TestProcess({ autoRestart: 0, readinessTimeout: 1000 }, logger);
        testProcess.status
            .mockResolvedValueOnce({ service: false, process: false })
            .mockResolvedValue({ service: true, process: true });
        const started = testProcess.start();
        const state = watchPromiseSettled(started);

        await jest.advanceTimersByTimeAsync(CHECK_TIMES_MS[0]!);
        expect(state.settled).toBe(true);

        await jest.advanceTimersByTimeAsync(2000);
        await expect(started).resolves.toBeUndefined();
        expect(logger.error).not.toHaveBeenCalled();
    });
});

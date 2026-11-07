import { type ChildProcess, type IOType, spawn } from 'child_process';
import { app } from 'electron';
import path from 'path';

import { type TimerId } from '@trezor/type-utils';

import type { ILogger } from '../logger';
import { b2t } from '../utils';

export type Status = {
    service: boolean;
    process: boolean;
};

/**
 * [startupCooldown] Cooldown before being able to run start again (seconds).
 * [stopKillWait] How long to wait before killing the process on stop (seconds).
 * [maxKillAttempts] How many SIGKILLs to send before giving up.
 * [autoRestart] Seconds to wait before auto-restarting the process (seconds). 0 = off.
 * [readinessTimeout] How long to wait for the service to answer the readiness probe before giving up
 *                    on the start (ms). 0 = wait forever. Only used without `autoRestart`.
 * [env] additional env variables.
 * [stdio] inherit process stdio. doesn't work on windows, "inherit" works on linux/macos
 */
export type BaseProcessOptions = {
    startupCooldown?: number;
    stopKillWait?: number;
    maxKillAttempts?: number;
    autoRestart?: number;
    readinessTimeout?: number;
    env?: Record<string, string | undefined>;
    stdio?: IOType;
};

const DEFAULT_MAX_KILL_ATTEMPTS = 2;
// Delay before the first readiness check of a started service, doubled on every miss up to the maximum.
const READINESS_POLL_INITIAL_MS = 20;
const READINESS_POLL_MAX_MS = 200;

const defaultOptions: BaseProcessOptions = {
    startupCooldown: 0,
    stopKillWait: 2,
    maxKillAttempts: DEFAULT_MAX_KILL_ATTEMPTS,
    autoRestart: 2,
} as const;

type BaseProcessConstructorParams = {
    resourceName: string;
    processName: string;
    options: BaseProcessOptions;
    logger: ILogger;
};

export abstract class BaseProcess {
    protected process: ChildProcess | null;
    private resourceName: string;
    private processName: string;
    private options: BaseProcessOptions;
    private startupThrottle: TimerId | null;
    private supportedSystems = ['linux-arm64', 'linux-x64', 'mac-arm64', 'mac-x64', 'win-x64'];
    private stopped = false;
    protected logger: ILogger;
    protected logTopic: string;

    /**
     * @param resourceName Resource folder name
     * @param processName Process name (without extension)
     * @param options Additional options
     */
    constructor({ resourceName, processName, options, logger }: BaseProcessConstructorParams) {
        this.process = null;
        this.startupThrottle = null;
        this.resourceName = resourceName;
        this.processName = processName;
        this.options = {
            ...defaultOptions,
            ...options,
        };

        this.logger = logger;
        this.logTopic = `process-${this.processName}`;

        const { system } = this.getPlatformInfo();
        if (!this.isSystemSupported(system)) {
            this.logger.error(this.logTopic, `Unsupported system (${system})`);
        }
    }

    /**
     * Returns the status of the service/process
     * - service: The service is working
     * - process: The process is running
     */
    abstract status(): Promise<Status>;

    /**
     * Start the bundled process
     * @param params Command line parameters for the process
     */
    async start(params: string[] = []) {
        if (this.startupThrottle) {
            this.logger.warn(this.logTopic, 'Canceling process start (throttle)');

            return;
        }

        const status = await this.status();

        // Service is running, nothing to do
        if (status.service) {
            this.logger.warn(this.logTopic, 'Canceling process start (service running)');

            return;
        }

        // If the process is running but the service isn't
        if (status.process) {
            this.logger.warn(this.logTopic, 'Process is running but service is not');
            // Stop the process
            await this.stop();
        }

        // Throttle process start
        if (this.options.startupCooldown && this.options.startupCooldown > 0) {
            this.logger.debug(
                this.logTopic,
                `Setting a restart throttle (${this.options.startupCooldown})`,
            );
            this.startupThrottle = setTimeout(() => {
                this.logger.debug(this.logTopic, 'Clearing throttle');
                this.startupThrottle = null;
            }, this.options.startupCooldown * 1000);
        }

        this.stopped = false;

        const { ext } = this.getPlatformInfo();
        // NOTE:
        // - unpacked app (dev || e2e-test)
        //   binaries are stored in desktop-app/build/static/bin/{this.resourceName}/{system}/{this.processName} - see desktop-app-renderer/webpack.config.ts
        // - packed app (.dmg || .AppImage || .exe)
        //   binaries are stored in {app.resourcesPath}/bin/{this.resourceName}/{this.processName} - see electron-builder-config.js
        const processDir = this.getProcessDir();
        const processPath = path.join(processDir, `${this.processName}${ext}`);
        const processEnv = { ...process.env, ...this.options.env };
        // library search path for macOS
        processEnv.DYLD_LIBRARY_PATH = processEnv.DYLD_LIBRARY_PATH
            ? `${processEnv.DYLD_LIBRARY_PATH}:${processDir}`
            : `${processDir}`;
        // library search path for Linux
        processEnv.LD_LIBRARY_PATH = processEnv.LD_LIBRARY_PATH
            ? `${processEnv.LD_LIBRARY_PATH}:${processDir}`
            : `${processDir}`;

        this.logger.info(this.logTopic, [
            'Starting process:',
            `- Path: ${processPath}`,
            `- Params: ${params}`,
            `- CWD: ${processDir}`,
        ]);

        return new Promise<void>((resolve, reject) => {
            this.process = spawn(processPath, params, {
                cwd: processDir,
                env: processEnv,
                stdio: this.options.stdio || ['ignore', 'ignore', 'ignore'],
            });
            this.process.on('error', err => this.onError(err));
            this.process.on('close', code => this.onExit(code));

            if (this.options.autoRestart && this.options.autoRestart > 0) {
                // When process runs with `autoRestart`, restarting the process is managed by BaseProcess.
                return resolve();
            }

            // When running without `autoRestart` the responsibility of restarting it is in the module
            // that started the process, so if it fails an error is thrown to let the module knows something
            // went wrong.
            let readinessTimer: TimerId | undefined;
            let readinessDeadline: TimerId | undefined;
            let settled = false;
            const spawnErrorHandler = (message: any) => {
                // This error handler will be triggered if there is an error during spawn of the process,
                // it will reject with an error so the user can be notified that something went wrong.
                settled = true;
                this.process = null;
                clearTimeout(readinessTimer);
                clearTimeout(readinessDeadline);
                reject(new Error(`Process ${this.processName} not started. ${message}`));
            };

            // `close` event should handle both `exit` and `error` cases
            // https://nodejs.org/api/child_process.html#event-close
            this.process.once('close', spawnErrorHandler);

            // A helper can spawn and still never answer the readiness probe (e.g. it fails before it
            // listens). Without a deadline the caller waits forever and a retry can never be offered.
            const { readinessTimeout } = this.options;
            if (readinessTimeout) {
                readinessDeadline = setTimeout(() => {
                    if (settled) return;
                    settled = true;
                    clearTimeout(readinessTimer);
                    this.logger.error(
                        this.logTopic,
                        `Process ${this.processName} did not become ready within ${readinessTimeout} ms, stopping it.`,
                    );
                    void this.stop();
                    reject(
                        new Error(
                            `Process ${this.processName} not started. Readiness check timed out after ${readinessTimeout} ms.`,
                        ),
                    );
                }, readinessTimeout);
            }

            // The bundled services usually listen within milliseconds of the spawn, so the first checks
            // come quickly and the delay backs off to keep the polling cheap for a slow starter like the
            // coinjoin backend.
            const checkReadiness = async (delayMs: number) => {
                // Scheduled first so a slow-to-fail status request cannot hold back the next check.
                const nextDelayMs = Math.min(delayMs * 2, READINESS_POLL_MAX_MS);
                readinessTimer = setTimeout(() => checkReadiness(nextDelayMs), nextDelayMs);

                const currentStatus = await this.status();
                if (settled) return;

                // We make sure that the service is available and then stop listening for initial error.
                if (currentStatus.service && this.process) {
                    settled = true;
                    clearTimeout(readinessTimer);
                    clearTimeout(readinessDeadline);
                    this.process.removeListener('close', spawnErrorHandler);
                    resolve();
                }
            };
            readinessTimer = setTimeout(
                () => checkReadiness(READINESS_POLL_INITIAL_MS),
                READINESS_POLL_INITIAL_MS,
            );
        });
    }

    /**
     * Stops the process
     */
    stop() {
        return new Promise<void>(resolve => {
            this.stopped = true;

            if (!this.process) {
                this.logger.warn(this.logTopic, "Couldn't stop process (already stopped)");
                resolve();

                return;
            }

            this.logger.info(this.logTopic, 'Stopping process');
            const child = this.process;

            // The interval below is the SIGKILL escalation ladder, resolving on `close` avoids waiting for its next tick.
            // eslint-disable-next-line prefer-const
            let interval: ReturnType<typeof setTimeout> | undefined;
            const onClose = () => {
                this.logger.info(this.logTopic, 'Killed successfully');
                clearInterval(interval);
                this.process = null;
                resolve();
            };
            child.once('close', onClose);
            child.kill();

            let timeout = 0;
            let sigkillAttempts = 0;
            const maxKillAttempts = this.options.maxKillAttempts ?? DEFAULT_MAX_KILL_ATTEMPTS;
            interval = setInterval(() => {
                // `process.killed` only indicates that the signal was sent, so rely on the
                // actual exit state instead.
                const isKilled = this.process?.exitCode != null || this.process?.signalCode != null;

                if (!this.process || isKilled) {
                    this.logger.info(this.logTopic, 'Killed successfully');
                    clearInterval(interval);
                    child.removeListener('close', onClose);
                    this.process = null;
                    resolve();

                    return;
                }

                if (this.options.stopKillWait && timeout < this.options.stopKillWait) {
                    this.logger.info(this.logTopic, 'Still alive, checking again...');
                    timeout++;
                } else if (sigkillAttempts < maxKillAttempts) {
                    this.logger.info(this.logTopic, 'Still alive, going for the SIGKILL');
                    sigkillAttempts++;
                    this.process.kill('SIGKILL');
                } else {
                    this.logger.error(
                        this.logTopic,
                        `Process did not exit after SIGKILL, giving up... (pid: ${this.process.pid})`,
                    );
                    clearInterval(interval);
                    child.removeListener('close', onClose);
                    // The child is still alive, the `close` handler clears it if it ever exits.
                    resolve();
                }
            }, 1000);
        });
    }

    private onError(err: Error) {
        this.logger.error(this.logTopic, err.message);
    }

    private onExit(code: number | null) {
        this.logger.info(
            this.logTopic,
            `Exited, code: ${code ?? 'N/A'} (Stopped: ${b2t(this.stopped)})`,
        );
        this.process = null;

        if (this.options.autoRestart && this.options.autoRestart > 0 && !this.stopped) {
            this.logger.debug(this.logTopic, 'Auto restart planned...');
            let restartDelay = this.options.autoRestart;

            // Add throttle delay to prevent the process from never restarting if the throttle is hit
            if (this.startupThrottle && this.options.startupCooldown) {
                restartDelay += this.options.startupCooldown;
            }

            setTimeout(() => !this.stopped && this.start(), restartDelay * 1000);
        }
    }

    private isSystemSupported(system: string) {
        return this.supportedSystems.includes(system);
    }

    private getPlatformInfo() {
        const { arch } = process;
        const platform = this.getPlatform();
        const ext = platform === 'win' ? '.exe' : '';
        const system = `${platform}-${arch}`;

        return { system, platform, arch, ext };
    }

    private getPlatform() {
        switch (process.platform) {
            case 'darwin':
                return 'mac';
            case 'win32':
                return 'win';
            default:
                return process.platform;
        }
    }

    protected getProcessDir() {
        const { system } = this.getPlatformInfo();
        const processDir = path.join(
            global.resourcesPath,
            'bin',
            this.resourceName,
            !app.isPackaged ? system : '',
        );

        return processDir;
    }
}

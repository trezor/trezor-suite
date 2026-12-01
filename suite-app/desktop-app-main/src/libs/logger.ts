/* eslint-disable no-console */
import chalk from 'chalk';
import { app } from 'electron';
import fs from 'fs';
import path from 'path';

import { isDevEnv } from '@suite-common/suite-utils';
import { ensureDirectoryExists } from '@trezor/node-utils';
import { type TimerId } from '@trezor/type-utils';
import { isArrayMember } from '@trezor/utils';

import { getBuildInfo, getComputerInfo } from './info';
import {
    LOG_TOPIC_GROUPS,
    type LogTopicGroup,
    isDefaultEnabledTopic,
    isGroupedTopic,
    matchesTopicSelectors,
    parseTopicSelection,
} from './log-topics';
import { getSwitchValue, hasSwitch } from './process-switches';

const logLevels = ['mute', 'error', 'warn', 'info', 'debug'] as const;

export type LogLevel = (typeof logLevels)[number];
const isLogLevel = (level: string): level is LogLevel => isArrayMember(level, logLevels);

export type Options = {
    colors: boolean; // Console output has colors
    writeToConsole: boolean; // Output is displayed in the console
    writeToDisk: boolean; // Output is written to a file
    outputFile: string; // file name for the output
    outputPath: string; // path for the output
    logFormat: string; // Output format of the log
    dedupeTimeout: number; // After how many ms are the same messages deduplicated
    writeToMemory?: boolean; // Output is stored in memory
    memoryCap: number; // Maximum number of messages stored in memory
};

export type LogMessage = {
    date: Date;
    level: LogLevel;
    topic: string;
    text: string;
};

export type ILogger = {
    /**
     * Exit the Logger (will correctly end the log file)
     */
    exit: () => void;
    /**
     * Error message (level: 1)
     * @param topic(string) - Log topic
     * @param message(string | string[]) - Message content(s)
     */
    error: (topic: string, message: string | string[]) => void;
    /**
     * Warning message (level: 2)
     * @param topic(string) - Log topic
     * @param message(string | string[]) - Message content(s)
     */
    warn: (topic: string, message: string | string[]) => void;
    /**
     * Info message (level: 3)
     * @param topic(string) - Log topic
     * @param message(string | string[]) - Message content(s)
     */
    info: (topic: string, message: string | string[]) => void;
    /**
     * Log message (info level: 3) - same as info
     * @param topic(string) - Log topic
     * @param message(string | string[]) - Message content(s)
     */
    log: (topic: string, message: string | string[]) => void;
    /**
     * Debug message (level: 4)
     * @param topic(string) - Log topic
     * @param message(string | string[]) - Message content(s)
     */
    debug: (topic: string, message: string | string[]) => void;
    /**
     * Log Level getter/setter
     */
    get level(): LogLevel;
    set level(level: LogLevel | undefined);
    /**
     * Enables topic groups at runtime (e.g. `connect`/`transport` when TrezorConnect logs are on).
     * Replaces the previous runtime selection; `--log-topics` still applies on top of it.
     */
    setEnabledTopicGroups: (groups: LogTopicGroup[]) => void;
    /**
     * Options getter/setter
     */
    get config(): Options;
    set config(options: Partial<Options> | undefined);
    /**
     * If logs are stored in memory, return array of logs
     */
    getLog: () => LogMessage[];
};

const logLevelSwitchValue = getSwitchValue('log-level');
const logLevelByEnv = isDevEnv ? 'debug' : 'info';
const getLogLevelDefault = (): LogLevel => {
    if (hasSwitch('silent')) return 'mute';

    return isLogLevel(logLevelSwitchValue) ? logLevelSwitchValue : logLevelByEnv;
};
const logLevelDefault = getLogLevelDefault();

type RepeatedLogMessage = LogMessage & {
    repetition?: number;
};
export class Logger implements ILogger {
    private stream?: Promise<fs.WriteStream | undefined>;
    private defaultOptions: Options;
    private options: Options;
    private logLevel = 0;
    private memory: LogMessage[] = [];
    private readonly enabledTopics: string[];
    private readonly excludedTopics: string[];
    private runtimeEnabledTopics: string[] = [];

    constructor(level?: LogLevel, options?: Partial<Options>) {
        const logLevel = level || logLevelDefault;

        this.logLevel = logLevels.indexOf(logLevel);
        this.enabledTopics = parseTopicSelection(getSwitchValue('log-topics'));
        this.excludedTopics = parseTopicSelection(getSwitchValue('log-topics-exclude'));

        const userDataDir = app?.getPath('userData');

        this.defaultOptions = {
            colors: true,
            writeToConsole: !hasSwitch('log-no-print'),
            writeToDisk: hasSwitch('log-write'),
            outputFile: getSwitchValue('log-file') || 'trezor-suite-log-%tt.txt',
            outputPath:
                getSwitchValue('log-path') || (userDataDir ? `${userDataDir}/logs` : process.cwd()),
            logFormat: '%dt - %lvl(%top): %rep%msg',
            dedupeTimeout: 500,
            writeToMemory: false,
            memoryCap: 1000,
        };

        this.options = {
            ...this.defaultOptions,
            ...options,
        };

        this.stream = this.prepareWriteStream(this.options);
    }

    private async prepareWriteStream({ writeToDisk, outputFile, outputPath }: Options) {
        if (this.logLevel > 0 && writeToDisk) {
            const stream = await this.stream;
            if (stream !== undefined) {
                // Do not create a new file if there is one currently open.
                return stream;
            }

            if (!outputFile) {
                this.error(
                    'logger',
                    `Can't write log to file because outputFile is not properly set (${outputFile})`,
                );

                return;
            }

            if (!outputPath) {
                this.error(
                    'logger',
                    `Can't write log to file because outputPath is not properly set (${outputPath})`,
                );

                return;
            }

            await ensureDirectoryExists(outputPath);

            return fs.createWriteStream(path.join(outputPath, this.format(outputFile)));
        }
        this.exit();
    }

    private logBasicInfo() {
        const buildInfo = getBuildInfo();
        this.info('build', buildInfo);

        const computerInfo = getComputerInfo();
        this.debug('computer', computerInfo);
    }

    private isTopicSuppressed(topic: string) {
        if (!isGroupedTopic(topic)) {
            return false;
        }

        if (matchesTopicSelectors(this.excludedTopics, topic)) {
            return true;
        }

        if (isDefaultEnabledTopic(topic)) {
            return false;
        }

        return (
            !matchesTopicSelectors(this.enabledTopics, topic) &&
            !matchesTopicSelectors(this.runtimeEnabledTopics, topic)
        );
    }

    private addMessage(level: LogLevel, topic: string, message: string | string[]) {
        // Errors stay visible, so a muted topic cannot hide a crashing subprocess.
        if (level !== 'error' && this.isTopicSuppressed(topic)) {
            return;
        }

        const { writeToConsole, writeToDisk, writeToMemory, logFormat } = this.options;

        if ((!writeToConsole && !writeToDisk && !writeToMemory) || !logFormat) {
            return;
        }

        const logLevel = logLevels.indexOf(level);
        if (this.logLevel < logLevel) {
            return;
        }

        const date = new Date();
        const messages: string[] = typeof message === 'string' ? [message] : message;
        messages.forEach(text => this.handleMessage({ level, topic, text, date }));
    }

    private dedupeMessage?: RepeatedLogMessage;
    private dedupeTimeout?: TimerId;

    private handleMessage(message: LogMessage) {
        if (!this.options.dedupeTimeout) {
            return this.write(message);
        }

        if (this.dedupeMessage) {
            if (
                this.dedupeMessage.level === message.level &&
                this.dedupeMessage.topic === message.topic &&
                this.dedupeMessage.text === message.text
            ) {
                this.dedupeMessage = {
                    ...message,
                    repetition: (this.dedupeMessage.repetition ?? 1) + 1,
                };
            } else {
                this.write(this.dedupeMessage);
                this.dedupeMessage = message;
            }
        } else {
            this.dedupeMessage = message;
        }

        clearTimeout(this.dedupeTimeout);
        this.dedupeTimeout = setTimeout(() => {
            if (this.dedupeMessage) {
                this.write(this.dedupeMessage);
                this.dedupeMessage = undefined;
            }
        }, this.options.dedupeTimeout);
    }

    private async write({ date, level, topic, text, repetition }: RepeatedLogMessage) {
        const message = this.format(this.options.logFormat, date, {
            lvl: level.toUpperCase(),
            top: topic,
            msg: text,
            rep: (repetition ?? 0) > 1 ? `(${repetition}x) ` : '',
        });

        // write to memory
        if (this.options.writeToMemory) {
            this.memory.push({ date, level, topic, text });
            if (this.memory.length > this.options.memoryCap) {
                this.memory.shift();
            }
        }

        if (this.options.writeToConsole) {
            console.log(this.options.colors ? this.color(level, message) : message);
        }

        const stream = await this.stream;
        if (stream !== undefined) {
            stream.write(`${message}\n`);
        }
    }

    private format(
        format: string,
        date: Date = new Date(),
        strings: { [key: string]: string } = {},
    ) {
        const params = {
            dt: date.toISOString(),
            ts: (+date).toString(),
            tt: (date.toISOString().split('.')[0] ?? '').replace(/:/g, '-'),
            ...strings,
        };

        return Object.entries(params).reduce(
            (message, [key, val]) => message.replace(`%${key}`, val),
            format,
        );
    }

    private color(level: LogLevel, message: string) {
        switch (level) {
            case 'error':
                return chalk.red(message.replace('ERROR', chalk.bold('ERROR')));
            case 'warn':
                return message.replace('WARN', chalk.bold.yellow('WARN'));
            case 'info':
                return message.replace('INFO', chalk.bold.blue('INFO'));
            case 'debug':
                return message.replace('DEBUG', chalk.bold.cyan('DEBUG'));
            default:
                return message;
        }
    }

    public async exit() {
        if (this.dedupeMessage) {
            this.write(this.dedupeMessage);
            this.dedupeMessage = undefined;
        }

        const stream = await this.stream;
        if (stream !== undefined) {
            stream.end();
        }
    }

    public error(topic: string, message: string | string[]) {
        this.addMessage('error', topic, message);
    }

    public warn(topic: string, message: string | string[]) {
        this.addMessage('warn', topic, message);
    }

    public info(topic: string, message: string | string[]) {
        this.addMessage('info', topic, message);
    }

    public log(topic: string, message: string | string[]) {
        this.addMessage('info', topic, message);
    }

    public debug(topic: string, message: string | string[]) {
        this.addMessage('debug', topic, message);
    }

    public setEnabledTopicGroups(groups: LogTopicGroup[]) {
        this.runtimeEnabledTopics = groups.flatMap(group => LOG_TOPIC_GROUPS[group]);
    }

    public get level(): LogLevel {
        return logLevels[this.logLevel] ?? 'mute';
    }

    public set level(level: LogLevel | undefined) {
        this.logLevel = logLevels.indexOf(level && isLogLevel(level) ? level : logLevelDefault);
    }

    public get config(): Options {
        return this.options;
    }

    public set config(options: Partial<Options> | undefined) {
        if (options) {
            this.options = {
                ...this.options,
                ...options,
            };
        } else {
            this.options = this.defaultOptions;
        }

        this.stream = this.prepareWriteStream(this.options);

        if (options?.writeToDisk) {
            this.logBasicInfo();
        }
    }

    public getLog() {
        return this.memory;
    }
}

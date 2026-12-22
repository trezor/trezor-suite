import type { ProcessOutputLine, ProcessOutputStream } from './BaseProcess';

const outputLevels: Record<string, ProcessOutputLine['level']> = {
    TRACE: 'debug',
    DEBUG: 'debug',
    INFO: 'info',
    WARN: 'warn',
    ERROR: 'error',
};

const rustLogLinePattern = /^\s*(TRACE|DEBUG|INFO|WARN|ERROR)\s+\S+\s*>\s?(.*)$/;

/**
 * pretty_env_logger writes ` INFO  target > message`. The desktop logger supplies its own level
 * and topic, so take the level from the prefix and drop the prefix (target included) from the text.
 */
export const parseRustLogLine = (line: string, stream: ProcessOutputStream): ProcessOutputLine => {
    const match = rustLogLinePattern.exec(line);
    const level = match?.[1] ? outputLevels[match[1]] : undefined;

    if (level) {
        return { level, message: match?.[2] ?? '' };
    }

    return { level: stream === 'stderr' ? 'error' : 'info', message: line };
};

// These point to a mistake in the code, so their message is logged too.
const ENGINE_ERROR_NAMES = ['TypeError', 'ReferenceError'];

// V8 and Hermes put the message in front of the frames, so only the frames are kept.
const STACK_FRAME = /^\s+at .+:\d+:\d+\)?$|^[^@]*@\S+:\d+:\d+$/;

/**
 * What to pass to `console.error` for a caught error: a fixed text that ends with the error's code or name.
 * An `Error` keeps its stack.
 */
export const getLoggableError = (text: string, error: unknown, code?: string): Error | string => {
    const { name = 'unknown error', message }: Partial<Error> = Object(error);
    const reason = ENGINE_ERROR_NAMES.includes(name) ? `${name}: ${message}` : (code ?? name);
    const loggedText = `${text}: ${reason}`;

    if (!(error instanceof Error)) return loggedText;

    const frames = error.stack?.split('\n').filter(line => STACK_FRAME.test(line)) ?? [];
    const loggableError = new Error(loggedText);
    loggableError.name = name;
    loggableError.stack = [`${name}: ${loggedText}`, ...frames].join('\n');

    return loggableError;
};

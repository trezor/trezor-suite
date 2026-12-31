// Custom names and even engine-generated messages can include input values.
const ERROR_NAMES = new Set([
    'AbortError',
    'AggregateError',
    'Error',
    'EvalError',
    'RangeError',
    'ReferenceError',
    'SolanaError',
    'SyntaxError',
    'TimeoutError',
    'TypeError',
    'URIError',
]);

// V8 and Hermes put the message in front of the frames, so only the frames are kept.
const STACK_FRAME = /^\s+at .+:\d+:\d+\)?$|^[^@]*@\S+:\d+:\d+$/;

/**
 * What to pass to `console.error` for a caught error: a fixed text that ends with the error's code or name.
 * An `Error` keeps its stack.
 */
export const getLoggableError = (text: string, error: unknown, code?: string): Error | string => {
    if (!(error instanceof Error)) return `${text}: ${code ?? 'unknown error'}`;

    const name = ERROR_NAMES.has(error.name) ? error.name : 'Error';
    const loggedText = `${text}: ${code ?? name}`;

    // A multiline message can itself contain lines that look like frames.
    const stack = typeof error.stack === 'string' ? error.stack : '';
    const header = `${error.name}: ${error.message}`;
    const trace = stack.startsWith(header) ? stack.slice(header.length) : stack;
    const frames = trace.split('\n').filter(line => STACK_FRAME.test(line));
    const loggableError = new Error(loggedText);
    loggableError.name = name;
    loggableError.stack = [`${name}: ${loggedText}`, ...frames].join('\n');

    return loggableError;
};

export type FormatterProps<TInput> = {
    value: TInput;
};

/** Use inline masking when the formatter sits inside a line of native text. */
export type DiscreetMode = 'auto' | 'inline' | 'disabled';

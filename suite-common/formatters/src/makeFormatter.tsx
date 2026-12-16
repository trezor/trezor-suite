import { type JSX, useContext } from 'react';

import { DISCREET_PLACEHOLDER, RedactNumbersContext } from '@suite-common/discreet-mode';

export type DataContext = Record<string, unknown>;

interface FormatDefinition<TInput, TOutput, TDataContext extends DataContext> {
    (
        /** Value to format. */
        value: TInput,
        /** Additional data context to be used by the formatter. */
        dataContext: Partial<TDataContext>,
        /** Whether a component above has requested to redact the numbers for discreet mode */
        shouldRedactNumbers?: boolean,
    ): TOutput;
}

interface FormatMethod<TInput, TOutput, TDataContext extends DataContext> {
    (
        /** Value to format. */
        value: TInput,
        /** Additional data context the formatter might find useful. */
        dataContext?: Partial<TDataContext>,
    ): TOutput;
}

type FormatterProps<TInput, TDataContext extends DataContext> = {
    /** Value to format. */
    value: TInput;
} & Partial<TDataContext>;

export interface Formatter<TInput, TOutput, TDataContext extends DataContext = DataContext> {
    /** Formats a value. */
    format: FormatMethod<TInput, TOutput, TDataContext>;
    (props: FormatterProps<TInput, TDataContext>): JSX.Element;
    /** Name of the formatter for easier debugging and profiling. */
    displayName?: string;
}

/**
 * Creates a new formatter.
 *
 * @param format Function used to format the value.
 * @param displayName
 */
export const makeFormatter = <TInput, TOutput, TDataContext extends DataContext = DataContext>(
    format: FormatDefinition<TInput, TOutput, TDataContext>,
    displayName = 'Formatter',
): Formatter<TInput, TOutput, TDataContext> => {
    const FormatterComponent: Formatter<TInput, TOutput, TDataContext> = props => {
        const context = useContext(RedactNumbersContext);
        const result = format(props.value, props, context?.shouldRedactNumbers ?? false);
        const AmountMask = context?.AmountMask;

        if (
            context?.shouldRedactNumbers &&
            AmountMask &&
            typeof result === 'string' &&
            result.includes(DISCREET_PLACEHOLDER)
        ) {
            return (
                <AmountMask getValue={() => String(format(props.value, props))} template={result} />
            );
        }

        return <>{result}</>;
    };
    FormatterComponent.displayName = displayName;

    FormatterComponent.format = (value, dataContext = {}) => format(value, dataContext);

    return FormatterComponent;
};

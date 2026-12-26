import styled from 'styled-components';

import { type TypedDataLine } from '@trezor/network-ethereum-suite-common';

// Differs from the two characters by which a nested field is indented.
const WRAPPED_LINE_INDENT = 4;
// Keeps room for the value of a deeply nested field in a narrow window.
const MAX_WRAPPED_LINE_INDENT = 20;

const Line = styled.span<{ $wrappedLineIndent: number }>`
    display: block;
    padding-left: ${({ $wrappedLineIndent }) => $wrappedLineIndent}ch;
    text-indent: -${({ $wrappedLineIndent }) => $wrappedLineIndent}ch;
`;

// Isolated, so that right-to-left text does not swap a label with its value.
const Label = styled.span`
    color: ${({ theme }) => theme.contentSecondary};
    unicode-bidi: isolate;
`;

const Value = styled.span`
    unicode-bidi: isolate;
`;

type TypedDataLinesProps = {
    lines: TypedDataLine[];
};

/** Shows each field on a line of its own. A long value wraps under its label, further indented. */
export const TypedDataLines = ({ lines }: TypedDataLinesProps) =>
    lines.map(({ prefix, label, value }, index) => (
        <Line
            key={index}
            $wrappedLineIndent={Math.min(
                prefix.length + WRAPPED_LINE_INDENT,
                MAX_WRAPPED_LINE_INDENT,
            )}
        >
            {prefix}
            {label !== undefined && <Label>{label}:</Label>}
            {label !== undefined && value !== undefined && ' '}
            {value !== undefined && <Value>{value}</Value>}
        </Line>
    ));

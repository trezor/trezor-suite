// A line break inside a value would start a line that reads as another field. The backslash is
// escaped too, so that an escaped character and the same escape typed as text look different.
const CHARACTERS_TO_ESCAPE = /[\\\p{Cc}\p{Zl}\p{Zp}]/gu;
// JSON.stringify escapes the backslash, the quote and the C0 controls itself. Escaping its escapes
// again would show backslashes that the value does not hold.
const CHARACTERS_TO_ESCAPE_IN_JSON = /[\p{Cc}\p{Zl}\p{Zp}]/gu;

const SHORT_ESCAPES: Record<string, string> = {
    '\\': '\\\\',
    '\n': '\\n',
    '\r': '\\r',
    '\t': '\\t',
};

const escapeCharacters = (text: string, charactersToEscape = CHARACTERS_TO_ESCAPE) =>
    text.replace(
        charactersToEscape,
        character =>
            SHORT_ESCAPES[character] ??
            `\\u${character.charCodeAt(0).toString(16).padStart(4, '0')}`,
    );

// Structs in typed data nest a few levels. Anything deeper can only sit in keys that `types` does not
// declare, and it is shown as one line of JSON so that thousands of levels cannot exhaust the stack.
const MAX_LINES_DEPTH = 32;

const isNonEmptyObject = (value: unknown): value is object =>
    typeof value === 'object' && value !== null && Object.keys(value).length > 0;

const formatTypedDataLeaf = (value: unknown) => {
    if (Array.isArray(value)) {
        return '[]';
    }

    if (typeof value === 'object' && value !== null) {
        return '{}';
    }

    return escapeCharacters(String(value));
};

const indentLine = (line: string) => `  ${line}`;

// Typed data is shown as `key: value` lines without JSON quotes and braces, as the device shows it.
// Stripping that punctuation out of the JSON text also dropped it from inside the values, so the
// lines are built from the parsed data instead.
const getTypedDataLines = (value: unknown, depth = 0): string[] => {
    if (!isNonEmptyObject(value)) {
        return [formatTypedDataLeaf(value)];
    }

    if (depth > MAX_LINES_DEPTH) {
        return [escapeCharacters(JSON.stringify(value), CHARACTERS_TO_ESCAPE_IN_JSON)];
    }

    if (Array.isArray(value)) {
        return value.flatMap(item =>
            getTypedDataLines(item, depth + 1).map((line, index) =>
                index === 0 ? `- ${line}` : indentLine(line),
            ),
        );
    }

    return Object.entries(value).flatMap(([key, item]) => {
        const label = `${escapeCharacters(key)}:`;

        return isNonEmptyObject(item)
            ? [label, ...getTypedDataLines(item, depth + 1).map(indentLine)]
            : [`${label} ${formatTypedDataLeaf(item)}`];
    });
};

export const formatTypedData = (value: unknown) => getTypedDataLines(value).join('\n');

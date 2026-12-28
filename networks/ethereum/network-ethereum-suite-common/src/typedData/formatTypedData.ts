import { type EthereumSignTypedDataTypes } from '@trezor/connect-common';
import { getOwnValue, hasProp } from '@trezor/utils';

type Field = { name: string; type: string; value: unknown };

const ARRAY_TYPE = /^(.*)\[(\d*)\]$/;
const ATOMIC_TYPE = /^(u?int\d*|bytes\d*|string|address|bool)$/;

// Shows control and format characters, such as line breaks and bidi marks, as escapes, so that a field
// stays on its own line. Backslashes are doubled first, so that typed text never looks like an escape.
const escapeText = (text: string) =>
    text
        .replaceAll('\\', '\\\\')
        .replace(/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/gu, character =>
            character === '\n' ? '\\n' : `\\u{${character.codePointAt(0)?.toString(16)}}`,
        );

const formatLeaf = ({ type, value }: Field) => {
    // Connect sends a bool by its truthiness, so any non-empty string is true.
    if (type === 'bool') return String(Boolean(value));

    return escapeText(typeof value === 'object' ? JSON.stringify(value) : String(value));
};

const getStructFields = (types: EthereumSignTypedDataTypes, typeName: string, value: unknown) =>
    getOwnValue(types, typeName)?.flatMap(({ name, type }) =>
        hasProp(value, name) ? [{ name, type, value: value[name] }] : [],
    );

const getNestedFields = (types: EthereumSignTypedDataTypes, { type, value }: Field) => {
    const [, itemType, size] = ARRAY_TYPE.exec(type) ?? [];

    if (itemType !== undefined && Array.isArray(value)) {
        return value
            .slice(0, Number(size) || undefined)
            .map((item, index) => ({ name: String(index), type: itemType, value: item }));
    }

    return ATOMIC_TYPE.test(type) ? undefined : getStructFields(types, type, value);
};

const getLines = (types: EthereumSignTypedDataTypes, fields: Field[]): string[] =>
    fields.flatMap(field => {
        const label = `${escapeText(field.name)}:`;
        const nestedFields = getNestedFields(types, field);

        return nestedFields
            ? [label, ...getLines(types, nestedFields).map(line => `  ${line}`)]
            : [`${label} ${formatLeaf(field)}`];
    });

/**
 * Formats an EIP-712 struct as `key: value` lines. Follows `types`, as Connect does when it sends the
 * data to the device, because the device neither shows nor signs a key that `types` does not declare.
 */
export const formatTypedData = (
    types: EthereumSignTypedDataTypes,
    typeName: string,
    value: unknown,
) => getLines(types, getStructFields(types, typeName, value) ?? []).join('\n');

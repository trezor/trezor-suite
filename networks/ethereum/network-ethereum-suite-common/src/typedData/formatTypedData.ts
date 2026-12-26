import { checksumAddress } from 'viem';

import { type EthereumSignTypedDataTypes } from '@trezor/connect-common';
import { BigNumber, type BigNumberValue, isHex } from '@trezor/utils';

import { padLeftEven } from '../ethUtils';

// A line break inside a value would start a line that reads as another field. A format character
// is invisible or, as a bidi control, reorders the text after it, and a default-ignorable character
// such as a variation selector or a Hangul filler renders as nothing, so the review would show
// another value than the device signs. The backslash is escaped too, so that an escaped character
// and the same escape typed as text look different.
const CHARACTERS_TO_ESCAPE = /[\\\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/gu;
// JSON.stringify escapes the backslash, the quote and the C0 controls itself. Escaping its escapes
// again would show backslashes that the value does not hold.
const CHARACTERS_TO_ESCAPE_IN_JSON = /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}\p{Default_Ignorable_Code_Point}]/gu;

const SHORT_ESCAPES: Record<string, string> = {
    '\\': '\\\\',
    '\n': '\\n',
    '\r': '\\r',
    '\t': '\\t',
};

// A format character above U+FFFF, such as a tag character, is escaped as its surrogate pair.
const toUnicodeEscape = (character: string) =>
    Array.from(
        { length: character.length },
        (_, index) => `\\u${character.charCodeAt(index).toString(16).padStart(4, '0')}`,
    ).join('');

const escapeCharacters = (text: string, charactersToEscape = CHARACTERS_TO_ESCAPE) =>
    text.replace(
        charactersToEscape,
        character => SHORT_ESCAPES[character] ?? toUnicodeEscape(character),
    );

type TypedDataMembers = EthereumSignTypedDataTypes['EIP712Domain'];

export type TypedData = {
    types: EthereumSignTypedDataTypes;
    primaryType: string;
    domain: { chainId?: unknown };
    message: unknown;
};

// A leaf value is shown on its label's line, whole.
type TypedDataType =
    | { kind: 'array'; entryTypeName: string; size: number | undefined }
    | { kind: 'struct'; members: TypedDataMembers }
    | { kind: 'leaf'; typeName?: string };

type DeclaredMember = { index: number; typeName: string; type: TypedDataType };

// Each type and each struct's member lookup is resolved once, however many values of it the data
// holds, so the work stays linear in the data.
type TypedDataContext = {
    types: EthereumSignTypedDataTypes;
    memberTypes: Map<string, TypedDataType>;
    declaredMembers: Map<TypedDataMembers, Map<string, DeclaredMember>>;
};

// A struct type may refer to itself, so typed data can nest as deep as its JSON does. Past this
// depth a value is shown as one line of its JSON, undeclared keys included, so that thousands of
// levels cannot exhaust the stack.
const MAX_LINES_DEPTH = 32;

const ARRAY_TYPE = /^(.*)\[([0-9]*)\]$/;
const ATOMIC_TYPE = /^(u?int[0-9]*|bytes[0-9]*|string|bool|address)$/;

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    typeof value === 'object' && value !== null && !Array.isArray(value);

const getStructType = (types: EthereumSignTypedDataTypes, typeName: string): TypedDataType => {
    const members = Object.hasOwn(types, typeName) ? types[typeName] : undefined;

    return members ? { kind: 'struct', members } : { kind: 'leaf' };
};

// Connect resolves a member type in this order. The device asks only for the first n items of a
// `Type[n]` array, while `Type[0]` counts as dynamic, as in Connect.
const resolveMemberType = (types: EthereumSignTypedDataTypes, typeName: string): TypedDataType => {
    const arrayMatch = ARRAY_TYPE.exec(typeName);
    if (arrayMatch) {
        return {
            kind: 'array',
            entryTypeName: arrayMatch[1] ?? '',
            size: parseInt(arrayMatch[2] ?? '', 10) || undefined,
        };
    }

    return ATOMIC_TYPE.test(typeName) ? { kind: 'leaf', typeName } : getStructType(types, typeName);
};

const getMemberType = (context: TypedDataContext, typeName: string) => {
    const cachedType = context.memberTypes.get(typeName);
    if (cachedType) {
        return cachedType;
    }

    const memberType = resolveMemberType(context.types, typeName);
    context.memberTypes.set(typeName, memberType);

    return memberType;
};

const getDeclaredMembers = (context: TypedDataContext, members: TypedDataMembers) => {
    const cachedMembers = context.declaredMembers.get(members);
    if (cachedMembers) {
        return cachedMembers;
    }

    const declaredMembers = new Map<string, DeclaredMember>();
    members.forEach(({ name, type: typeName }, index) => {
        const declaredMember = declaredMembers.get(name);
        if (!declaredMember) {
            declaredMembers.set(name, {
                index,
                typeName,
                type: getMemberType(context, typeName),
            });
        } else if (declaredMember.typeName !== typeName) {
            // Connect sends the device the value of a repeated name once for every declaration. Under
            // one type it is shown once; under different types it is shown whole, as one line.
            declaredMembers.set(name, { ...declaredMember, type: { kind: 'leaf' } });
        }
    });
    context.declaredMembers.set(members, declaredMembers);

    return declaredMembers;
};

// A value that does not fit its type is shown whole: Connect still sends the device something.
const formatRawValue = (value: unknown) =>
    typeof value === 'object' && value !== null
        ? escapeCharacters(JSON.stringify(value), CHARACTERS_TO_ESCAPE_IN_JSON)
        : escapeCharacters(String(value));

const INTEGER_TYPE = /^u?int[0-9]*$/;
const ADDRESS_HEX_LENGTH = 40;
const INTEGER_LIMIT = new BigNumber(2).pow(256);

// Without the limit, a value such as 1e999999999 would be written out in full.
const decodeInteger = (value: BigNumberValue) => {
    const integer = new BigNumber(value);

    return integer.isInteger() && integer.abs().lt(INTEGER_LIMIT) ? integer.toFixed() : undefined;
};

// Connect takes hex digits, with or without 0x, as bytes and any other string as UTF-8 text.
const decodeBytes = (typeName: string, value: string) => {
    const digits = value.replace(/^0x/i, '');
    const hex = isHex(digits, { prefix: 'prohibited' })
        ? padLeftEven(digits).toLowerCase()
        : Buffer.from(value, 'utf8').toString('hex');

    return typeName === 'address' && hex.length === ADDRESS_HEX_LENGTH
        ? checksumAddress(`0x${hex}`)
        : `0x${hex}`;
};

// Connect sends the device only the length of a list, as uint16, whatever type its field has.
const decodeListLength = (typeName: string, length: number) => {
    if (INTEGER_TYPE.test(typeName)) {
        return String(length);
    }

    const hex = length.toString(16).padStart(4, '0');

    return typeName === 'string' ? Buffer.from(hex, 'hex').toString('utf8') : `0x${hex}`;
};

// The JSON form of a Buffer, in which Connect also writes other binary data. With any further key,
// such as `length`, Connect may read other bytes from it.
const isSerializedBuffer = (value: unknown): value is { type: 'Buffer'; data: number[] } =>
    isPlainObject(value) &&
    value.type === 'Buffer' &&
    Array.isArray(value.data) &&
    Object.keys(value).length === 2;

const decodeBuffer = (typeName: string, data: number[]) => {
    if (typeName === 'string') {
        return Buffer.from(data).toString('utf8');
    }

    // Connect takes a number from the bytes written as `1,2`, so only a single byte makes one.
    return INTEGER_TYPE.test(typeName)
        ? decodeInteger(data.join(','))
        : decodeBytes(typeName, `0x${Buffer.from(data).toString('hex')}`);
};

// Connect encodes a value by its declared type and the device shows what it decodes from that, so
// `0x10` in a `uint8` is 16 and `hello` in a `bytes` is 0x68656c6c6f. Returns undefined for a value
// that needs no decoding or that Connect cannot encode, on which the call fails.
const decodeTypedDataLeaf = (typeName: string, value: unknown) => {
    // Connect sends a bool by its truthiness, so the string "false" is signed as true.
    if (typeName === 'bool') {
        return String(Boolean(value));
    }

    if (Array.isArray(value)) {
        return decodeListLength(typeName, value.length);
    }

    if (isSerializedBuffer(value)) {
        return decodeBuffer(typeName, value.data);
    }

    if (INTEGER_TYPE.test(typeName)) {
        return typeof value === 'string' || typeof value === 'number'
            ? decodeInteger(value)
            : undefined;
    }

    return typeName !== 'string' && typeof value === 'string'
        ? decodeBytes(typeName, value)
        : undefined;
};

const formatTypedDataLeaf = (typeName: string | undefined, value: unknown) =>
    formatRawValue((typeName && decodeTypedDataLeaf(typeName, value)) ?? value);

// `prefix` holds the indentation and the `- ` of list items. A line has a label, a value or both.
export type TypedDataLine = { prefix: string; label?: string; value?: string };

const addPrefix = (prefix: string, line: TypedDataLine) => ({
    ...line,
    prefix: `${prefix}${line.prefix}`,
});

const toLines = (formattedValue: string | TypedDataLine[]): TypedDataLine[] =>
    typeof formattedValue === 'string' ? [{ prefix: '', value: formattedValue }] : formattedValue;

// Typed data is shown as `key: value` lines without JSON quotes and braces, as the device shows it.
// The lines follow `types`, as Connect does when it sends the data to the device: a key that `types`
// does not declare is neither signed nor shown there.
// Returns the text that follows a value's label, or the lines shown under it.
const formatTypedDataValue = (
    context: TypedDataContext,
    type: TypedDataType,
    value: unknown,
    depth: number,
): string | TypedDataLine[] => {
    // The device asks for no value of a struct without members, so what the data holds is not shown.
    if (type.kind === 'struct' && type.members.length === 0) {
        return '{}';
    }

    if (type.kind === 'leaf') {
        return formatTypedDataLeaf(type.typeName, value);
    }

    if (depth > MAX_LINES_DEPTH) {
        return formatRawValue(value);
    }

    if (type.kind === 'array') {
        if (!Array.isArray(value) || value.length === 0) {
            return formatRawValue(value);
        }

        const entryType = getMemberType(context, type.entryTypeName);

        return value
            .slice(0, type.size)
            .flatMap(item =>
                toLines(formatTypedDataValue(context, entryType, item, depth + 1)).map(
                    (line, index) => addPrefix(index === 0 ? '- ' : '  ', line),
                ),
            );
    }

    if (!isPlainObject(value)) {
        return formatRawValue(value);
    }

    const declaredMembers = getDeclaredMembers(context, type.members);

    // A declared member the data lacks is not shown either: Connect fails the call on it.
    const lines = Object.keys(value)
        .flatMap(name => {
            const member = declaredMembers.get(name);

            return member ? [{ name, ...member }] : [];
        })
        .toSorted((a, b) => a.index - b.index)
        .flatMap(({ name, type: memberType }) => {
            const label = escapeCharacters(name);
            const formattedValue = formatTypedDataValue(
                context,
                memberType,
                value[name],
                depth + 1,
            );

            return typeof formattedValue === 'string'
                ? [{ prefix: '', label, value: formattedValue }]
                : [{ prefix: '', label }, ...formattedValue.map(line => addPrefix('  ', line))];
        });

    return lines.length > 0 ? lines : '{}';
};

// Connect and the device take the domain and the primary type as struct names, whatever they
// look like, so `uint256` or `Mail[]` there still names a struct.
export const getTypedDataStructLines = (
    types: EthereumSignTypedDataTypes,
    typeName: string,
    value: unknown,
) => {
    const context: TypedDataContext = { types, memberTypes: new Map(), declaredMembers: new Map() };

    return toLines(formatTypedDataValue(context, getStructType(types, typeName), value, 0));
};

// With `EIP712Domain` as the primary type the device signs the domain alone and ignores the message.
export const getTypedMessageLines = ({ types, primaryType, message }: TypedData) =>
    primaryType === 'EIP712Domain' ? [] : getTypedDataStructLines(types, primaryType, message);

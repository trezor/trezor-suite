// origin: https://github.com/trezor/connect/blob/develop/src/js/utils/formatUtils.js

export const hasHexPrefix = (str: string) => str.slice(0, 2).toLowerCase() === '0x';

export const stripHexPrefix = (str: string) => (hasHexPrefix(str) ? str.slice(2) : str);

export const addHexPrefix = (str: string): `0x${string}` =>
    str !== undefined && !hasHexPrefix(str) ? `0x${str}` : (str as `0x${string}`);

// from (isHexString) https://github.com/ethjs/ethjs-util/blob/master/src/index.js
export const isHexString = (value: string) =>
    typeof value === 'string' && value.match(/^(0x|0X)?[0-9A-Fa-f]*$/);

// from (toBuffer) https://github.com/ethereumjs/ethereumjs-util/blob/master/index.js
export const messageToBuffer = (message: string) => {
    if (isHexString(message)) {
        let clean = stripHexPrefix(message);
        // pad left even
        if (clean.length % 2 !== 0) {
            clean = `0${clean}`;
        }

        return Buffer.from(clean, 'hex');
    } else {
        return Buffer.from(message, 'utf8');
    }
};

export const messageToHex = (message: string) => messageToBuffer(message).toString('hex');

export const hexToText = (hex: string) => {
    const text = messageToBuffer(hex).toString('utf8');

    // U+FFFD is the replacement character for invalid UTF-8 sequences
    // If we find it, return the hex original string
    return /[\uFFFD]/.test(text) ? hex : text;
};

export const deepTransform = <V>(transform: (str: string) => V) => {
    const recursion = <T>(value: T): DeepTransformed<T, V> => {
        if (typeof value === 'string') {
            return transform(value) as DeepTransformed<T, V>;
        }
        if (Array.isArray(value)) {
            return value.map(recursion) as DeepTransformed<T, V>;
        }
        if (value && typeof value === 'object') {
            return Object.entries(value).reduce(
                (obj, [k, v]) => ({ ...obj, [k]: recursion(v) }),
                {},
            ) as DeepTransformed<T, V>;
        }

        return value as DeepTransformed<T, V>;
    };

    return recursion;
};

type DeepTransformed<T, V> = T extends string
    ? V
    : T extends (infer U)[]
      ? DeepTransformed<U, V>[]
      : T extends object
        ? { [K in keyof T]: DeepTransformed<T[K], V> }
        : T;

// Trezor firmware draws only ASCII, plus a few Latin letters when a language pack is installed.
// Any other character, typographic punctuation included, is shown as a placeholder glyph.
// Other non-ASCII characters are kept: the device may be able to draw them.
// https://github.com/trezor/trezor-suite/pull/21835
const TYPOGRAPHIC_REPLACEMENTS: [RegExp, string][] = [
    [/[\u2010-\u2015\u2212]/g, '-'], // hyphens, en and em dashes, horizontal bar, minus sign
    [/[\u2018\u2019\u201A\u201B]/g, "'"],
    [/[\u201C\u201D\u201E\u201F]/g, '"'],
    [/\u2026/g, '...'],
    [/[\p{Cc}\p{Z}]/gu, ' '], // control characters, NBSP and other unicode spaces
];

export const sanitizeString = (value?: string) => {
    if (typeof value === 'string') {
        return TYPOGRAPHIC_REPLACEMENTS.reduce(
            (result, [pattern, replacement]) => result.replace(pattern, replacement),
            value,
        )
            .replace(/ +/g, ' ')
            .trim();
    }
};

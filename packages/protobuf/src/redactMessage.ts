import {
    REDACTED_FIELD_NAMES,
    REDACTED_FIELD_NAME_PATTERNS,
    REDACTED_MESSAGE_PATTERNS,
    REDACTED_PLACEHOLDER,
} from './redactionPolicy';

// One expression instead of a list of them, as every field of every logged message is tested.
const REDACTED_FIELD_NAME_PATTERN = new RegExp(
    REDACTED_FIELD_NAME_PATTERNS.map(pattern => pattern.source).join('|'),
);

// Checks the tag instead of the prototype, which differs between realms. Buffers, typed arrays and
// dates are values of a field, not messages, so they are not walked.
const isPlainObject = (value: unknown): value is Record<string, unknown> =>
    Object.prototype.toString.call(value) === '[object Object]';

const isMessageNameRedacted = (messageName: string) =>
    REDACTED_MESSAGE_PATTERNS.some(pattern => pattern.test(messageName));

const isFieldNameRedacted = (fieldName: string) =>
    REDACTED_FIELD_NAMES.has(fieldName) || REDACTED_FIELD_NAME_PATTERN.test(fieldName);

const redactValue = (value: unknown): unknown => {
    if (Array.isArray(value)) {
        return value.map(item => redactValue(item));
    }

    if (!isPlainObject(value)) {
        return value;
    }

    return Object.fromEntries(
        Object.entries(value).map(([fieldName, fieldValue]): [string, unknown] => {
            // Absence is not a secret, and an unset optional field helps to read a log.
            if (fieldValue === null || fieldValue === undefined) {
                return [fieldName, fieldValue];
            }

            // A flag cannot hold a secret, and it is what makes `passphrase_protection: true` readable.
            if (typeof fieldValue !== 'boolean' && isFieldNameRedacted(fieldName)) {
                return [fieldName, REDACTED_PLACEHOLDER];
            }

            return [fieldName, redactValue(fieldValue)];
        }),
    );
};

/**
 * Returns a copy of a message payload that is safe to log, for the message of the given name. The
 * payload itself is never modified, as it is the object that is sent to the device.
 *
 * Works on the plain object only, no protobuf schema is involved. Fails closed: a payload that cannot
 * be walked is replaced as a whole.
 */
export const redactMessage = (messageName: string, data: unknown): unknown => {
    // A payload is arbitrary runtime data (getters, cycles), so a failure here cannot be predicted
    // or typed. Logging must never throw, and what cannot be walked cannot be proven safe.
    try {
        if (isMessageNameRedacted(messageName)) {
            return REDACTED_PLACEHOLDER;
        }

        if (data === null || data === undefined) {
            return data;
        }

        if (!isPlainObject(data)) {
            return REDACTED_PLACEHOLDER;
        }

        return redactValue(data);
    } catch {
        return REDACTED_PLACEHOLDER;
    }
};

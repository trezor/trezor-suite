import { messageContextSchema, messagePreferencesSchema } from '@suite/desktop-app-api';
// eslint-disable-next-line local-rules/no-package-deep-imports -- Use the shared JSON schema without loading the UI package in main.
import schema from '@suite-common/message-system/schema/config.schema.v1.json';
import type { MessageContext, MessageIntent } from '@suite-common/message-system-core';
import { validateJsonSchema } from '@trezor/node-utils';

export const isValidContext = (value: MessageContext) =>
    messageContextSchema.safeParse(value).success;

type Additions = { manualMessages?: unknown[]; manualExperiments?: unknown[] };
const validAdditions = ({ manualMessages = [], manualExperiments = [] }: Additions) => {
    if (!Array.isArray(manualMessages) || !Array.isArray(manualExperiments)) return false;
    if (!manualMessages.length && !manualExperiments.length) return true;
    try {
        validateJsonSchema(
            JSON.stringify({
                version: 1,
                sequence: 1,
                timestamp: '1970-01-01T00:00:00Z',
                actions: manualMessages,
                experiments: manualExperiments,
            }),
            JSON.stringify(schema),
        );

        return true;
    } catch {
        return false;
    }
};

export const readPreferences = (input: unknown) => {
    const result = messagePreferencesSchema.safeParse(input);
    if (!result.success) throw new Error('Invalid preferences');

    return result.data;
};

export const isValidIntent = (intent: MessageIntent) => {
    if (!intent) return false;
    const { kind, payload } = intent;
    switch (kind) {
        case 'addMessage':
            return validAdditions({ manualMessages: [payload] });
        case 'addExperiment':
            return validAdditions({ manualExperiments: [payload] });
        case 'setConfigSource':
            return payload === 'remote' || payload === 'local';
        case 'dismissMessage':
            return (
                typeof payload?.id === 'string' &&
                ['feature', 'banner', 'modal', 'context'].includes(payload.category)
            );
        case 'setExperimentInclusionOverride':
            return (
                typeof payload?.id === 'string' &&
                Number.isInteger(payload.inclusion) &&
                payload.inclusion >= 0 &&
                payload.inclusion < 100
            );
        case 'removeMessage':
        case 'removeExperiment':
        case 'clearExperimentInclusionOverride':
            return typeof payload === 'string';
        default:
            return false;
    }
};

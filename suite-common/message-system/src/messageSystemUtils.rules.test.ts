import {
    type ConditionEvaluationParams,
    type MessageContext,
    validateConditions,
} from '@suite-common/message-system-core';

describe('message rule inputs', () => {
    const context: MessageContext = {
        settings: { tor: false, enabledNetworks: [] },
        countryCode: null,
    };
    const params: ConditionEvaluationParams = {
        now: Date.parse('2025-01-01T00:00:00Z'),
        platform: {
            suiteEnvironment: 'web',
            suiteVersion: '25.1.0',
            commitHash: undefined,
            browserName: 'chrome',
            browserVersion: '130.0',
            osName: 'macos',
            osVersion: undefined,
        },
        context,
    };

    it('uses the supplied time at both inclusive boundaries', () => {
        const duration = { from: '2025-01-01T00:00:00Z', to: '2025-01-01T00:00:00Z' };

        expect(validateConditions({ duration }, params)).toBe(true);
        expect(validateConditions({ duration }, { ...params, now: params.now + 1 })).toBe(false);
    });

    it('uses only the supplied browser and transport facts', () => {
        const condition = {
            browser: { chrome: '130', firefox: '!', chromium: '!' },
            transport: { bridge: '2', webusbplugin: '!' },
        };

        expect(validateConditions(condition, params)).toBe(false);
        expect(
            validateConditions(condition, {
                ...params,
                context: {
                    ...context,
                    transports: [{ type: 'BridgeTransport', version: '2.0.0' }],
                },
            }),
        ).toBe(true);
    });

    it('requires observed absence for an empty device list', () => {
        const unknown = { ...params, context: undefined };

        expect(validateConditions({}, unknown)).toBe(true);
        expect(validateConditions({ devices: [] }, unknown)).toBe(false);
        expect(validateConditions({ settings: [{ tor: false }] }, unknown)).toBe(false);
        expect(validateConditions({ devices: [] }, params)).toBe(true);
    });

    it('rejects WebUSB with an empty version even for a wildcard', () => {
        const transport = { bridge: '!', webusbplugin: '*', WebUsbTransport: '*' };

        expect(
            validateConditions(
                { transport },
                {
                    ...params,
                    context: { ...context, transports: [{ type: 'WebUsbTransport', version: '' }] },
                },
            ),
        ).toBe(false);
    });
});

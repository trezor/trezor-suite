import { validJws } from '@suite-common/message-system/mocks';

import { isValidContext, isValidIntent, readPreferences } from './messageSystemInput';

describe('message client input', () => {
    it('rejects injected config and evaluated fields', () => {
        const forged = {
            signedConfig: validJws,
            config: { sequence: 42 },
            currentSequence: 1,
            validExperiments: ['forged'],
        };
        expect(() =>
            readPreferences({ ...forged, configSource: 'remote', dismissedMessages: {} }),
        ).toThrow();
        expect(
            isValidIntent({
                kind: 'setExperimentInclusionOverride',
                payload: { id: 'test', inclusion: 100 },
            }),
        ).toBe(false);
    });
    it('rejects invalid additions and extra context fields', () => {
        const context = { settings: { tor: false, enabledNetworks: [] }, countryCode: null };
        const extra = { ...context, platform: {} };
        expect(isValidContext(context)).toBe(true);
        expect(isValidContext(extra)).toBe(false);
        expect(
            isValidIntent({
                kind: 'addExperiment',
                payload: { conditions: [], experiment: { id: 'test', name: 'test', groups: [] } },
            }),
        ).toBe(false);
    });
});

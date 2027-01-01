import { validJws } from '@suite-common/message-system/mocks';

import { isValidContext, isValidIntent, readPreferences } from './messageSystemInput';

describe('message client input', () => {
    it('ignores injected config, cache and evaluated fields', () => {
        const forged = {
            signedConfig: validJws,
            config: { sequence: 42 },
            currentSequence: 1,
            validExperiments: ['forged'],
        };
        expect(readPreferences(forged)).toEqual({ currentSequence: 1 });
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

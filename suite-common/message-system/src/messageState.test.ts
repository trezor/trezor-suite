import {
    applyMessageIntent,
    applyVerifiedConfig,
    messageSystemInitialState,
} from '@suite-common/message-system-core';
import { testMocks } from '@suite-common/test-utils';

describe('message state transitions', () => {
    const config = testMocks.getMessageSystemConfig();
    const initial = { ...messageSystemInitialState, config };
    const action = config.actions[0];
    if (!action) throw Error('Missing fixture action');
    const manual = { ...action, message: { ...action.message, id: 'manual' } };

    it('keeps only explicit additions on a new config without changing earlier snapshots', () => {
        const edited = applyMessageIntent(initial, { kind: 'addMessage', payload: manual });
        const updated = applyVerifiedConfig(edited, {
            config: { ...config, actions: [], sequence: 10 },
            signedConfig: 'signed',
            timestamp: 123,
        });

        expect(updated.config?.actions).toEqual([manual]);
        expect(updated.currentSequence).toBe(10);
        expect(edited.config?.actions).toHaveLength(config.actions.length + 1);
        expect(initial.manuallyAddedMessageIds).toEqual({});
        expect(
            applyMessageIntent(updated, { kind: 'removeMessage', payload: manual.message.id })
                .config?.actions,
        ).toEqual([]);
    });

    it('clears only the requested experiment override', () => {
        const edited = applyMessageIntent(initial, {
            kind: 'setExperimentInclusionOverride',
            payload: { id: 'a', inclusion: 0 },
        });
        const cleared = applyMessageIntent(edited, {
            kind: 'clearExperimentInclusionOverride',
            payload: 'a',
        });

        expect(edited.experimentInclusionOverrides).toEqual({ a: 0 });
        expect(cleared.experimentInclusionOverrides).toBeUndefined();
    });
});

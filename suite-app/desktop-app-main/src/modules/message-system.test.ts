import type { Category, MessageSystem } from '@suite-common/suite-types';

import { evaluateMessageSystemGate } from './message-system';

const configWithKillswitch = (
    category: Category | Category[],
    dismissible = false,
): MessageSystem => ({
    version: 1,
    sequence: 1,
    timestamp: '2026-01-01T00:00:00Z',
    actions: [
        {
            conditions: [],
            message: {
                id: 'killswitch',
                category,
                dismissible,
                priority: 1,
                variant: 'warning',
                content: { en: '', es: '', cs: '', de: '', fr: '', pt: '' },
                feature: [{ domain: 'killswitch', flag: true }],
            },
        },
    ],
});

describe('evaluateMessageSystemGate', () => {
    it('ignores a killswitch outside the feature category', () => {
        expect(evaluateMessageSystemGate(configWithKillswitch('banner')).isKillswitchActive).toBe(
            false,
        );
    });

    it('applies a killswitch in a feature message', () => {
        expect(evaluateMessageSystemGate(configWithKillswitch('feature')).isKillswitchActive).toBe(
            true,
        );
    });

    it('recognizes feature among multiple categories', () => {
        const config = configWithKillswitch(['banner', 'feature']);

        expect(evaluateMessageSystemGate(config).killswitchMessageId).toBe('killswitch');
    });

    it('leaves dismissible killswitches to the renderer', () => {
        expect(
            evaluateMessageSystemGate(configWithKillswitch('feature', true)).isKillswitchActive,
        ).toBe(false);
    });
});

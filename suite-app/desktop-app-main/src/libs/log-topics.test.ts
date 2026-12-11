import {
    LOG_TOPIC_GROUPS,
    allGroupTopics,
    isDefaultEnabledTopic,
    isGroupedTopic,
    matchesTopicSelectors,
    parseTopicSelection,
} from './log-topics';

describe('parseTopicSelection', () => {
    it('returns no topics for an empty value', () => {
        expect(parseTopicSelection('')).toEqual([]);
    });

    it('expands "all" to every group topic', () => {
        expect(parseTopicSelection('all').sort()).toEqual([...allGroupTopics].sort());
    });

    it('expands groups and trims entries', () => {
        expect(parseTopicSelection(' network , transport ').sort()).toEqual(
            [...LOG_TOPIC_GROUPS.network, ...LOG_TOPIC_GROUPS.transport].sort(),
        );
    });

    it('keeps plain topic names and drops empty entries', () => {
        expect(parseTopicSelection('request-filter,,unknown-topic,')).toEqual([
            'request-filter',
            'unknown-topic',
        ]);
    });
});

describe('isGroupedTopic', () => {
    it('matches a topic and its slash-separated children', () => {
        expect(isGroupedTopic('@trezor/connect')).toBe(true);
        expect(isGroupedTopic('@trezor/connect/Device')).toBe(true);
        expect(isGroupedTopic('@trezor/connect/DeviceCommands')).toBe(true);
        expect(isGroupedTopic('@trezor/transport')).toBe(true);
        expect(isGroupedTopic('@trezor/blockchain-core')).toBe(true);
        expect(isGroupedTopic('request-filter')).toBe(true);
    });

    it('does not match topics that only share a string prefix', () => {
        expect(isGroupedTopic('@trezor/connect-web')).toBe(false);
        expect(isGroupedTopic('@trezor/transport-bluetooth-suffix')).toBe(false);
        expect(isGroupedTopic('other-topic')).toBe(false);
    });
});

describe('isDefaultEnabledTopic', () => {
    it('keeps the network group on by default', () => {
        expect(isDefaultEnabledTopic('request-filter')).toBe(true);
        expect(isDefaultEnabledTopic('@trezor/blockchain-core')).toBe(true);
        expect(isDefaultEnabledTopic('@trezor/blockchain-core/Backend')).toBe(true);
    });

    it('keeps connect and transport muted by default', () => {
        expect(isDefaultEnabledTopic('connect-ws')).toBe(false);
        expect(isDefaultEnabledTopic('@trezor/connect/Device')).toBe(false);
        expect(isDefaultEnabledTopic('process-trezor-bluetooth')).toBe(false);
    });
});

describe('matchesTopicSelectors', () => {
    it('covers children of a selector', () => {
        expect(matchesTopicSelectors(['@trezor/connect'], '@trezor/connect/Core')).toBe(true);
        expect(matchesTopicSelectors(['@trezor/transport'], '@trezor/transport/Device')).toBe(true);
    });

    it('keeps a child selector narrower than its parent', () => {
        expect(
            matchesTopicSelectors(['@trezor/connect/Device'], '@trezor/connect/DeviceCommands'),
        ).toBe(false);
    });
});

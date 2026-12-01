/**
 * Topics that log per request, per message or per event. The network group is on by default;
 * connect and transport are muted unless enabled with `--log-topics=<group>` or the
 * TrezorConnect logs setting. Any grouped topic can be muted with `--log-topics-exclude=<topic>`.
 *
 * A selector also covers its `/`-separated children: `@trezor/connect` matches
 * `@trezor/connect/Device`, while `@trezor/connect-web` stays a different topic.
 */
export const LOG_TOPIC_GROUPS = {
    network: [
        'request-filter',
        'request-interceptor',
        'response-headers',
        'tor',
        '@trezor/blockchain-core',
    ],
    connect: ['connect-ws', '@trezor/connect'],
    transport: [
        'bridge',
        '@trezor/transport',
        '@trezor/transport-bluetooth',
        'process-trezor-bluetooth',
    ],
} as const;

export type LogTopicGroup = keyof typeof LOG_TOPIC_GROUPS;

export const DEFAULT_ENABLED_GROUPS: LogTopicGroup[] = ['network'];

export const allGroupTopics: string[] = Object.values(LOG_TOPIC_GROUPS).flat();

const defaultEnabledTopics = DEFAULT_ENABLED_GROUPS.flatMap(group => LOG_TOPIC_GROUPS[group]);

const matchesTopic = (selector: string, topic: string) =>
    topic === selector || topic.startsWith(`${selector}/`);

export const matchesTopicSelectors = (selectors: string[], topic: string) =>
    selectors.some(selector => matchesTopic(selector, topic));

export const isGroupedTopic = (topic: string) => matchesTopicSelectors(allGroupTopics, topic);

export const isDefaultEnabledTopic = (topic: string) =>
    matchesTopicSelectors(defaultEnabledTopics, topic);

const isLogTopicGroup = (entry: string): entry is LogTopicGroup =>
    Object.hasOwn(LOG_TOPIC_GROUPS, entry);

/** Expands `all`, group names and plain topic names into a list of topics. */
export const parseTopicSelection = (value: string): string[] => {
    const topics = new Set<string>();

    value
        .split(',')
        .map(entry => entry.trim())
        .filter(Boolean)
        .forEach(entry => {
            if (entry === 'all') {
                allGroupTopics.forEach(topic => topics.add(topic));
            } else if (isLogTopicGroup(entry)) {
                LOG_TOPIC_GROUPS[entry].forEach(topic => topics.add(topic));
            } else {
                topics.add(entry);
            }
        });

    return [...topics];
};

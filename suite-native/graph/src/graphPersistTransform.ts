import { createTransform } from 'redux-persist';

import { type AccountKey } from '@suite-common/wallet-types';
import { filterKeysByPartialMatch, selectDeviceStatesNotRemembered } from '@suite-native/storage';

import { type GraphInstanceId, getAccountGraphInstanceId } from './graphInstances';
import { type GraphInstanceState, type GraphState, getGraphTimeframeOrDefault } from './slice';
import { type TimeframeHoursValue } from './types';

type Graphs = GraphState['graphs'];
type PersistedGraphInstanceState = Pick<GraphInstanceState, 'timeframeHours'>;
type PersistedGraphs = Partial<Record<GraphInstanceId, PersistedGraphInstanceState>>;
type PersistedGraphState = Partial<{
    graphs: PersistedGraphs;
    accountToGraphTimeframeMap: Record<AccountKey, TimeframeHoursValue>;
}>;

const persistGraphs = (graphs: Graphs): PersistedGraphs =>
    Object.fromEntries(
        Object.entries(graphs).flatMap(([instanceId, graph]) => {
            if (!graph) return [];

            return [[instanceId, { timeframeHours: graph.timeframeHours }]];
        }),
    );

const rehydrateGraphState = (persistedState: PersistedGraphState | undefined): GraphState => {
    const graphs: Graphs = {};

    Object.entries(persistedState?.graphs ?? {}).forEach(([instanceId, persistedGraph]) => {
        // Drops graphs the app no longer has, such as the removed portfolio graph.
        if (persistedGraph && instanceId.startsWith('account:')) {
            graphs[instanceId as GraphInstanceId] = {
                timeframeHours: getGraphTimeframeOrDefault(persistedGraph.timeframeHours),
            };
        }
    });

    Object.entries(persistedState?.accountToGraphTimeframeMap ?? {}).forEach(
        ([accountKey, timeframeHours]) => {
            const instanceId = getAccountGraphInstanceId({ accountKey: accountKey as AccountKey });
            graphs[instanceId] = { timeframeHours };
        },
    );

    return { graphs };
};

export const graphPersistTransform = createTransform<GraphState, PersistedGraphState>(
    (inboundState, _, state) => ({
        graphs: filterKeysByPartialMatch(
            persistGraphs(inboundState.graphs),
            selectDeviceStatesNotRemembered(state),
        ),
    }),
    rehydrateGraphState,
    { whitelist: ['graph'] },
);

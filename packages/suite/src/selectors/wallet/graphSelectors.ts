import { type GraphRootState } from '#src/types/wallet/graph';

export const selectGraph = (state: GraphRootState) => state.wallet.graph;
export const selectGraphSelectedRange = (state: GraphRootState) => state.wallet.graph.selectedRange;
export const selectGraphError = (state: GraphRootState) => selectGraph(state).error;
export const selectIsGraphLoading = (state: GraphRootState) => selectGraph(state).isLoading;

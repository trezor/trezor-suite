import {
    type Explorer,
    getParsedExplorerUrls,
    networksCollection,
} from '@suite-common/wallet-config';
import { type NetworkSymbol } from '@trezor/network-module-types';
import {
    type ActionTypesDep,
    type ReducersDep,
    createReducerWithExtraDeps,
} from '@trezor/redux-utils';
import { typedObjectKeys } from '@trezor/utils';

import { explorerActions } from './explorerActions';

export type ExplorerItem = {
    default: Explorer;
    custom?: Explorer;
};

export type ExplorerConfig = Record<NetworkSymbol, ExplorerItem>;
export type ExplorerState = { wallet: { explorer: ExplorerConfig } };

const initialStatePredefined: Partial<ExplorerConfig> = {};

export const explorerInitialState: ExplorerConfig = networksCollection.reduce((state, network) => {
    state[network.symbol] = {
        default: getParsedExplorerUrls(network.explorer),
        custom: undefined,
    };

    return state;
}, initialStatePredefined as ExplorerConfig);

const normalizeExplorer = (explorer: Explorer) => {
    typedObjectKeys(explorer).forEach(key => {
        if (explorer[key]) {
            explorer[key] = explorer[key].replace(/^\/+|\/+$/g, '').trim();
        }
    });

    return explorer;
};

export type ExplorerReducerDeps = ActionTypesDep<'storageLoad'> &
    ReducersDep<'storageLoadExplorer'>;

export const prepareExplorerReducer = createReducerWithExtraDeps(
    explorerInitialState,
    (builder, extra: ExplorerReducerDeps) => {
        builder
            .addCase(explorerActions.setExplorer, (state, action) => {
                const { symbol, explorer } = action.payload;
                const explorerItem = state[symbol];
                if (!explorerItem) return;

                const defaultExplorer = explorerItem.default;
                const normalizedExplorer = explorer && normalizeExplorer(explorer);
                // A path the submitted explorer does not define is the default one: an explorer
                // set before a path such as `block` existed still counts as the default.
                const isDefaultExplorer =
                    !!normalizedExplorer &&
                    typedObjectKeys(defaultExplorer).every(
                        key =>
                            (normalizedExplorer[key] ?? defaultExplorer[key]) ===
                            defaultExplorer[key],
                    );

                explorerItem.custom = !isDefaultExplorer ? normalizedExplorer : undefined;
            })
            .addCase(extra.actionTypes.storageLoad, extra.reducers.storageLoadExplorer);
    },
);

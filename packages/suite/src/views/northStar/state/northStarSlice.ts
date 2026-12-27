import { type PayloadAction, createSlice } from '@reduxjs/toolkit';

import { routerLocationChange } from '@suite/router';
import { type TokenAddress } from '@suite-common/tokens';
import { type AccountKey } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { open as openGuide } from '#src/actions/suite/guideActions';

import {
    type MultichainAccountId,
    type MultichainAssetKey,
} from '../multichainAccounts/multichainAccountTypes';

export type TransactionPanel = {
    kind: 'transaction';
    accountKey: AccountKey;
    txid: string;
};

export type AccountDetailsPanel = {
    kind: 'account-details';
    multichainAccountId: MultichainAccountId;
    /** One level deeper: the settings of one network of the account. */
    networkSymbol?: NetworkSymbol;
};

export type AssetDetailsPanel = {
    kind: 'asset-details';
    multichainAssetKey: MultichainAssetKey;
    networkSymbol?: NetworkSymbol;
};

export type SidePanelContent = TransactionPanel | AccountDetailsPanel | AssetDetailsPanel;

export type FlowKind = 'receive' | 'send';

export type FlowRequest = {
    kind: FlowKind;
    multichainAccountId?: MultichainAccountId;
    networkSymbol?: NetworkSymbol;
    contractAddress?: TokenAddress;
    accountType?: string;
    /** In the asset's main units, when the request already names how much. */
    amount?: string;
    /** Where a send goes, when the request already names it. */
    address?: string;
};

/** Moving an asset between two of the wallet's own multi-chain accounts. */
export type MoveRequest = {
    fromAccountId?: MultichainAccountId;
    toAccountId?: MultichainAccountId;
    networkSymbol?: NetworkSymbol;
    contractAddress?: TokenAddress;
    amount?: string;
};

export type NorthStarState = {
    isSidebarSlimByUser: boolean;
    openAccountIds: MultichainAccountId[];
    sidePanel: SidePanelContent | null;
    /** A page that shows the side panel in a card of its own takes it away from the layout. */
    isSidePanelHostedByPage: boolean;
    recentSearches: string[];
    isRefreshing: boolean;
    /** The History page reads and clears this, so "See all" can open it already filtered. */
    historyAccountPreset: MultichainAccountId | null;
    flowRequest: FlowRequest | null;
    moveRequest: MoveRequest | null;
    isNewAccountDialogOpen: boolean;
    /** Position in the browser history, kept to know whether Back and Forward lead anywhere. */
    historyPosition: number;
    historyLength: number;
    /** The address of the page on screen, to tell a page change from a repeated location. */
    pageUrl: string | null;
};

export type NorthStarRootState = {
    northStar: NorthStarState;
};

const MAX_RECENT_SEARCHES = 3;
const MIN_RECENT_SEARCH_LENGTH = 2;

export const northStarInitialState: NorthStarState = {
    isSidebarSlimByUser: false,
    openAccountIds: [],
    sidePanel: null,
    isSidePanelHostedByPage: false,
    recentSearches: [],
    isRefreshing: false,
    historyAccountPreset: null,
    flowRequest: null,
    moveRequest: null,
    isNewAccountDialogOpen: false,
    historyPosition: 0,
    historyLength: 1,
    pageUrl: null,
};

const northStarSlice = createSlice({
    name: 'northStar',
    initialState: northStarInitialState,
    reducers: {
        toggleSidebarSlim(state: NorthStarState) {
            state.isSidebarSlimByUser = !state.isSidebarSlimByUser;
        },
        toggleAccountOpen(state: NorthStarState, { payload }: PayloadAction<MultichainAccountId>) {
            state.openAccountIds = state.openAccountIds.includes(payload)
                ? state.openAccountIds.filter(id => id !== payload)
                : [...state.openAccountIds, payload];
        },
        openSidePanel(state: NorthStarState, { payload }: PayloadAction<SidePanelContent>) {
            state.sidePanel = payload;
        },
        closeSidePanel(state: NorthStarState) {
            state.sidePanel = null;
        },
        setSidePanelNetwork(
            state: NorthStarState,
            { payload }: PayloadAction<NetworkSymbol | undefined>,
        ) {
            if (state.sidePanel !== null && state.sidePanel.kind !== 'transaction') {
                state.sidePanel.networkSymbol = payload;
            }
        },
        setIsSidePanelHostedByPage(state: NorthStarState, { payload }: PayloadAction<boolean>) {
            state.isSidePanelHostedByPage = payload;
        },
        addRecentSearch(state: NorthStarState, { payload }: PayloadAction<string>) {
            const query = payload.trim();

            if (query.length < MIN_RECENT_SEARCH_LENGTH) {
                return;
            }

            state.recentSearches = [
                query,
                ...state.recentSearches.filter(
                    recent => recent.toLowerCase() !== query.toLowerCase(),
                ),
            ].slice(0, MAX_RECENT_SEARCHES);
        },
        clearRecentSearches(state: NorthStarState) {
            state.recentSearches = [];
        },
        setIsRefreshing(state: NorthStarState, { payload }: PayloadAction<boolean>) {
            state.isRefreshing = payload;
        },
        setHistoryAccountPreset(
            state: NorthStarState,
            { payload }: PayloadAction<MultichainAccountId | null>,
        ) {
            state.historyAccountPreset = payload;
        },
        requestFlow(state: NorthStarState, { payload }: PayloadAction<FlowRequest | null>) {
            state.flowRequest = payload;
        },
        requestMove(state: NorthStarState, { payload }: PayloadAction<MoveRequest | null>) {
            state.moveRequest = payload;
        },
        setIsNewAccountDialogOpen(state: NorthStarState, { payload }: PayloadAction<boolean>) {
            state.isNewAccountDialogOpen = payload;
        },
        pushHistoryEntry(state: NorthStarState) {
            state.historyPosition += 1;
            state.historyLength = state.historyPosition + 1;
        },
        moveInHistory(state: NorthStarState, { payload }: PayloadAction<number>) {
            state.historyPosition = Math.min(
                Math.max(0, state.historyPosition + payload),
                state.historyLength - 1,
            );
        },
    },
    extraReducers: builder => {
        builder
            // Going to another page closes the side panel.
            .addCase(routerLocationChange, (state: NorthStarState, { payload }) => {
                const pageUrl = `${payload.pathname ?? ''}${payload.hash ?? ''}`;

                if (state.pageUrl !== null && state.pageUrl !== pageUrl) {
                    state.sidePanel = null;
                }

                state.pageUrl = pageUrl;
            })
            // The Guide lives on the same side as the panel, so the two take turns.
            .addCase(openGuide, (state: NorthStarState) => {
                state.sidePanel = null;
            });
    },
});

export const northStarActions = northStarSlice.actions;
export const northStarReducer = northStarSlice.reducer;

export const selectIsSidebarSlimByUser = (state: NorthStarRootState) =>
    state.northStar.isSidebarSlimByUser;
export const selectOpenAccountIds = (state: NorthStarRootState) => state.northStar.openAccountIds;
export const selectIsAccountOpen = (state: NorthStarRootState, id: MultichainAccountId) =>
    state.northStar.openAccountIds.includes(id);
export const selectSidePanel = (state: NorthStarRootState) => state.northStar.sidePanel;
export const selectIsSidePanelOpen = (state: NorthStarRootState) =>
    state.northStar.sidePanel !== null;
export const selectIsSidePanelHostedByPage = (state: NorthStarRootState) =>
    state.northStar.isSidePanelHostedByPage;
export const selectRecentSearches = (state: NorthStarRootState) => state.northStar.recentSearches;
export const selectIsRefreshing = (state: NorthStarRootState) => state.northStar.isRefreshing;
export const selectHistoryAccountPreset = (state: NorthStarRootState) =>
    state.northStar.historyAccountPreset;
export const selectFlowRequest = (state: NorthStarRootState) => state.northStar.flowRequest;
export const selectMoveRequest = (state: NorthStarRootState) => state.northStar.moveRequest;
export const selectIsNewAccountDialogOpen = (state: NorthStarRootState) =>
    state.northStar.isNewAccountDialogOpen;
export const selectCanGoBack = (state: NorthStarRootState) => state.northStar.historyPosition > 0;
export const selectCanGoForward = (state: NorthStarRootState) =>
    state.northStar.historyPosition < state.northStar.historyLength - 1;
export const selectOpenTransactionPanel = (state: NorthStarRootState) =>
    state.northStar.sidePanel?.kind === 'transaction' ? state.northStar.sidePanel : null;

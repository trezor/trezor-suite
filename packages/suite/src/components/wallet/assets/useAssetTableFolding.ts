import { useState } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { type AssetTableFrom } from '@suite-common/analytics';
import { getAssetTableRowLimit } from '@suite-common/assets';
import { setAreHomeAssetSmallBalancesShown } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { injectDispatch } from '@trezor/redux-utils';

/** Where an asset table is, as its analytics events report it. */
export type AssetTableContext = {
    from: AssetTableFrom;
    /** The account's network; Home's table spans them all and has none. */
    networkSymbol?: NetworkSymbol;
};

type UseAssetTableFoldingParams = {
    /** Whether the table has more rows than it shows folded. */
    isFoldable: boolean;
    context: AssetTableContext;
};

/**
 * How much of an asset table is shown: folded to `ASSET_TABLE_ROW_LIMIT` rows until expanded. The
 * small-balances switch is Home's setting, on Home and on every account alike.
 */
export const useAssetTableFolding = ({ isFoldable, context }: UseAssetTableFoldingParams) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const [isExpanded, setIsExpanded] = useState(false);

    const changeSmallBalances = (areShown: boolean) => {
        // Turning them on while the table is folded would otherwise change nothing on screen.
        if (areShown) {
            setIsExpanded(true);
        }
        dispatch(setAreHomeAssetSmallBalancesShown(areShown));
    };

    // Only the menu's switch is reported; the row that brings small balances back is not.
    const changeSmallBalancesInMenu = (areShown: boolean) => {
        analytics.report({
            type: events.dashboardAssetListMenuEvent.name,
            payload: { type: 'show-small-balances', value: areShown, ...context },
        });
        changeSmallBalances(areShown);
    };

    const toggleExpanded = () => {
        analytics.report({
            type: events.dashboardAssetTableEvent.name,
            payload: { action: isExpanded ? 'show-less' : 'show-more', ...context },
        });
        setIsExpanded(!isExpanded);
    };

    return {
        isExpanded,
        rowLimit: getAssetTableRowLimit({ isFoldable, isExpanded }),
        toggleExpanded,
        changeSmallBalances,
        changeSmallBalancesInMenu,
    };
};

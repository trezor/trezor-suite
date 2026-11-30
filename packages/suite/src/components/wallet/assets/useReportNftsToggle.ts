import { events, injectDesktopAnalytics } from '@suite/analytics';
import { type NftsToggle } from '@suite/nfts';
import { useServices } from '@trezor/dependency-injection';

import { type AssetTableContext } from './useAssetTableFolding';

/** Reports the NFTs section under an asset table opening, with what it holds, or closing. */
export const useReportNftsToggle = (context: AssetTableContext) => {
    const { analytics } = useServices(injectDesktopAnalytics);

    return ({ isOpen, collectionCount, hiddenCount }: NftsToggle) =>
        analytics.report({
            type: events.dashboardNftsEvent.name,
            payload: isOpen
                ? { action: 'expand', collectionCount, hiddenCount, ...context }
                : { action: 'collapse', ...context },
        });
};

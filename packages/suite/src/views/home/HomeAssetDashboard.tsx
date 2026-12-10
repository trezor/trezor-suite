import { memo } from 'react';

import { Nfts } from '@suite/nfts';
import {
    selectAllAccountsToList,
    selectDiscoveryForSelectedDevice,
} from '@suite-common/wallet-core';
import { Card, Column } from '@trezor/components';

import { useChangeNftCollectionVisibility } from '#src/components/wallet/assets/useChangeNftCollectionVisibility';
import { useReportNftsToggle } from '#src/components/wallet/assets/useReportNftsToggle';
import { useSelector } from '#src/hooks/suite/useSelector';
import {
    selectDiscoveryOverallStatus,
    selectHasDiscoveryFailed,
} from '#src/utils/wallet/selectDiscoveryOverallStatus';

import { HomeAssetDiscoveryException } from './HomeAssetDiscoveryException';
import { HomeAssetEmptyState } from './HomeAssetEmptyState';
import { HomeAssetFeedback } from './HomeAssetFeedback';
import { HomeAssetTable } from './HomeAssetsTable/HomeAssetTable';
import { HomeBalanceCard } from './HomeBalance/HomeBalanceCard';
import { getHomeAssetEmptyStateKind } from './homeAssetEmptyStateKind';
import { DashboardPromoBanner } from '../dashboard/DashboardPromoBanner/DashboardPromoBanner';
import { OnboardingFeedbackBanner } from '../dashboard/OnboardingFeedbackBanner/OnboardingFeedbackBanner';

export const HomeAssetDashboard = memo(() => {
    const reportNftsToggle = useReportNftsToggle({ from: 'dashboard' });
    const changeCollectionVisibility = useChangeNftCollectionVisibility('dashboard');
    const hasDiscoveryFailed = useSelector(selectHasDiscoveryFailed);
    const emptyStateKind = useSelector(state =>
        getHomeAssetEmptyStateKind({
            accounts: selectAllAccountsToList(state),
            discoveryStatus: selectDiscoveryOverallStatus(state),
            discoveryRunStatus: selectDiscoveryForSelectedDevice(state)?.status,
        }),
    );

    if (emptyStateKind !== undefined) {
        // The feedback banner is only eligible while the wallet holds nothing, so it shows here,
        // where neither the table's banner nor the promo banner is, and never stacks on them.
        // It asks how the user plans to use the wallet, so not under an error or while loading.
        return (
            <>
                <HomeAssetEmptyState kind={emptyStateKind} />
                {emptyStateKind === 'emptyWallet' && <OnboardingFeedbackBanner />}
            </>
        );
    }

    return (
        <Column gap={16} data-testid="@dashboard/home-asset">
            <HomeBalanceCard />
            {hasDiscoveryFailed && (
                <Card>
                    <HomeAssetDiscoveryException type="discovery-failed" hasDetails={false} />
                </Card>
            )}
            <DashboardPromoBanner />
            <HomeAssetTable />
            <HomeAssetFeedback />
            <Nfts onToggle={reportNftsToggle} onVisibilityChange={changeCollectionVisibility} />
        </Column>
    );
});

import { memo } from 'react';

import { Translation } from '@suite/intl';
import { Nfts } from '@suite/nfts';
import {
    selectAllAccountsToList,
    selectAllFailedAccountsToList,
    selectDiscoveryForSelectedDevice,
} from '@suite-common/wallet-core';
import { Column } from '@trezor/components';

import { AccountsLoadFailedBanner } from '#src/components/wallet/AccountsLoadFailedBanner/AccountsLoadFailedBanner';
import { useChangeNftCollectionVisibility } from '#src/components/wallet/assets/useChangeNftCollectionVisibility';
import { useReportNftsToggle } from '#src/components/wallet/assets/useReportNftsToggle';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectDiscoveryOverallStatus } from '#src/utils/wallet/selectDiscoveryOverallStatus';

import { HomeAssetEmptyState } from './HomeAssetEmptyState';
import { HomeAssetFeedback } from './HomeAssetFeedback';
import { HomeAssetTable } from './HomeAssetsTable/HomeAssetTable';
import { HomeBalanceCard } from './HomeBalance/HomeBalanceCard';
import { getHomeAssetEmptyStateKind } from './homeAssetEmptyStateKind';
import { DashboardPromoBanner } from '../dashboard/DashboardPromoBanner/DashboardPromoBanner';
import { OnboardingFeedbackBanner } from '../dashboard/OnboardingFeedbackBanner/OnboardingFeedbackBanner';

const FAILED_NETWORKS_LIMIT = 3;

export const HomeAssetDashboard = memo(() => {
    const reportNftsToggle = useReportNftsToggle({ from: 'dashboard' });
    const changeCollectionVisibility = useChangeNftCollectionVisibility('dashboard');
    const failedAccounts = useSelector(selectAllFailedAccountsToList);
    const emptyStateKind = useSelector(state =>
        getHomeAssetEmptyStateKind({
            accounts: selectAllAccountsToList(state),
            discoveryStatus: selectDiscoveryOverallStatus(state),
            discoveryRunStatus: selectDiscoveryForSelectedDevice(state)?.status,
        }),
    );

    if (emptyStateKind !== undefined) {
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
            <DashboardPromoBanner />
            {failedAccounts.length > 0 && (
                <AccountsLoadFailedBanner
                    title={<Translation id="TR_HOME_ASSET_ACCOUNTS_LOAD_FAILED_TITLE" />}
                    description={
                        <Translation id="TR_HOME_ASSET_ACCOUNTS_LOAD_FAILED_DESCRIPTION" />
                    }
                    failedAccounts={failedAccounts}
                    errorLimit={FAILED_NETWORKS_LIMIT}
                    data-testid="@dashboard/home-asset/failed-accounts"
                    retryTestId="@dashboard/home-asset/failed-accounts/retry"
                />
            )}
            <HomeAssetTable />
            <HomeAssetFeedback />
            <Nfts onToggle={reportNftsToggle} onVisibilityChange={changeCollectionVisibility} />
        </Column>
    );
});

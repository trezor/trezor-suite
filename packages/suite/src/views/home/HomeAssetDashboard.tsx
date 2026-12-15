import { memo } from 'react';

import { Nfts } from '@suite/nfts';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { selectAllAccountsToList, selectDiscovery } from '@suite-common/wallet-core';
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

export const HomeAssetDashboard = memo(() => {
    const reportNftsToggle = useReportNftsToggle({ from: 'dashboard' });
    const changeCollectionVisibility = useChangeNftCollectionVisibility('dashboard');
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const hasDiscoveryFailed = useSelector(state =>
        selectHasDiscoveryFailed(state, selectedDeviceKey),
    );
    const emptyStateKind = useSelector(state =>
        getHomeAssetEmptyStateKind({
            accounts: selectAllAccountsToList(state, selectedDeviceKey),
            discoveryStatus: selectDiscoveryOverallStatus(state, selectedDeviceKey),
            discoveryRunStatus: selectDiscovery(state, selectedDeviceKey)?.status,
        }),
    );

    if (emptyStateKind !== undefined) {
        return <HomeAssetEmptyState deviceKey={selectedDeviceKey} kind={emptyStateKind} />;
    }

    return (
        <Column gap={16} data-testid="@dashboard/home-asset">
            <HomeBalanceCard deviceKey={selectedDeviceKey} />
            {hasDiscoveryFailed && (
                <Card>
                    <HomeAssetDiscoveryException
                        type="discovery-failed"
                        hasDetails={false}
                        deviceKey={selectedDeviceKey}
                    />
                </Card>
            )}
            <DashboardPromoBanner deviceKey={selectedDeviceKey} />
            <HomeAssetTable deviceKey={selectedDeviceKey} />
            <HomeAssetFeedback deviceKey={selectedDeviceKey} />
            <Nfts
                deviceKey={selectedDeviceKey}
                onToggle={reportNftsToggle}
                onVisibilityChange={changeCollectionVisibility}
            />
        </Column>
    );
});

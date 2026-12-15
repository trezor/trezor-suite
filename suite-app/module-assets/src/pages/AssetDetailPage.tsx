import { useMemo } from 'react';

import { selectAssetNameText } from '@suite/assets';
import { useTranslation } from '@suite/intl';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { Box, Column, Row } from '@trezor/components';
import {
    AssetDetailBalance,
    AssetDetailBalanceSkeleton,
    AssetDetailEarn,
    AssetDetailHiddenBanner,
    AssetDetailMarketPrice,
    AssetDetailStakingBanner,
    AssetDetailTransactions,
    AssetDetailYieldBanner,
    AssetNotExists,
    PageHeader,
    selectRoutedAssetKey,
    useDiscovery,
    useLayout,
    useSelector,
} from '@trezor/suite';

export const AssetDetailPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { translationString } = useTranslation();
    const { isDiscoveryRunning } = useDiscovery();
    const assetKey = useSelector(state => selectRoutedAssetKey(state, selectedDeviceKey));
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey, selectedDeviceKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey, selectedDeviceKey),
    );
    const name = useSelector(
        state => networkSymbol && selectAssetNameText(state, networkSymbol, contractAddress),
    );
    const pageHeader = useMemo(() => <PageHeader />, []);

    useLayout(name ?? translationString('TR_ASSET'), pageHeader);

    if (assetKey === undefined || networkSymbol === undefined) {
        return isDiscoveryRunning ? <AssetDetailBalanceSkeleton /> : <AssetNotExists />;
    }

    return (
        <Column gap={16} alignItems="stretch" data-testid="@asset-detail">
            <AssetDetailHiddenBanner assetKey={assetKey} deviceKey={selectedDeviceKey} />
            <AssetDetailMarketPrice symbol={networkSymbol} contractAddress={contractAddress} />
            <Row gap={16} alignItems="stretch" flexWrap="wrap">
                <Box flex="1" minWidth={280}>
                    <AssetDetailBalance assetKey={assetKey} deviceKey={selectedDeviceKey} />
                </Box>
                <AssetDetailEarn assetKey={assetKey} deviceKey={selectedDeviceKey} />
            </Row>
            <AssetDetailStakingBanner assetKey={assetKey} deviceKey={selectedDeviceKey} />
            <AssetDetailYieldBanner assetKey={assetKey} deviceKey={selectedDeviceKey} />
            <AssetDetailTransactions assetKey={assetKey} deviceKey={selectedDeviceKey} />
        </Column>
    );
};

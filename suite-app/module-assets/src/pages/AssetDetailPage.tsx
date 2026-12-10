import { useMemo } from 'react';

import { selectAssetNameText } from '@suite/assets';
import { useTranslation } from '@suite/intl';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { Box, Column, Row } from '@trezor/components';
import {
    AssetDetailAccountBanners,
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
    const { translationString } = useTranslation();
    const { isDiscoveryRunning } = useDiscovery();
    const assetKey = useSelector(selectRoutedAssetKey);
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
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
            <AssetDetailAccountBanners
                assetKey={assetKey}
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
            />
            <AssetDetailHiddenBanner assetKey={assetKey} />
            <AssetDetailMarketPrice symbol={networkSymbol} contractAddress={contractAddress} />
            <Row gap={16} alignItems="stretch" flexWrap="wrap">
                <Box flex="1" minWidth={280}>
                    <AssetDetailBalance assetKey={assetKey} />
                </Box>
                <AssetDetailEarn assetKey={assetKey} />
            </Row>
            <AssetDetailStakingBanner assetKey={assetKey} />
            <AssetDetailYieldBanner assetKey={assetKey} />
            <AssetDetailTransactions assetKey={assetKey} />
        </Column>
    );
};

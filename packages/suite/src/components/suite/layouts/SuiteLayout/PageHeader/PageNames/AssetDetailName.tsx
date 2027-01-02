import { AssetIcon, AssetName } from '@suite/assets';
import { gotoThunk, selectSettingsBackRoute } from '@suite/router';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { useFormatters } from '@suite-common/formatters';
import { Column, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { selectRoutedAssetKey } from '#src/views/home/AssetDetail/selectRoutedAssetKey';

import { PageHeaderBackButton } from './PageHeaderBackButton';

const AssetDetailBackButton = () => {
    const { dispatch } = useServices(injectDispatch);
    const previousRoute = useSelector(selectSettingsBackRoute);

    const goBack = () =>
        dispatch(gotoThunk({ routeName: previousRoute.name, params: previousRoute.params }));

    return <PageHeaderBackButton onClick={goBack} data-testid="@asset-detail/back" />;
};

export const AssetDetailName = () => {
    const assetKey = useSelector(selectRoutedAssetKey);
    const { NetworkNameFormatter } = useFormatters();
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
    );

    return (
        <Row alignItems="center" gap={16}>
            <AssetDetailBackButton />
            {networkSymbol !== undefined && (
                <Row gap={12} minWidth={0}>
                    <AssetIcon
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                        size={32}
                        showNetworkIcon
                    />
                    <Column alignItems="flex-start" minWidth={0}>
                        <Text typographyStyle="body-md-strong" ellipsisLineCount={1}>
                            <AssetName
                                networkSymbol={networkSymbol}
                                contractAddress={contractAddress}
                            />
                        </Text>
                        <Text typographyStyle="body-sm" intent="neutral" priority="secondary">
                            <NetworkNameFormatter value={networkSymbol} />
                        </Text>
                    </Column>
                </Row>
            )}
        </Row>
    );
};

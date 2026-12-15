import { AssetIcon, AssetName } from '@suite/assets';
import { Translation, useTranslation } from '@suite/intl';
import { gotoThunk, selectSettingsBackRoute } from '@suite/router';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { useFormatters } from '@suite-common/formatters';
import { Column, IconButton, Row, Text } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CaretLeftIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';
import { selectRoutedAssetKey } from '#src/views/home/AssetDetail/selectRoutedAssetKey';

const AssetDetailBackButton = () => {
    const { dispatch } = useServices(injectDispatch);
    const previousRoute = useSelector(selectSettingsBackRoute);
    const { translationString } = useTranslation();

    const goBack = () =>
        dispatch(gotoThunk({ routeName: previousRoute.name, params: previousRoute.params }));

    return (
        <IconButton
            icon={CaretLeftIcon}
            intent="neutral"
            priority="secondary"
            size="large"
            onClick={goBack}
            data-testid="@asset-detail/back"
            aria-label={translationString('TR_BACK')}
            tooltip={{ content: <Translation id="TR_BACK" /> }}
        />
    );
};

export const AssetDetailName = () => {
    const assetKey = useSelector(state =>
        selectRoutedAssetKey(state, selectSelectedDeviceKey(state)),
    );
    const { NetworkNameFormatter } = useFormatters();
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey, selectSelectedDeviceKey(state)),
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

import { AssetSymbol } from '@suite/assets';
import { Translation } from '@suite/intl';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
    selectWalletAssetHiddenReason,
} from '@suite-common/assets';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    DefinitionType,
    TokenManagementAction,
    tokenDefinitionsActions,
} from '@suite-common/token-definitions';
import { type WalletAssetKey } from '@suite-common/wallet-core';
import { Banner } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { EyeIcon, EyeSlashIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

type AssetDetailHiddenBannerProps = {
    assetKey: WalletAssetKey;
};

export const AssetDetailHiddenBanner = ({ assetKey }: AssetDetailHiddenBannerProps) => {
    const { dispatch } = useServices(injectDispatch);
    const hiddenReason = useSelector(state =>
        selectWalletAssetHiddenReason(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey, selectSelectedDeviceKey(state)),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey, selectSelectedDeviceKey(state)),
    );

    if (
        networkSymbol === undefined ||
        contractAddress === undefined ||
        hiddenReason === undefined
    ) {
        return null;
    }

    if (hiddenReason === 'unrecognized') {
        return (
            <Banner
                intent="warning"
                icon
                title={<Translation id="TR_ASSET_DETAIL_SUSPICIOUS_TOKEN_TITLE" />}
                description={<Translation id="TR_ASSET_DETAIL_SUSPICIOUS_TOKEN_DESCRIPTION" />}
                data-testid="@asset-detail/suspicious-token-banner"
            />
        );
    }

    const showToken = () =>
        dispatch(
            tokenDefinitionsActions.setTokenStatus({
                symbol: networkSymbol,
                contractAddress,
                status: TokenManagementAction.SHOW,
                type: DefinitionType.COIN,
            }),
        );

    return (
        <Banner
            intent="info"
            icon={EyeSlashIcon}
            title={<Translation id="TR_ASSET_DETAIL_HIDDEN_TOKEN_TITLE" />}
            description={
                <Translation
                    id="TR_ASSET_DETAIL_HIDDEN_TOKEN_DESCRIPTION"
                    values={{
                        asset: (
                            <AssetSymbol
                                networkSymbol={networkSymbol}
                                contractAddress={contractAddress}
                                isTruncated
                            />
                        ),
                    }}
                />
            }
            rightContent={
                <Banner.Button
                    iconLeft={EyeIcon}
                    onClick={showToken}
                    data-testid="@asset-detail/hidden-token-banner/show"
                >
                    <Translation id="TR_UNHIDE_TOKEN" />
                </Banner.Button>
            }
            data-testid="@asset-detail/hidden-token-banner"
        />
    );
};

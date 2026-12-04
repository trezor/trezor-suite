import { useSelector } from 'react-redux';

import { useTokenMetadata } from '@suite-common/token';
import {
    type TokenDefinitionsRootState,
    selectIsSpecificCoinDefinitionKnown,
} from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkConfigState } from '@trezor/network-module-types';
import { selectShouldShowNetworkIcon } from '@trezor/product-components';

import { AssetIcon } from '../AssetIcon';
import { AssetName } from '../AssetName';
import {
    AssetItemIdentityLayout,
    type AssetItemIdentityLayoutProps,
} from './AssetItemIdentityLayout';
import { ASSET_ITEM_ICON_SIZE } from './assetItemConstants';

export type AssetItemIdentityProps = Omit<AssetItemIdentityLayoutProps, 'icon' | 'name'> & {
    contractAddress?: TokenAddress;
    showNetworkIcon?: boolean;
};

export const AssetItemIdentity = ({
    networkSymbol,
    contractAddress,
    showNetworkIcon,
    ...layoutProps
}: AssetItemIdentityProps) => {
    const token = useTokenMetadata(networkSymbol, contractAddress);
    const isIconFetchable = useSelector(
        (state: TokenDefinitionsRootState) =>
            contractAddress === undefined ||
            token?.isRecognized === true ||
            selectIsSpecificCoinDefinitionKnown(state, networkSymbol, contractAddress),
    );
    const shouldShowNetworkIcon = useSelector(
        (state: NetworkConfigState) =>
            showNetworkIcon ??
            (!contractAddress ||
                selectShouldShowNetworkIcon(state, networkSymbol, contractAddress)),
    );

    return (
        <AssetItemIdentityLayout
            {...layoutProps}
            networkSymbol={networkSymbol}
            icon={
                <AssetIcon
                    networkSymbol={networkSymbol}
                    contractAddress={contractAddress}
                    size={ASSET_ITEM_ICON_SIZE}
                    showNetworkIcon={shouldShowNetworkIcon}
                    shouldTryToFetch={isIconFetchable}
                />
            }
            name={<AssetName networkSymbol={networkSymbol} contractAddress={contractAddress} />}
        />
    );
};

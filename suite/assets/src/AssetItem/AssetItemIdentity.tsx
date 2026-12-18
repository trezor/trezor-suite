import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { useFormatters } from '@suite-common/formatters';
import { useTokenMetadata } from '@suite-common/token';
import {
    type TokenDefinitionsRootState,
    selectIsSpecificCoinDefinitionKnown,
} from '@suite-common/token-definitions';
import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkConfigState, type NetworkSymbol } from '@trezor/network-module-types';
import { selectShouldShowNetworkIcon } from '@trezor/product-components';

import { AssetItemIdentityLayout } from './AssetItemIdentityLayout';
import { AssetIcon } from '../AssetIcon';
import { AssetName } from '../AssetName';

export type AssetItemIdentityProps = {
    contractAddress?: TokenAddress;
    showNetworkIcon?: boolean;
    networkSymbol: NetworkSymbol;
    badge?: ReactNode;
    'data-testid'?: string;
    isDisabled?: boolean;
};

export const AssetItemIdentity = ({
    networkSymbol,
    contractAddress,
    badge,
    showNetworkIcon,
    'data-testid': dataTestId,
    isDisabled,
}: AssetItemIdentityProps) => {
    const { NetworkNameFormatter } = useFormatters();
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
            icon={
                <AssetIcon
                    networkSymbol={networkSymbol}
                    contractAddress={contractAddress}
                    size={40}
                    showNetworkIcon={shouldShowNetworkIcon}
                    shouldTryToFetch={isIconFetchable}
                />
            }
            primaryContent={
                <AssetName networkSymbol={networkSymbol} contractAddress={contractAddress} />
            }
            secondaryContent={<NetworkNameFormatter value={networkSymbol} />}
            badge={badge}
            data-testid={dataTestId}
            isDisabled={isDisabled}
        />
    );
};

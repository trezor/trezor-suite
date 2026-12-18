import { type ReactNode } from 'react';

import { type TokenAddress } from '@suite-common/tokens';
import { Row } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type SpacingValue } from '@trezor/theme';

import { useOpenAssetDetail } from './useOpenAssetDetail';

type AssetDetailLinkProps = {
    symbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    gap: SpacingValue;
    children: ReactNode;
};

export const AssetDetailLink = ({
    symbol,
    contractAddress,
    gap,
    children,
}: AssetDetailLinkProps) => {
    const openAssetDetail = useOpenAssetDetail({ symbol, contractAddress });

    return (
        <Row gap={gap} onClick={openAssetDetail} cursor={openAssetDetail && 'pointer'}>
            {children}
        </Row>
    );
};

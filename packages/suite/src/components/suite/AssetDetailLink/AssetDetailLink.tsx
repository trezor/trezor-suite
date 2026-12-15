import { type ReactNode } from 'react';

import { type DeviceKey } from '@suite-common/suite-types';
import { type TokenAddress } from '@suite-common/tokens';
import { Row } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type SpacingValue } from '@trezor/theme';

import { useOpenAssetDetail } from './useOpenAssetDetail';

type AssetDetailLinkProps = {
    deviceKey: DeviceKey | undefined;
    symbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    gap: SpacingValue;
    children: ReactNode;
};

export const AssetDetailLink = ({
    deviceKey,
    symbol,
    contractAddress,
    gap,
    children,
}: AssetDetailLinkProps) => {
    const openAssetDetail = useOpenAssetDetail({ deviceKey, symbol, contractAddress });

    return (
        <Row gap={gap} onClick={openAssetDetail} cursor={openAssetDetail && 'pointer'}>
            {children}
        </Row>
    );
};

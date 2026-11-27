import { type ComponentProps } from 'react';

import { Row } from '@trezor/components';

import { TxSimulationAssetLogo } from './TxSimulationAssetLogo';
import { TxSimulationAssetRow } from '../../../common';

type EvmTxSimulationAssetRowProps = Pick<
    ComponentProps<typeof TxSimulationAssetLogo>,
    'asset' | 'assetType' | 'network'
> &
    Omit<ComponentProps<typeof TxSimulationAssetRow>, 'hasDedicatedRow'>;

export function EvmTxSimulationAssetRow({
    asset,
    assetType,
    network,
    ...rowProps
}: EvmTxSimulationAssetRowProps) {
    return (
        <Row columnGap={8} padding={{ horizontal: 16, vertical: 12 }}>
            <TxSimulationAssetLogo asset={asset} assetType={assetType} network={network} />
            <TxSimulationAssetRow {...rowProps} hasDedicatedRow />
        </Row>
    );
}

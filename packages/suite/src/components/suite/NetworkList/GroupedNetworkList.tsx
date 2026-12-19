import { type ReactNode } from 'react';

import { type Network } from '@suite-common/wallet-config';
import { isEvmAccountNetwork } from '@suite-common/wallet-core';
import { Column } from '@trezor/components';

type GroupedNetworkListProps = {
    networks: Network[];
    evmRow: ReactNode;
    children: (networks: Network[]) => ReactNode;
};

export const GroupedNetworkList = ({ networks, evmRow, children }: GroupedNetworkListProps) => {
    if (!networks.some(network => isEvmAccountNetwork(network.symbol))) {
        return children(networks);
    }

    const bitcoin = networks.find(network => network.symbol === 'btc');
    const otherNetworks = networks.filter(
        network => network !== bitcoin && !isEvmAccountNetwork(network.symbol),
    );

    return (
        <Column gap={12} width="100%">
            {bitcoin && children([bitcoin])}
            {evmRow}
            {otherNetworks.length > 0 && children(otherNetworks)}
        </Column>
    );
};

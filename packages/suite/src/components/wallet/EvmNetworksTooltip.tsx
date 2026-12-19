import { type ReactNode } from 'react';

import { Column, Row, Tooltip } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { useNetworkIconOptions } from '@trezor/product-components';

type EvmNetworksTooltipProps = {
    networks: NetworkSymbol[];
    children: ReactNode;
    isInline?: boolean;
};

export const EvmNetworksTooltip = ({ networks, children, isInline }: EvmNetworksTooltipProps) => {
    const options = useNetworkIconOptions({ networks, iconSize: 20 });

    return (
        <Tooltip
            as={isInline ? 'span' : 'div'}
            placement={isInline ? 'bottom-end' : 'right'}
            tabIndex={0}
            cursor="help"
            isUnderlined={isInline}
            content={
                <Column gap={8} padding={4}>
                    {options.map(({ symbol, name, icon }) => (
                        <Row key={symbol} gap={8}>
                            {icon}
                            {name}
                        </Row>
                    ))}
                </Column>
            }
        >
            {children}
        </Tooltip>
    );
};

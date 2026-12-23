import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { selectBlockchainState } from '@suite-common/wallet-core';
import { Box, Card, Column, Dropdown, Row, StatusBadge, Switch, Text } from '@trezor/components';
import { SlidersIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { NetworkIcon } from '@trezor/product-components';

import { EvmAccountIcon } from '#src/components/wallet/EvmAccountIcon';
import { EvmNetworksTooltip } from '#src/components/wallet/EvmNetworksTooltip';
import { useSelector } from '#src/hooks/suite/useSelector';

import { EvmRepresentativeAssets } from './EvmRepresentativeAssets';

type EvmAccountCardProps = {
    networks: NetworkSymbol[];
    enabledNetworks: NetworkSymbol[];
    onSettings?: (symbol: NetworkSymbol) => void;
    isDisabled: boolean;
    isEnabled: boolean;
    showRepresentativeAssets?: boolean;
    onToggle?: (isEnabled: boolean) => void;
    children?: ReactNode;
};

export const EvmAccountCard = ({
    networks,
    enabledNetworks,
    onSettings,
    isDisabled,
    isEnabled,
    showRepresentativeAssets = true,
    onToggle,
    children,
}: EvmAccountCardProps) => {
    const blockchain = useSelector(selectBlockchainState);
    const hasCustomBackend = (symbol: NetworkSymbol) => !!blockchain[symbol]?.backends.selected;
    const enabled = networks.filter(symbol => enabledNetworks.includes(symbol)).length;
    const allEnabled = isEnabled && enabled === networks.length;

    return (
        <Box opacity={isDisabled ? 0.5 : 1}>
            <Card
                paddingType="none"
                data-testid="@settings/wallet/network/evm"
                onClick={onToggle && !isDisabled ? () => onToggle(!allEnabled) : undefined}
            >
                <Row
                    padding={{ vertical: 12, horizontal: 14 }}
                    gap={12}
                    justifyContent="space-between"
                >
                    <EvmNetworksTooltip networks={networks}>
                        <Row gap={12}>
                            <EvmAccountIcon size={24} variant="network" />
                            <Column>
                                <Text typographyStyle="body-sm-strong">
                                    <Translation id="TR_EVM_ACCOUNT_NAME" />
                                </Text>
                                <Text
                                    typographyStyle="body-xs"
                                    intent="neutral"
                                    priority="secondary"
                                >
                                    {isEnabled && enabled > 0 && !allEnabled ? (
                                        <Translation
                                            id="TR_EVM_NETWORKS_ENABLED"
                                            values={{ enabled, total: networks.length }}
                                        />
                                    ) : (
                                        <Translation
                                            id="TR_EVM_NETWORK_COUNT"
                                            values={{ count: networks.length }}
                                        />
                                    )}
                                </Text>
                            </Column>
                        </Row>
                    </EvmNetworksTooltip>
                    <Row gap={onToggle ? 0 : 12} onClick={event => event.stopPropagation()}>
                        {showRepresentativeAssets && (
                            <EvmRepresentativeAssets networks={networks} />
                        )}
                        {onSettings && (
                            <StatusBadge
                                isShown={networks.some(hasCustomBackend)}
                                data-testid="@settings/wallet/network/evm/backend-status"
                            >
                                <Dropdown
                                    icon={SlidersIcon}
                                    iconSize="small"
                                    data-testid="@settings/wallet/network/evm/advance"
                                    tooltip={{ content: <Translation id="TR_CUSTOM_BACKEND" /> }}
                                    isDisabled={isDisabled}
                                    items={networks.map(symbol => ({
                                        label: getNetwork(symbol).name,
                                        rightContent: (
                                            <StatusBadge
                                                isShown={hasCustomBackend(symbol)}
                                                data-testid={`@settings/wallet/network/${symbol}/backend-status`}
                                            >
                                                <NetworkIcon size={20} networkSymbol={symbol} />
                                            </StatusBadge>
                                        ),
                                        'data-testid': `@settings/wallet/network/${symbol}/advance`,
                                        onClick: () => onSettings(symbol),
                                    }))}
                                />
                            </StatusBadge>
                        )}
                        {onToggle && (
                            <Switch
                                size="medium"
                                labelPosition="start"
                                label={
                                    <Box
                                        as="span"
                                        position={{ type: 'absolute' }}
                                        width={1}
                                        height={1}
                                        overflow="hidden"
                                    >
                                        <Translation id="TR_EVM_ACCOUNT_NAME" />
                                    </Box>
                                }
                                isChecked={allEnabled}
                                isDisabled={isDisabled}
                                data-testid="@settings/wallet/network/evm/switch"
                                onChange={onToggle}
                            />
                        )}
                        {children}
                    </Row>
                </Row>
            </Card>
        </Box>
    );
};

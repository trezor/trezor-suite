import { Translation } from '@suite/intl';
import { Button, Card, Column, Row, Text } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { useNetworkIconOptions } from '@trezor/product-components';

import { DashboardSection } from '#src/components/dashboard/DashboardSection';

type EvmHistoryPlaceholderProps = {
    networks: NetworkSymbol[];
    onNetworkChange: (network: NetworkSymbol) => void;
};

export const EvmHistoryPlaceholder = ({
    networks,
    onNetworkChange,
}: EvmHistoryPlaceholderProps) => {
    const options = useNetworkIconOptions({ networks, iconSize: 20 });

    return (
        <DashboardSection
            heading={<Translation id="TR_ALL_TRANSACTIONS" />}
            data-testid="@wallet/evm-history"
        >
            <Card>
                <Column gap={16} alignItems="center" padding={{ vertical: 16 }}>
                    <Column gap={4} alignItems="center">
                        <Text typographyStyle="body-md-strong" align="center">
                            <Translation id="TR_EVM_HISTORY_PLACEHOLDER_TITLE" />
                        </Text>
                        <Text
                            typographyStyle="body-sm"
                            intent="neutral"
                            priority="secondary"
                            align="center"
                        >
                            <Translation id="TR_EVM_HISTORY_PLACEHOLDER_TEXT" />
                        </Text>
                    </Column>
                    <Row gap={8} flexWrap="wrap" justifyContent="center">
                        {options.map(({ symbol, name, icon }) => (
                            <Button
                                key={symbol}
                                size="small"
                                intent="neutral"
                                priority="secondary"
                                onClick={() => onNetworkChange(symbol)}
                                data-testid={`@wallet/evm-history/${symbol}`}
                            >
                                <Row gap={8}>
                                    {icon}
                                    {name}
                                </Row>
                            </Button>
                        ))}
                    </Row>
                </Column>
            </Card>
        </DashboardSection>
    );
};

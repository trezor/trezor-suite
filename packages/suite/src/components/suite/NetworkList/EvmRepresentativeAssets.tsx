import { Translation } from '@suite/intl';
import { getEvmRepresentativeAssets } from '@suite-common/token-definitions';
import { getNetwork } from '@suite-common/wallet-config';
import { useNetworkRepresentativeAssets } from '@suite-common/wallet-core';
import { Box, Column, Row, Text, Tooltip } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { NetworkIcon, TokenIcon } from '@trezor/product-components';
import { breakpoints } from '@trezor/theme';

import { useResponsiveContext } from '#src/support/suite/ResponsiveContext';

type EvmRepresentativeAssetsProps = {
    networks: NetworkSymbol[];
};

export const EvmRepresentativeAssets = ({ networks }: EvmRepresentativeAssetsProps) => {
    const { contentWidth } = useResponsiveContext();
    const isVisible = contentWidth !== undefined && contentWidth >= breakpoints.mobile;
    const assetsByNetwork = useNetworkRepresentativeAssets(networks.map(getNetwork), isVisible);
    const assets = getEvmRepresentativeAssets(networks, assetsByNetwork);

    if (!assets.length) return null;

    return (
        <Tooltip
            tabIndex={0}
            cursor="help"
            content={
                <Column gap={8} padding={4}>
                    <Text typographyStyle="body-sm-strong">
                        <Translation id="TR_EVM_TOKEN_EXAMPLES" />
                    </Text>
                    {assets.map(({ networkSymbol, symbol }) => (
                        <Row key={networkSymbol} gap={8}>
                            <NetworkIcon networkSymbol={networkSymbol} size={20} />
                            <Text flex="1">{getNetwork(networkSymbol).name}</Text>
                            <Text typographyStyle="body-sm-strong" margin={{ left: 8 }}>
                                {symbol}
                            </Text>
                        </Row>
                    ))}
                </Column>
            }
        >
            <Row gap={4} margin={{ right: 12 }} data-testid="@settings/wallet/network/evm/assets">
                {assets.map(({ networkSymbol, symbol, contract }) => (
                    <TokenIcon
                        key={networkSymbol}
                        size={24}
                        networkSymbol={networkSymbol}
                        contractAddress={contract}
                        placeholder={symbol.charAt(0)}
                        placeholderWithTooltip={false}
                        wrappedTokenIcon={contract ? 'token' : 'network'}
                        showNetworkIcon
                        isBordered={false}
                    />
                ))}
                <Box
                    backgroundColor="elementFillNeutralSofter"
                    borderRadius="full"
                    padding={{ horizontal: 6, vertical: 4 }}
                >
                    <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                        +<Translation id="TR_MORE" />
                    </Text>
                </Box>
            </Row>
        </Tooltip>
    );
};

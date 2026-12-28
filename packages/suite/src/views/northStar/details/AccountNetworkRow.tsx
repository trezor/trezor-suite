import { AssetFiatValue } from '@suite/assets';
import { Translation } from '@suite/intl';
import { getNetwork } from '@suite-common/wallet-config';
import { asBaseCurrencyAmount } from '@suite-common/wallet-types';
import { Badge, Column, GhostContainer, Icon, Row, Text } from '@trezor/components';
import { CaretRightIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { TokenIcon } from '@trezor/product-components';
import { type BigNumber } from '@trezor/utils';

import { StaleAssetMark } from '../status/StaleAssetMark';

type AccountNetworkRowProps = {
    networkSymbol: NetworkSymbol;
    fiatValue: BigNumber | undefined;
    isHidden: boolean;
    hasFailed: boolean;
    onClick: () => void;
};

/** One network of the account with what it holds. Opens the network's details. */
export const AccountNetworkRow = ({
    networkSymbol,
    fiatValue,
    isHidden,
    hasFailed,
    onClick,
}: AccountNetworkRowProps) => (
    <GhostContainer
        width="100%"
        borderRadius={10}
        padding={{ vertical: 10, horizontal: 8 }}
        onClick={onClick}
        data-testid={`@north-star/account-details/network/${networkSymbol}`}
    >
        <Row gap={12} justifyContent="space-between">
            <Row gap={12} minWidth={0}>
                <TokenIcon networkSymbol={networkSymbol} size={32} />
                <Column alignItems="flex-start" minWidth={0}>
                    <Text typographyStyle="body-md" ellipsisLineCount={1}>
                        {getNetwork(networkSymbol).name}
                    </Text>
                    {/* The other networks keep working: the error stays on the one that failed. */}
                    {hasFailed && (
                        <Text typographyStyle="body-xs" color="contentCritical" align="start">
                            <Translation id="TR_NS_NETWORK_FAILED" />
                        </Text>
                    )}
                </Column>
            </Row>
            <Row gap={8}>
                <StaleAssetMark networkSymbol={networkSymbol} />
                {isHidden ? (
                    <Badge size="small">
                        <Translation id="TR_NS_NETWORK_HIDDEN" />
                    </Badge>
                ) : (
                    fiatValue !== undefined && (
                        <Text typographyStyle="body-md">
                            <AssetFiatValue amount={asBaseCurrencyAmount(fiatValue)} />
                        </Text>
                    )
                )}
                <Icon as={CaretRightIcon} size={16} intent="neutral" priority="secondary" />
            </Row>
        </Row>
    </GhostContainer>
);

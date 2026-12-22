import { type ReactNode } from 'react';

import { AssetItemBalance, AssetItemIdentity } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { type AssetBalance } from '@suite-common/wallet-types';
import { Column, Icon, Row, Table, Text, Tooltip } from '@trezor/components';
import { WarningIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { PriceTicker } from '#src/components/suite/Ticker/PriceTicker';
import { TrendTicker } from '#src/components/suite/Ticker/TrendTicker';

type AssetTableRowViewProps = {
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    isStaking?: boolean;
    badge?: ReactNode;
    identity?: ReactNode;
    balance: AssetBalance | null;
    hasFailedAccount?: boolean;
    onOpen: () => void;
    hasBorderTop?: boolean;
    assetNameTestId?: string;
    'data-testid': string;
};

export const AssetTableRowView = ({
    networkSymbol,
    contractAddress,
    isStaking,
    badge,
    identity,
    balance,
    hasFailedAccount = false,
    onOpen,
    hasBorderTop,
    assetNameTestId,
    'data-testid': testId,
}: AssetTableRowViewProps) => (
    <Table.Row hasBorderTop={hasBorderTop} onClick={onOpen} data-testid={testId}>
        <Table.Cell data-testid={assetNameTestId}>
            {identity ?? (
                <AssetItemIdentity
                    networkSymbol={networkSymbol}
                    contractAddress={contractAddress}
                    showNetworkIcon
                    badge={badge}
                    data-testid="@dashboard/home-asset/name"
                />
            )}
        </Table.Cell>
        <Table.Cell align="end">
            {!isStaking && (
                <Column alignItems="flex-end">
                    <PriceTicker symbol={networkSymbol} contractAddress={contractAddress} />
                    <TrendTicker symbol={networkSymbol} contractAddress={contractAddress} />
                </Column>
            )}
        </Table.Cell>
        <Table.Cell align="end">
            {balance === null ? (
                hasFailedAccount && (
                    <Tooltip content={<Translation id="TR_ASSET_FAILED_TO_LOAD_TOOLTIP" />}>
                        <Row gap={4} data-testid="@asset-table/failed-to-load">
                            <Text
                                typographyStyle="body-xs"
                                color="contentTertiary"
                                textWrap="nowrap"
                            >
                                <Translation id="TR_ASSET_FAILED_TO_LOAD" />
                            </Text>
                            <Icon size={16} as={WarningIcon} color="contentTertiary" />
                        </Row>
                    </Tooltip>
                )
            ) : (
                <Row gap={4} alignItems="flex-start" justifyContent="flex-end" minWidth={0}>
                    {hasFailedAccount && (
                        <Tooltip
                            content={<Translation id="TR_ASSET_PARTIALLY_FAILED_TO_LOAD_TOOLTIP" />}
                        >
                            <Icon
                                size={16}
                                as={WarningIcon}
                                color="contentTertiary"
                                margin={{ top: 4 }}
                                data-testid="@asset-table/failed-account-warning"
                            />
                        </Tooltip>
                    )}
                    <AssetItemBalance
                        fiatAmountTestId="@asset-table/fiat-balance"
                        cryptoAmountTestId="@asset-table/crypto-balance"
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                        balance={balance}
                    />
                </Row>
            )}
        </Table.Cell>
    </Table.Row>
);

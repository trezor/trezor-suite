import { type ReactNode } from 'react';

import { AssetItemBalance, AssetItemIdentity } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { type AssetBalance } from '@suite-common/wallet-types';
import { Column, Icon, Row, Table, Text } from '@trezor/components';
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
    /** An account the asset may be in failed to load, so the balance can be short of what is held. */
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
            <Column alignItems="flex-end" gap={4}>
                {balance !== null && (
                    <AssetItemBalance
                        fiatAmountTestId="@asset-table/fiat-balance"
                        cryptoAmountTestId="@asset-table/crypto-balance"
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                        balance={balance}
                    />
                )}
                {hasFailedAccount && (
                    <Text
                        intent="critical"
                        typographyStyle="body-sm"
                        textWrap="nowrap"
                        data-testid="@asset-table/failed"
                    >
                        <Row gap={4}>
                            <Icon as={WarningIcon} intent="critical" size={14} />
                            <Translation id="TR_DASHBOARD_ASSET_FAILED" />
                        </Row>
                    </Text>
                )}
            </Column>
        </Table.Cell>
    </Table.Row>
);

import { type ReactNode } from 'react';

import { AssetItemBalance, AssetItemIdentity } from '@suite/assets';
import { type TokenAddress } from '@suite-common/tokens';
import { type AssetBalance } from '@suite-common/wallet-types';
import { Column, Table } from '@trezor/components';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { PriceTicker } from '#src/components/suite/Ticker/PriceTicker';
import { TrendTicker } from '#src/components/suite/Ticker/TrendTicker';

import { AssetFailedToLoad } from './AssetFailedToLoad';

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
                {hasFailedAccount && <AssetFailedToLoad />}
            </Column>
        </Table.Cell>
    </Table.Row>
);

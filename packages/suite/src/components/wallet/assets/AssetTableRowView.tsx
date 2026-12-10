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
}: AssetTableRowViewProps) => {
    const balanceItem = balance !== null && (
        <AssetItemBalance
            fiatAmountTestId="@asset-table/fiat-balance"
            cryptoAmountTestId="@asset-table/crypto-balance"
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            balance={balance}
        />
    );

    return (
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
                {/* Only a marked row gets the wrapper, so the balance of the others truncates as before. */}
                {hasFailedAccount ? (
                    <Column alignItems="flex-end" gap={4} minWidth={0}>
                        {balanceItem}
                        <AssetFailedToLoad />
                    </Column>
                ) : (
                    balanceItem
                )}
            </Table.Cell>
        </Table.Row>
    );
};

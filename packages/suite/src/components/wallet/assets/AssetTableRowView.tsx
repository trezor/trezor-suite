import { type ReactNode } from 'react';

import { AssetItem } from '@suite/assets';
import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { type AssetBalance } from '@suite-common/wallet-types';
import { Column } from '@trezor/components';

import { PriceTicker } from '#src/components/suite/Ticker/PriceTicker';
import { TrendTicker } from '#src/components/suite/Ticker/TrendTicker';

import { AssetTableRowLayout } from './AssetTableRowLayout';

type AssetTableRowViewProps = {
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    badge?: ReactNode;
    balance: AssetBalance | null;
    onOpen: () => void;
    hasBorderTop?: boolean;
    assetNameTestId?: string;
    'data-testid': string;
};

export const AssetTableRowView = ({
    networkSymbol,
    contractAddress,
    badge,
    balance,
    onOpen,
    hasBorderTop,
    assetNameTestId,
    'data-testid': testId,
}: AssetTableRowViewProps) => (
    <AssetTableRowLayout
        identity={
            <AssetItem.Identity
                networkSymbol={networkSymbol}
                contractAddress={contractAddress}
                showNetworkIcon
                badge={badge}
                data-testid="@dashboard/home-asset/name"
            />
        }
        price={
            <Column alignItems="flex-end">
                <PriceTicker symbol={networkSymbol} contractAddress={contractAddress} />
                <TrendTicker symbol={networkSymbol} contractAddress={contractAddress} />
            </Column>
        }
        balance={
            balance !== null && (
                <AssetItem.Balance
                    fiatAmountTestId="@asset-table/fiat-balance"
                    cryptoAmountTestId="@asset-table/crypto-balance"
                    networkSymbol={networkSymbol}
                    contractAddress={contractAddress}
                    balance={balance}
                />
            )
        }
        onOpen={onOpen}
        hasBorderTop={hasBorderTop}
        assetNameTestId={assetNameTestId}
        data-testid={testId}
    />
);

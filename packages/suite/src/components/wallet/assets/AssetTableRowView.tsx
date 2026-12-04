import { type ReactNode } from 'react';

import { AssetItem } from '@suite/assets';
import { Translation } from '@suite/intl';
import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol } from '@suite-common/wallet-config';
import { type AssetBalance } from '@suite-common/wallet-types';
import { Column, Table } from '@trezor/components';
import { PiggyBankFilledIcon } from '@trezor/icons';

import { PriceTicker } from '#src/components/suite/Ticker/PriceTicker';
import { TrendTicker } from '#src/components/suite/Ticker/TrendTicker';

type AssetTableRowViewProps = {
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    isStaking?: boolean;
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
    isStaking,
    badge,
    balance,
    onOpen,
    hasBorderTop,
    assetNameTestId,
    'data-testid': testId,
}: AssetTableRowViewProps) => {
    const identity = isStaking
        ? {
              customIdentity: {
                  icon: PiggyBankFilledIcon,
                  name: <Translation id="TR_EARN_STAKING" />,
              },
          }
        : { contractAddress, showNetworkIcon: true };

    return (
        <Table.Row hasBorderTop={hasBorderTop} onClick={onOpen} data-testid={testId}>
            <Table.Cell data-testid={assetNameTestId}>
                <AssetItem.Identity
                    {...identity}
                    networkSymbol={networkSymbol}
                    badge={badge}
                    data-testid="@dashboard/home-asset/name"
                />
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
                {balance !== null && (
                    <AssetItem.Balance
                        fiatAmountTestId="@asset-table/fiat-balance"
                        cryptoAmountTestId="@asset-table/crypto-balance"
                        networkSymbol={networkSymbol}
                        contractAddress={contractAddress}
                        balance={balance}
                    />
                )}
            </Table.Cell>
        </Table.Row>
    );
};

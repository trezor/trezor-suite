import { AssetSymbol } from '@suite/assets';
import { toTokenAddress } from '@suite-common/tokens';
import { type TransactionDisplay } from '@suite-common/wallet-core';
import { Column, H3, Row } from '@trezor/components';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { TransactionIconCircle } from '#src/components/wallet/TransactionIconCircle/TransactionIconCircle';
import { TransactionLabel } from '#src/components/wallet/TransactionLabel/TransactionLabel';

import { TransactionStatusBadge } from './TransactionStatusBadge';

type TransactionPanelHeaderProps = {
    transaction: WalletAccountTransaction;
    display: TransactionDisplay;
};

/** The asset logo with its action icon, what happened to which asset, and the status. */
export const TransactionPanelHeader = ({ transaction, display }: TransactionPanelHeaderProps) => {
    // What was paid comes before what was got, as in "Swapped ETH → USDC".
    const assets = display.amountLines
        .toSorted(
            (left, right) => Number(left.sign === 'positive') - Number(right.sign === 'positive'),
        )
        .map(({ asset }) => asset)
        .filter(
            (asset, position, all) =>
                all.findIndex(
                    other =>
                        other.networkSymbol === asset.networkSymbol &&
                        other.contractAddress === asset.contractAddress,
                ) === position,
        )
        .slice(0, 2);

    return (
        <Column gap={12} alignItems="flex-start">
            <TransactionIconCircle
                icon={display.icon}
                intent={display.intent}
                isPending={display.isPending}
                badgeAsset={display.badgeAsset}
            />
            <H3 data-testid="@north-star/transaction/title">
                <Row gap={6} flexWrap="wrap">
                    <TransactionLabel
                        transaction={transaction}
                        display={display}
                        isPending={display.isPending}
                    />
                    {!display.isSuspicious &&
                        assets.map((asset, position) => (
                            <Row gap={6} key={`${asset.networkSymbol}-${asset.contractAddress}`}>
                                {position > 0 && '→'}
                                <AssetSymbol
                                    networkSymbol={asset.networkSymbol}
                                    contractAddress={
                                        asset.contractAddress === undefined
                                            ? undefined
                                            : toTokenAddress(asset.contractAddress)
                                    }
                                    isTruncated
                                />
                            </Row>
                        ))}
                </Row>
            </H3>
            <TransactionStatusBadge display={display} />
        </Column>
    );
};

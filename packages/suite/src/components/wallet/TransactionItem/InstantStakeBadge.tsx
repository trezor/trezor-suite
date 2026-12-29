import { memo } from 'react';

import { FormattedCryptoAmount } from '@suite/amount';
import { Translation } from '@suite/intl';
import { isNetworkSymbol } from '@suite-common/wallet-config';
import { type StakeType } from '@suite-common/wallet-types';
import { formatNetworkAmount } from '@suite-common/wallet-utils';
import { Badge, Row } from '@trezor/components';
import { LightningIcon } from '@trezor/icons';
import { getInstantStakeType } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

const getTranslationId = (instantStakeType: StakeType) => {
    switch (instantStakeType) {
        case 'stake':
            return 'TR_EARN_STAKING_ETH_INSTANT_STAKE';
        case 'unstake':
            return 'TR_EARN_STAKING_ETH_INSTANT_UNSTAKE';
        default:
            return null; // there is no badge for claiming
    }
};

const getInternalTransaction = (
    transaction: WalletAccountTransaction,
    selectedAccountDescriptor: string,
    symbol: NetworkSymbol,
) =>
    transaction.internalTransfers.find(internalTx =>
        getInstantStakeType(internalTx, selectedAccountDescriptor, symbol),
    );

interface InstantStakeBadgeProps {
    transaction: WalletAccountTransaction;
    accountDescriptor: string | undefined;
    symbol: string | undefined;
}

export const InstantStakeBadge = memo(
    ({ transaction, accountDescriptor, symbol }: InstantStakeBadgeProps) => {
        if (!accountDescriptor || !symbol || !isNetworkSymbol(symbol)) return null;

        const internalTx = getInternalTransaction(transaction, accountDescriptor, symbol);
        if (!internalTx) return null;

        const instantStakeType = getInstantStakeType(internalTx, accountDescriptor, symbol);
        if (!instantStakeType) return null;

        const translationId = getTranslationId(instantStakeType);
        if (!translationId) return null;

        const amount = internalTx.amount && formatNetworkAmount(internalTx.amount, symbol);

        return (
            <Badge size="small" iconLeft={LightningIcon}>
                <Row gap={4}>
                    <FormattedCryptoAmount value={amount} networkSymbol={symbol} />
                    <Translation id={translationId} />
                </Row>
            </Badge>
        );
    },
);

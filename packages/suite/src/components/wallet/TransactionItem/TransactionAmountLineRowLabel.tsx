import { Translation } from '@suite/intl';
import { type TransactionDisplay } from '@suite-common/wallet-core';
import { getErc20ApproveSpender } from '@trezor/network-ethereum-suite-common';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { AccountLabelForOwnAddress } from '#src/components/suite/labeling/AccountLabelForOwnAddress';

type TransactionAmountLineRowLabelProps = {
    transaction: WalletAccountTransaction;
    display: Pick<TransactionDisplay, 'kind' | 'protocol'>;
};

/**
 * Names the other side of a derived amount: the protocol when it is a known one, otherwise the
 * spender of an allowance.
 */
export const TransactionAmountLineRowLabel = ({
    transaction,
    display,
}: TransactionAmountLineRowLabelProps) => {
    if (display.protocol !== undefined) {
        return <>{display.protocol}</>;
    }

    const spender =
        display.kind === 'approve' || display.kind === 'revoke'
            ? getErc20ApproveSpender(transaction.ethereumSpecific?.data)
            : undefined;

    if (spender !== undefined) {
        return (
            <AccountLabelForOwnAddress
                isAddressTruncated={false}
                address={spender}
                symbol={transaction.symbol}
            />
        );
    }

    return <Translation id="AMOUNT" />;
};

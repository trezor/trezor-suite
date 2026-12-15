import { type Target, type TransactionDisplayAmountTreatment } from '@suite-common/wallet-core';
import { type AccountKey } from '@suite-common/wallet-types';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { TransactionTarget } from './TransactionTarget';

type TransactionTargetsListProps = {
    transaction: WalletAccountTransaction;
    allOutputs: Target[];
    accountKey: AccountKey;
    isActionDisabled?: boolean;
    isPhishingTransaction?: boolean;
    amountTreatment?: TransactionDisplayAmountTreatment;
    areOwnOutputAmountsShown?: boolean;
};

export const TransactionTargetsList = ({
    transaction,
    allOutputs,
    accountKey,
    isActionDisabled,
    isPhishingTransaction,
    amountTreatment,
    areOwnOutputAmountsShown,
}: TransactionTargetsListProps) => (
    <>
        {allOutputs.map((target, i) => (
            <TransactionTarget
                key={i}
                {...target}
                transaction={transaction}
                accountKey={accountKey}
                isActionDisabled={isActionDisabled}
                isPhishingTransaction={isPhishingTransaction}
                amountTreatment={amountTreatment}
                areOwnOutputAmountsShown={areOwnOutputAmountsShown}
            />
        ))}
    </>
);

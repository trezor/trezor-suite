import { selectAccounts } from '@suite-common/wallet-core';
import { findAccountsByAddress } from '@suite-common/wallet-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

import { TransactionReviewAddress } from '../../TransactionReviewCard/TransactionReviewAddress';
import {
    useTransactionReviewFlow,
    useTransactionReviewSubject,
} from '../../TransactionReviewContext/useTransactionReviewContext';

type TransactionReviewOutputAddressProps = {
    value: string;
};

/**
 * An address of the transaction in review. It is shown before the device confirms it when the
 * user did not type it: a trade's or a stake's address, or one of their own accounts.
 */
export const TransactionReviewOutputAddress = ({ value }: TransactionReviewOutputAddressProps) => {
    const { symbol } = useTransactionReviewSubject().account;
    const { isTrading, stakeType } = useTransactionReviewFlow();
    const accounts = useSelector(selectAccounts);

    return (
        <TransactionReviewAddress
            value={value}
            isTrusted={
                isTrading ||
                !!stakeType ||
                findAccountsByAddress(symbol, value, accounts).length > 0
            }
        />
    );
};

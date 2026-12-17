import {
    type TransactionDisplay,
    type TransactionDisplayAmountLine,
} from '@suite-common/wallet-core';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';

import { TransactionAmountLineRow } from './TransactionAmountLineRow';
import { TransactionAmountLineRowLabel } from './TransactionAmountLineRowLabel';

type TransactionAmountLineRowsProps = {
    lines: TransactionDisplayAmountLine[];
    transaction: WalletAccountTransaction;
    display: Pick<TransactionDisplay, 'kind' | 'protocol'>;
    useFiatValues: boolean;
    isBlurred: boolean;
};

export const TransactionAmountLineRows = ({
    lines,
    transaction,
    display,
    useFiatValues,
    isBlurred,
}: TransactionAmountLineRowsProps) => (
    <>
        {lines.map((line, index) => (
            // The lines of one transaction never reorder, so the index is a stable key.
            <TransactionAmountLineRow
                key={index}
                line={line}
                label={
                    <TransactionAmountLineRowLabel transaction={transaction} display={display} />
                }
                blockTime={transaction.blockTime}
                useFiatValues={useFiatValues}
                isBlurred={isBlurred}
            />
        ))}
    </>
);

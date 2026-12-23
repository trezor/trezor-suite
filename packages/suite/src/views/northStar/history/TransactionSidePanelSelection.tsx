import { type ReactNode, useRef } from 'react';
import { useSelector } from 'react-redux';

import {
    TransactionRowSelectionContext,
    type TransactionRowTarget,
    getTransactionRowKey,
} from '#src/components/wallet/TransactionItem/TransactionRowSelectionContext';

import { useTransactionRowKeyboard } from './useTransactionRowKeyboard';
import { useSidePanel } from '../sidePanel/useSidePanel';
import { selectOpenTransactionPanel } from '../state/northStarSlice';

type TransactionSidePanelSelectionProps = {
    children: ReactNode;
};

/**
 * Makes the transaction rows inside it open the side panel instead of the modal. Clicking another
 * row swaps the content, clicking the open row again closes the panel, and the row stays marked.
 */
export const TransactionSidePanelSelection = ({ children }: TransactionSidePanelSelectionProps) => {
    const openTransaction = useSelector(selectOpenTransactionPanel);
    const containerRef = useRef<HTMLDivElement>(null);
    const { openSidePanel, closeSidePanel } = useSidePanel();

    // Rows on screen by their key, kept outside the render cycle: only the keyboard reads it.
    const rows = useRef(new Map<string, TransactionRowTarget>());

    const registerRow = (target: TransactionRowTarget) => {
        const rowKey = getTransactionRowKey(target);

        rows.current.set(rowKey, target);

        return () => {
            rows.current.delete(rowKey);
        };
    };

    const findRow = (target: TransactionRowTarget) =>
        [
            ...(containerRef.current?.querySelectorAll<HTMLElement>('[data-transaction-row]') ??
                []),
        ].find(row => row.dataset.transactionRow === getTransactionRowKey(target));

    const open = (target: TransactionRowTarget, row?: HTMLElement) =>
        openSidePanel({ kind: 'transaction', ...target }, row ?? findRow(target));

    const handleRowSelect = (target: TransactionRowTarget) => {
        const isOpenAlready =
            openTransaction?.accountKey === target.accountKey &&
            openTransaction.txid === target.txid;

        if (isOpenAlready) {
            closeSidePanel();
        } else {
            open(target);
        }
    };

    useTransactionRowKeyboard({
        containerRef,
        selectedRowKey:
            openTransaction === null ? undefined : getTransactionRowKey(openTransaction),
        onMove: (rowKey, row) => {
            const target = rows.current.get(rowKey);

            if (target !== undefined) {
                open(target, row);
            }
        },
    });

    return (
        <TransactionRowSelectionContext.Provider
            value={{ selected: openTransaction, onRowSelect: handleRowSelect, registerRow }}
        >
            <div ref={containerRef}>{children}</div>
        </TransactionRowSelectionContext.Provider>
    );
};

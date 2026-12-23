import { type RefObject, useEffect } from 'react';

const ROW_SELECTOR = '[data-transaction-row]';

const isTyping = (element: Element | null) =>
    element instanceof HTMLInputElement ||
    element instanceof HTMLTextAreaElement ||
    element instanceof HTMLSelectElement ||
    (element instanceof HTMLElement && element.isContentEditable);

type UseTransactionRowKeyboardParams = {
    containerRef: RefObject<HTMLElement | null>;
    /** The key of the row whose transaction is open. */
    selectedRowKey: string | undefined;
    onMove: (rowKey: string, row: HTMLElement) => void;
};

/**
 * ↑ and ↓ walk through the rows that are on screen while a transaction is open, and its details
 * follow. The order is read from the page, so it is what the user sees, whatever page, filter or
 * grouping the list is in.
 */
export const useTransactionRowKeyboard = ({
    containerRef,
    selectedRowKey,
    onMove,
}: UseTransactionRowKeyboardParams) => {
    useEffect(() => {
        if (selectedRowKey === undefined) {
            return;
        }

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') {
                return;
            }

            if (
                isTyping(document.activeElement) ||
                event.altKey ||
                event.metaKey ||
                event.ctrlKey
            ) {
                return;
            }

            const rows = [
                ...(containerRef.current?.querySelectorAll<HTMLElement>(ROW_SELECTOR) ?? []),
            ];
            const currentPosition = rows.findIndex(
                row => row.dataset.transactionRow === selectedRowKey,
            );

            if (currentPosition === -1) {
                return;
            }

            // The key is taken even at either end, so the page does not scroll away instead.
            event.preventDefault();

            const nextRow = rows[currentPosition + (event.key === 'ArrowDown' ? 1 : -1)];
            const nextRowKey = nextRow?.dataset.transactionRow;

            if (nextRow === undefined || nextRowKey === undefined) {
                return;
            }

            onMove(nextRowKey, nextRow);
            // Only as far as needed: the list must not jump while the user steps through it.
            nextRow.scrollIntoView({ block: 'nearest' });
        };

        document.addEventListener('keydown', handleKeyDown);

        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [containerRef, onMove, selectedRowKey]);
};

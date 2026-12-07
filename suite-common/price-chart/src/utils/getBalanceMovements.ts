import type { AccountBalanceHistory } from '@trezor/blockchain-link-types';

export type BalanceMovement = {
    /** Milliseconds, like the price points. */
    timestamp: number;
    /** Smallest network units, without what the account sent to itself. */
    received: number;
    sent: number;
};

export const getBalanceMovements = (
    histories: readonly AccountBalanceHistory[],
): BalanceMovement[] => {
    const movements: BalanceMovement[] = [];

    for (const { time, received, sent, sentToSelf } of histories) {
        const sentToSelfAmount = Number(sentToSelf ?? 0);
        const receivedAmount = Number(received) - sentToSelfAmount;
        const sentAmount = Number(sent) - sentToSelfAmount;

        if (receivedAmount !== 0 || sentAmount !== 0) {
            movements.push({ timestamp: time * 1000, received: receivedAmount, sent: sentAmount });
        }
    }

    // Each account's history is already in order; sorting merges the accounts.
    return movements.sort((a, b) => a.timestamp - b.timestamp);
};

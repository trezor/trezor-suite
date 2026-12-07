import type { BalanceMovement } from './getBalanceMovements';

const MAX_MARKER_COUNT = 30;

/**
 * The `maxGap` for an interval in milliseconds. Groups end up more than this apart, so there are
 * at most about 30.
 */
export const getBalanceMovementMaxGap = (interval: number) => interval / MAX_MARKER_COUNT;

/**
 * Merges sorted movements that follow each other within `maxGap` milliseconds into one movement at
 * their average time. Groups stay in order and never share a timestamp.
 */
export const groupBalanceMovements = (
    movements: readonly BalanceMovement[],
    maxGap: number,
): BalanceMovement[] => {
    const groups: BalanceMovement[] = [];
    let previousTimestamp = 0;
    let timestampSum = 0;
    let groupSize = 0;

    for (const movement of movements) {
        const group = groups.at(-1);

        if (group && movement.timestamp - previousTimestamp <= maxGap) {
            group.received += movement.received;
            group.sent += movement.sent;
            timestampSum += movement.timestamp;
            groupSize += 1;
            group.timestamp = Math.round(timestampSum / groupSize);
        } else {
            groups.push({ ...movement });
            timestampSum = movement.timestamp;
            groupSize = 1;
        }

        previousTimestamp = movement.timestamp;
    }

    return groups;
};

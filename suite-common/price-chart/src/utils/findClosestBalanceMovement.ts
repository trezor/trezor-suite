import type { BalanceMovement } from './getBalanceMovements';

/** The movement closest to `timestamp`, or `null` when none is within `maxDistance` milliseconds. */
export const findClosestBalanceMovement = <TMovement extends BalanceMovement>(
    movements: readonly TMovement[],
    timestamp: number,
    maxDistance: number,
): TMovement | null => {
    let closest: TMovement | null = null;
    let closestDistance = maxDistance;

    for (const movement of movements) {
        const distance = Math.abs(movement.timestamp - timestamp);

        if (distance <= closestDistance) {
            closest = movement;
            closestDistance = distance;
        }
    }

    return closest;
};

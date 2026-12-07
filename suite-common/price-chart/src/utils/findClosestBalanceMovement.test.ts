import { findClosestBalanceMovement } from './findClosestBalanceMovement';

const movement = (timestamp: number) => ({ timestamp, received: 1, sent: 0 });

describe('findClosestBalanceMovement', () => {
    it('returns the closest movement within the distance', () => {
        expect(findClosestBalanceMovement([movement(10), movement(20)], 17, 5)).toEqual(
            movement(20),
        );
    });

    it('returns null when no movement is within the distance', () => {
        expect(findClosestBalanceMovement([movement(10)], 20, 5)).toBeNull();
    });
});

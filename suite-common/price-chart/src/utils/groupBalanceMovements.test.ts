import { groupBalanceMovements } from './groupBalanceMovements';

const movement = (timestamp: number, received: number, sent: number) => ({
    timestamp,
    received,
    sent,
});

describe('groupBalanceMovements', () => {
    it('merges movements at the same time', () => {
        expect(groupBalanceMovements([movement(10, 5, 0), movement(10, 0, 5)], 0)).toEqual([
            movement(10, 5, 5),
        ]);
    });

    it('merges close movements at their average time and keeps distant ones apart', () => {
        expect(
            groupBalanceMovements(
                [movement(10, 1, 0), movement(20, 2, 0), movement(100, 0, 3)],
                10,
            ),
        ).toEqual([movement(15, 3, 0), movement(100, 0, 3)]);
    });
});

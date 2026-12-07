import { getBalanceMovements } from './getBalanceMovements';

const history = (time: number, received: string, sent: string, sentToSelf?: string) => ({
    time,
    txs: 1,
    received,
    sent,
    sentToSelf,
    rates: {},
});

describe('getBalanceMovements', () => {
    it('sorts movements of all accounts by time in milliseconds', () => {
        expect(getBalanceMovements([history(20, '0', '5'), history(10, '7', '0')])).toEqual([
            { timestamp: 10_000, received: 7, sent: 0 },
            { timestamp: 20_000, received: 0, sent: 5 },
        ]);
    });

    it('leaves out what the account sent to itself', () => {
        expect(getBalanceMovements([history(10, '100', '130', '100')])).toEqual([
            { timestamp: 10_000, received: 0, sent: 30 },
        ]);
    });

    it('drops rows without any movement', () => {
        expect(getBalanceMovements([history(10, '0', '0')])).toEqual([]);
    });
});

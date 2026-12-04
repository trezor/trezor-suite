import { v1Message } from './__fixtures__/solanaMessages';
import SolanaDescribeTransaction from './solanaDescribeTransaction';

describe('SolanaDescribeTransaction', () => {
    it('describes a v1 transaction with the priority fee from its config', async () => {
        const method = new SolanaDescribeTransaction({
            payload: {
                method: 'solanaDescribeTransaction',
                path: "m/44'/501'/0'/0'",
                serializedTx: v1Message,
            },
        });

        await expect(method.run()).resolves.toMatchObject({
            outputs: [
                { address: 'H9YxYwVaQkK5aMZDmYc99vGDu9UEXK2FVsDLrUkEzLAX', amount: '1000000' },
            ],
            fee: '17345',
            totalSpent: '1017345',
        });
    });
});

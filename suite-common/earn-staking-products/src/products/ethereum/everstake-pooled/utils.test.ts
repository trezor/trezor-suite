import { mockStakingTransaction } from '@suite-common/earn-staking-common/mocks';

import { getEverstakeOperation } from './utils';

const withMethodId = (methodId: string) =>
    mockStakingTransaction({
        ethereumSpecific: {
            status: 1,
            nonce: 6,
            gasLimit: 300_000,
            parsedData: { methodId, name: 'stake' },
        },
    });

describe('getEverstakeOperation', () => {
    it('reads the operation of a pool method', () => {
        expect(getEverstakeOperation(withMethodId('0x3A29DBAE'))).toBe('stake');
    });

    // The app records a transaction as pending when it broadcasts it, before the backend parses it.
    it('reads the operation of a transaction the app recorded, from its calldata', () => {
        const transaction = mockStakingTransaction({
            blockHeight: 0,
            ethereumSpecific: {
                status: -1,
                nonce: 6,
                gasLimit: 300_000,
                data: '0x76ec871c00000000000000000000000000000000000000000000000000000000000f4240',
            },
        });

        expect(getEverstakeOperation(transaction)).toBe('unstake');
    });

    it('reads no operation for a transfer, which carries no calldata', () => {
        const transaction = mockStakingTransaction({
            ethereumSpecific: { status: 1, nonce: 6, gasLimit: 21_000, data: '0x' },
        });

        expect(getEverstakeOperation(transaction)).toBeUndefined();
    });

    // A hostile backend could send a key of Object.prototype, which the store would freeze.
    it.each(['__proto__', 'constructor'])('reads no operation for a method id of %s', methodId => {
        expect(getEverstakeOperation(withMethodId(methodId))).toBeUndefined();
    });
});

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

    // A hostile backend could send a key of Object.prototype, which the store would freeze.
    it.each(['__proto__', 'constructor'])('reads no operation for a method id of %s', methodId => {
        expect(getEverstakeOperation(withMethodId(methodId))).toBeUndefined();
    });
});

import { type StakingTransaction } from '@suite-common/earn-staking-common';
import { mockStakingTransaction } from '@suite-common/earn-staking-common/mocks';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { getEverstakePoolDeployment } from './deployments';
import { getEverstakeOperation } from './utils';

const { poolAddress, accountingAddress } = getEverstakePoolDeployment(asNetworkSymbol('eth'));
const addresses = { poolAddress, accountingAddress };

const sentTo = (address: string): StakingTransaction['details'] => ({
    vin: [],
    vout: [{ n: 0, isAddress: true, addresses: [address] }],
    size: 0,
    totalInput: '0',
    totalOutput: '0',
});

const call = (
    methodId: string,
    to: string = poolAddress,
    overrides: Partial<StakingTransaction> = {},
) =>
    mockStakingTransaction({
        ethereumSpecific: {
            status: 1,
            nonce: 6,
            gasLimit: 300_000,
            parsedData: { methodId, name: 'stake' },
        },
        details: sentTo(to),
        ...overrides,
    });

describe('getEverstakeOperation', () => {
    it('reads the operation of a pool method, whatever the case of the addresses', () => {
        expect(
            getEverstakeOperation(call('0x3A29DBAE', poolAddress.toLowerCase()), addresses),
        ).toBe('stake');
        expect(getEverstakeOperation(call('0x33986ffa', accountingAddress), addresses)).toBe(
            'withdraw',
        );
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
            details: sentTo(poolAddress),
        });

        expect(getEverstakeOperation(transaction, addresses)).toBe('unstake');
    });

    it('reads no operation for a transfer, which carries no calldata', () => {
        const transaction = mockStakingTransaction({
            ethereumSpecific: { status: 1, nonce: 6, gasLimit: 21_000, data: '0x' },
            details: sentTo('0x0000000000000000000000000000000000000001'),
        });

        expect(getEverstakeOperation(transaction, addresses)).toBeUndefined();
    });

    // Another contract may share a selector; only a call to the product's contract stakes.
    it('reads no operation for a call to another contract, or to the wrong one', () => {
        const stranger = '0x0000000000000000000000000000000000000001';

        expect(getEverstakeOperation(call('0x76ec871c', stranger), addresses)).toBeUndefined();
        expect(getEverstakeOperation(call('0x33986ffa', poolAddress), addresses)).toBeUndefined();
        expect(
            getEverstakeOperation(call('0x3a29dbae', accountingAddress), addresses),
        ).toBeUndefined();
        expect(
            getEverstakeOperation(
                call('0x3a29dbae', poolAddress, { details: undefined }),
                addresses,
            ),
        ).toBeUndefined();
    });

    // A hostile backend could send a key of Object.prototype, which the store would freeze.
    it.each(['__proto__', 'constructor'])('reads no operation for a method id of %s', methodId => {
        expect(getEverstakeOperation(call(methodId), addresses)).toBeUndefined();
    });
});

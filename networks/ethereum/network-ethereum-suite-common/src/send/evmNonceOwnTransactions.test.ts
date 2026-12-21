import {
    type EvmNonceTransaction,
    getEvmNonceInfoFromOwnTransactions,
    getEvmNonceSets,
    isEvmTransactionSignedByDescriptor,
} from './evmNonce';

const DESCRIPTOR = '0x3f2329C9ADFbcCd9A84f52c906E936A42dA18CB8';

const transaction = (nonce: number, blockHeight = 21_000_000): EvmNonceTransaction => ({
    blockHeight,
    ethereumSpecific: { status: 1, nonce, gasLimit: 21_000 },
});

const pending = (nonce: number) => transaction(nonce, -1);

describe('isEvmTransactionSignedByDescriptor', () => {
    const details = (vin: { isAccountOwned?: boolean; addresses?: string[] }) => ({
        vin: [{ n: 0, isAddress: true, ...vin }],
        vout: [],
        size: 0,
        totalInput: '0',
        totalOutput: '0',
    });

    it('trusts the ownership flag the transform sets', () => {
        expect(
            isEvmTransactionSignedByDescriptor(details({ isAccountOwned: true }), DESCRIPTOR),
        ).toBe(true);
    });

    it('falls back to the input address, whatever its casing', () => {
        expect(
            isEvmTransactionSignedByDescriptor(
                details({ addresses: [DESCRIPTOR.toLowerCase()] }),
                DESCRIPTOR,
            ),
        ).toBe(true);
    });

    it("says no to another account's transaction and to one without details", () => {
        expect(
            isEvmTransactionSignedByDescriptor(details({ addresses: ['0xother'] }), DESCRIPTOR),
        ).toBe(false);
        expect(isEvmTransactionSignedByDescriptor(undefined, DESCRIPTOR)).toBe(false);
    });
});

describe('getEvmNonceSets', () => {
    it('keeps a confirmed nonce out of the pending set', () => {
        expect(getEvmNonceSets([transaction(5), pending(5), pending(6)])).toEqual({
            confirmedNonces: new Set([5]),
            pendingNonceSet: new Set([6]),
        });
    });
});

describe('getEvmNonceInfoFromOwnTransactions', () => {
    it('answers the confirmed nonce with nothing pending', () => {
        expect(
            getEvmNonceInfoFromOwnTransactions({ confirmedNonce: 1418, ownTransactions: [] }),
        ).toEqual({
            confirmedNonce: 1418,
            nextNonce: 1418,
            pendingNonces: [],
            confirmedNonces: [],
        });
    });

    it('walks past the contiguous pending transactions and stops at a gap', () => {
        expect(
            getEvmNonceInfoFromOwnTransactions({
                confirmedNonce: 1418,
                ownTransactions: [pending(1418), pending(1419), pending(1421)],
            }),
        ).toMatchObject({ nextNonce: 1420, pendingNonces: [1418, 1419, 1421] });
    });

    it('bridges a transaction the list confirmed before the backend did', () => {
        expect(
            getEvmNonceInfoFromOwnTransactions({
                confirmedNonce: 1418,
                ownTransactions: [transaction(1418), pending(1419)],
            }),
        ).toMatchObject({ nextNonce: 1420, confirmedNonces: [1418] });
    });

    it('never reaches an outlier nonce', () => {
        expect(
            getEvmNonceInfoFromOwnTransactions({
                confirmedNonce: 1418,
                ownTransactions: [transaction(335_753)],
            }),
        ).toMatchObject({ nextNonce: 1418, confirmedNonces: [335_753] });
    });
});

import { type WalletAccountTransaction } from '@suite-common/wallet-types';
import { getWrappedNativeAddress } from '@trezor/network-ethereum-suite-common';
import { asNetworkSymbol } from '@trezor/network-module-types';

import {
    findTrackedEvmTransaction,
    getEvmPendingTxStatus,
    getEvmReplacementTxid,
} from './evmPendingTxUtils';

const wrappedNativeAddress = getWrappedNativeAddress(asNetworkSymbol('eth'))!;
const vaultAddress = '0x58d97b57bb95320f9a05dc918aef65434969c2b2';
// deposit(uint256 assets, address receiver) into the vault.
const vaultDepositData =
    '0x6e553f65000000000000000000000000000000000000000000000000000000000098968000000000000000000000000009ea3721b5bf3b64b4418c38b603154d2d597fae3';

const accountDescriptor = '0x09ea3721b5bf3b64b4418c38b603154d2d597fae3';
const foreignSigner = '0x0f6666bc699aec39b846e898473e9caec5a6b821';
type CreateTransactionParams = {
    txid: string;
    nonce: number;
    data?: string;
    targetAddress?: string;
    rawRecipient?: string;
    value?: string;
    blockHeight?: number;
    type?: WalletAccountTransaction['type'];
    signer?: string;
};

// `signer` decides authorship (see isSignedByAccount): only a transaction this account signed
// carries the account's own nonce, so a foreign one must never be mistaken for a replacement.
const createTransaction = ({
    txid,
    nonce,
    data = '0xd0e30db0',
    targetAddress = wrappedNativeAddress,
    rawRecipient = targetAddress,
    value = '0',
    blockHeight = 1,
    type = 'sent',
    signer = accountDescriptor,
}: CreateTransactionParams) =>
    ({
        txid,
        symbol: 'eth',
        type,
        blockHeight,
        descriptor: accountDescriptor,
        details: {
            vin: [{ n: 0, isAddress: true, addresses: [signer] }],
            vout: [{ n: 0, isAddress: true, addresses: [rawRecipient], value }],
        },
        targets: [{ addresses: [targetAddress] }],
        internalTransfers: [],
        ethereumSpecific: {
            nonce,
            data,
            status: blockHeight > 0 ? 1 : -1,
        },
    }) as unknown as WalletAccountTransaction;

describe('EVM pending transaction tracking', () => {
    it('finds a replacement by its EVM nonce after the original txid disappears', () => {
        const replacement = createTransaction({ txid: 'replacement', nonce: 7 });

        expect(
            findTrackedEvmTransaction({
                transactions: [replacement],
                txid: 'original',
                nonce: 7,
            }),
        ).toEqual({ transaction: replacement, isReplacement: true });
    });

    it.each(['maxFeePerGas', 'gasPrice'] as const)(
        'follows the speed-up with the highest %s even when its total fee is lower',
        gasPriceField => {
            const createPending = (txid: string, gasPrice: string, fee: string) => {
                const transaction = createTransaction({ txid, nonce: 7, blockHeight: 0 });

                return {
                    ...transaction,
                    fee,
                    ethereumSpecific: {
                        ...transaction.ethereumSpecific,
                        [gasPriceField]: gasPrice,
                    },
                } as WalletAccountTransaction;
            };
            const original = createPending('original', '20', '1400');
            const first = createPending('first-bump', '22', '1540');
            const second = createPending('second-bump', '25', '1125');

            expect(
                findTrackedEvmTransaction({
                    transactions: [original, second, first],
                    txid: first.txid,
                }),
            ).toEqual({ transaction: second, isReplacement: true });
        },
    );

    it('prefers a mined cancellation over stale pending speed-ups at the same nonce', () => {
        const speedUp = createTransaction({ txid: 'speed-up', nonce: 7, blockHeight: 0 });
        const original = createTransaction({ txid: 'original', nonce: 7, blockHeight: 0 });
        const cancel = createTransaction({ txid: 'cancel', nonce: 7, data: '0x' });
        const trackedTransaction = findTrackedEvmTransaction({
            transactions: [speedUp, original, cancel],
            txid: original.txid,
        });

        expect(trackedTransaction?.transaction.txid).toBe(cancel.txid);
        expect(
            getEvmPendingTxStatus({
                txid: original.txid,
                trackedTransaction,
                expectedPurpose: 'wrap',
            }),
        ).toBe('failed');
    });

    it('finds an own replacement that reverted on-chain', () => {
        const reverted = createTransaction({ txid: 'replacement', nonce: 7, type: 'failed' });

        expect(
            findTrackedEvmTransaction({
                transactions: [reverted],
                txid: 'original',
                nonce: 7,
            }),
        ).toEqual({ transaction: reverted, isReplacement: true });
    });

    it('ignores an incoming transaction that coincidentally reuses the nonce', () => {
        // `ethereumSpecific.nonce` of a received transaction is the sender's counter, so a match
        // with our nonce is a coincidence and must not resolve the flow.
        expect(
            findTrackedEvmTransaction({
                transactions: [
                    createTransaction({
                        txid: 'incoming',
                        nonce: 7,
                        type: 'recv',
                        signer: foreignSigner,
                    }),
                ],
                txid: 'original',
                nonce: 7,
            }),
        ).toBeUndefined();
    });

    it('ignores a foreign transaction reverted on-chain at the same nonce', () => {
        // A reverted incoming transaction is relabelled 'failed' rather than 'recv', so authorship
        // — not the display type — is what keeps it out of the nonce lookup.
        expect(
            findTrackedEvmTransaction({
                transactions: [
                    createTransaction({
                        txid: 'foreign-failed',
                        nonce: 7,
                        type: 'failed',
                        signer: foreignSigner,
                    }),
                ],
                txid: 'original',
                nonce: 7,
            }),
        ).toBeUndefined();
    });

    it('picks the own replacement over a foreign transaction at the same nonce', () => {
        const replacement = createTransaction({ txid: 'replacement', nonce: 7 });

        expect(
            findTrackedEvmTransaction({
                transactions: [
                    createTransaction({
                        txid: 'incoming',
                        nonce: 7,
                        type: 'recv',
                        signer: foreignSigner,
                    }),
                    replacement,
                ],
                txid: 'original',
                nonce: 7,
            }),
        ).toEqual({ transaction: replacement, isReplacement: true });
    });

    it('does not look for a replacement without a nonce to follow', () => {
        expect(
            findTrackedEvmTransaction({
                transactions: [createTransaction({ txid: 'replacement', nonce: 7 })],
                txid: 'original',
            }),
        ).toBeUndefined();
    });

    it('stays pending while the transaction is not mined', () => {
        expect(
            getEvmPendingTxStatus({
                txid: 'original',
                trackedTransaction: {
                    transaction: createTransaction({
                        txid: 'original',
                        nonce: 7,
                        blockHeight: 0,
                    }),
                    isReplacement: false,
                },
                expectedPurpose: 'wrap',
            }),
        ).toBe('pending');
    });

    it('stays pending while nothing is tracked yet', () => {
        expect(
            getEvmPendingTxStatus({
                txid: 'original',
                trackedTransaction: undefined,
                expectedPurpose: 'deposit',
            }),
        ).toBe('pending');
    });

    it('confirms a replacement that preserves the operation', () => {
        const replacement = createTransaction({ txid: 'replacement', nonce: 7 });

        expect(
            getEvmPendingTxStatus({
                txid: 'original',
                trackedTransaction: { transaction: replacement, isReplacement: true },
                expectedPurpose: 'wrap',
            }),
        ).toBe('confirmed');
    });

    it.each([
        ['wrap', '0xd0e30db0'],
        ['unwrap', '0x2e1a7d4d0000000000000000000000000000000000000000000000000de0b6b3a7640000'],
    ] as const)(
        'uses the actual recipient to classify %s replacements',
        (expectedPurpose, data) => {
            const transaction = createTransaction({
                txid: 'replacement',
                nonce: 7,
                data,
                rawRecipient: wrappedNativeAddress,
                targetAddress: accountDescriptor,
            });
            const differentCall = createTransaction({
                txid: 'different-call',
                nonce: 7,
                data,
                rawRecipient: vaultAddress,
                targetAddress: wrappedNativeAddress,
            });

            expect(
                getEvmPendingTxStatus({
                    txid: 'original',
                    trackedTransaction: { transaction, isReplacement: true },
                    expectedPurpose,
                }),
            ).toBe('confirmed');
            expect(
                getEvmPendingTxStatus({
                    txid: 'original',
                    trackedTransaction: { transaction: differentCall, isReplacement: true },
                    expectedPurpose,
                }),
            ).toBe('failed');
        },
    );

    it.each([
        {
            data: '0xABCDEF',
            value: '10',
            expectedStatus: 'confirmed',
            expectedReplacement: 'replacement',
        },
        {
            data: '0xABCDEF00',
            value: '10',
            expectedStatus: 'failed',
            expectedReplacement: undefined,
        },
        { data: '0xABCDEF', value: '11', expectedStatus: 'failed', expectedReplacement: undefined },
    ])(
        'checks calldata and native value when a replacement must repeat the exact call ($data, $value)',
        ({ data, value, expectedStatus, expectedReplacement }) => {
            const txid = 'original';
            const original = createTransaction({
                txid,
                nonce: 7,
                data: '0xabcdef',
                targetAddress: vaultAddress,
                value: '10',
                blockHeight: 0,
            });
            const replacement = createTransaction({
                txid: 'replacement',
                nonce: 7,
                data,
                targetAddress: vaultAddress,
                value,
            });
            const trackedTransaction = findTrackedEvmTransaction({
                transactions: [original, replacement],
                txid,
            });
            const expectedOperation = { to: vaultAddress, data: 'abcdef', value: '0xa' };

            expect(
                getEvmPendingTxStatus({
                    txid,
                    trackedTransaction,
                    expectedPurpose: 'deposit',
                    expectedOperation,
                }),
            ).toBe(expectedStatus);
            expect(getEvmReplacementTxid({ trackedTransaction, expectedOperation })).toBe(
                expectedReplacement,
            );
        },
    );

    it('fails when the transaction is replaced by a different operation', () => {
        const cancellation = createTransaction({
            txid: 'cancellation',
            nonce: 7,
            data: '0x',
        });

        expect(
            getEvmPendingTxStatus({
                txid: 'original',
                trackedTransaction: { transaction: cancellation, isReplacement: true },
                expectedPurpose: 'wrap',
            }),
        ).toBe('failed');
    });

    it('trusts a confirmation under the tracked txid without re-deriving its purpose', () => {
        // A txid commits to the calldata that was signed, so the transaction the account lists
        // under it is the submitted one whatever its purpose resolves to.
        const opaque = createTransaction({ txid: 'deposit', nonce: 7, data: '0xdeadbeef' });

        expect(
            getEvmPendingTxStatus({
                txid: 'deposit',
                trackedTransaction: { transaction: opaque, isReplacement: false },
                expectedPurpose: 'deposit',
            }),
        ).toBe('confirmed');
    });

    it('confirms a vault deposit that was mined as submitted', () => {
        const deposit = createTransaction({
            txid: 'deposit',
            nonce: 7,
            data: vaultDepositData,
            targetAddress: vaultAddress,
        });

        expect(
            getEvmPendingTxStatus({
                txid: 'deposit',
                trackedTransaction: { transaction: deposit, isReplacement: false },
                expectedPurpose: 'deposit',
            }),
        ).toBe('confirmed');
    });

    it('fails a vault deposit cancelled by a self-transfer at the same nonce', () => {
        const cancellation = createTransaction({
            txid: 'cancellation',
            nonce: 7,
            data: '0x',
            targetAddress: accountDescriptor,
        });

        expect(
            getEvmPendingTxStatus({
                txid: 'deposit',
                trackedTransaction: { transaction: cancellation, isReplacement: true },
                expectedPurpose: 'deposit',
            }),
        ).toBe('failed');
    });

    it('fails a transaction that reverted on-chain', () => {
        const reverted = {
            ...createTransaction({ txid: 'deposit', nonce: 7, data: vaultDepositData }),
            type: 'failed',
        } as WalletAccountTransaction;

        expect(
            getEvmPendingTxStatus({
                txid: 'deposit',
                trackedTransaction: { transaction: reverted, isReplacement: false },
                expectedPurpose: 'deposit',
            }),
        ).toBe('failed');
    });

    it('resolves to no status without a tracked txid', () => {
        expect(getEvmPendingTxStatus({ txid: null, expectedPurpose: 'deposit' })).toBeNull();
    });
});

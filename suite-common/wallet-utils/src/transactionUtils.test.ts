import { testMocks } from '@suite-common/test-utils';
import { type NetworkFeature } from '@suite-common/wallet-config';
import { type FormState } from '@suite-common/wallet-types';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import {
    type GeneralPrecomposedTransactionFinal,
    type WalletAccountTransaction,
    asAccountDescriptor,
} from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { SOLANA_BLOCKHASH_VALIDITY_MS } from '@trezor/network-solana/constants';

import * as fixtures from './__fixtures__/transactionUtils';
import {
    type MonthKey,
    analyzeTransactions,
    enhanceTransaction,
    findChainedTransactions,
    generateTransactionMonthKey,
    getAccountTransactions,
    getCardanoStakingAmount,
    getConfirmations,
    getDecreaseOutputId,
    getEvmNonceStatus,
    getEvmPrivatePendingHint,
    getPendingEvmNonceStatus,
    getProviderTransactionValidityMs,
    getRbfParams,
    getTargetAmount,
    getTransactionWithLowestNonce,
    groupJointTransactions,
    groupTokensTransactionsByContractAddress,
    groupTransactionsByDate,
    isPending,
    isTransactionBumpable,
    isTransactionCancellable,
    parseTransactionDateKey,
    parseTransactionMonthKey,
    sumTransactions,
} from './transactionUtils';

const ethSymbol = asNetworkSymbol('eth');
const btcSymbol = asNetworkSymbol('btc');

const { getWalletTransaction } = testMocks;

const ACCOUNT_DESCRIPTOR = '0x37567E60ab231b7D7f26B5b34FDD719098E4Ee1b';
const RBF_ACCOUNT_DESCRIPTOR = '0x1111111111111111111111111111111111111111';
const CONTRACT_ADDRESS = '0x2222222222222222222222222222222222222222';
const TOKEN_RECIPIENT = '0x3333333333333333333333333333333333333333';
const TOKEN_CONTRACT = '0x4444444444444444444444444444444444444444';
const TRANSFER_FROM_DATA =
    '0x23b872dd' +
    '0000000000000000000000001111111111111111111111111111111111111111' +
    '0000000000000000000000003333333333333333333333333333333333333333' +
    '000000000000000000000000000000000000000000000000000000001dcd6500';
const ERC4626_DEPOSIT_DATA =
    '0x6e553f65' +
    '00000000000000000000000000000000000000000000000000000000000f4240' +
    '0000000000000000000000001111111111111111111111111111111111111111';
// A stranger who signed (and paid for) a transaction that blockbook indexes against the account
// because one of its token transfers names the account as the sender.
const FOREIGN_SIGNER = '0x0F6666bC699aec39b846E898473e9CAec5a6b821';

const ethereumAccount = mockWalletAccount({
    symbol: ethSymbol,
    descriptor: asAccountDescriptor(RBF_ACCOUNT_DESCRIPTOR),
});
type GetPendingTokenMovingContractTransactionParams = {
    data: string;
    nativeValue: string;
    tokenAmount: string;
};

const getPendingTokenMovingContractTransaction = ({
    data,
    nativeValue,
    tokenAmount,
}: GetPendingTokenMovingContractTransactionParams) =>
    getWalletTransaction({
        descriptor: asAccountDescriptor(RBF_ACCOUNT_DESCRIPTOR),
        symbol: ethSymbol,
        type: 'sent',
        txid: '0xpending-contract-call',
        blockHeight: -1,
        amount: nativeValue,
        rbf: true,
        ethereumSpecific: {
            status: -1,
            nonce: 45,
            gasLimit: 100_000,
            gasPrice: '1000000000',
            data,
        },
        details: {
            ...getWalletTransaction().details,
            vin: [
                {
                    n: 0,
                    addresses: [RBF_ACCOUNT_DESCRIPTOR],
                    isAddress: true,
                    isOwn: true,
                    isAccountOwned: true,
                },
            ],
            vout: [
                {
                    n: 0,
                    addresses: [CONTRACT_ADDRESS],
                    isAddress: true,
                    value: nativeValue,
                },
            ],
            totalOutput: nativeValue,
        },
        tokens: [
            {
                type: 'sent',
                standard: 'ERC20',
                amount: tokenAmount,
                from: RBF_ACCOUNT_DESCRIPTOR,
                to: TOKEN_RECIPIENT,
                contract: TOKEN_CONTRACT,
                name: 'USD Coin',
                symbol: 'USDC',
                decimals: 6,
            },
        ],
    });

type EvmTransactionParams = {
    nonce: number;
    blockHeight?: number;
    type?: WalletAccountTransaction['type'];
    txid?: string;
};

// Nonce derivation keys off authorship, so an EVM fixture has to say who signed it. `isAccountOwned`
// is set exactly as enhanceVinVout would set it at transform time.
const getEvmTransaction = (
    signer: string,
    { nonce, blockHeight = 100, type = 'sent', txid }: EvmTransactionParams,
) =>
    getWalletTransaction({
        descriptor: asAccountDescriptor(ACCOUNT_DESCRIPTOR),
        symbol: ethSymbol,
        type,
        blockHeight,
        ...(txid ? { txid } : {}),
        ethereumSpecific: { nonce } as any,
        details: {
            ...getWalletTransaction().details,
            vin: [
                {
                    n: 0,
                    isAddress: true,
                    addresses: [signer],
                    isAccountOwned: signer === ACCOUNT_DESCRIPTOR || undefined,
                },
            ],
        },
    });

const getOwnEvmTransaction = (params: EvmTransactionParams) =>
    getEvmTransaction(ACCOUNT_DESCRIPTOR, params);

const getForeignEvmTransaction = (params: EvmTransactionParams) =>
    getEvmTransaction(FOREIGN_SIGNER, params);

// isTransactionCancellable/isTransactionBumpable only check for the presence of rbfParams, not
// their shape, so any valid value serves for the positive cases.
const rbfParams: WalletAccountTransaction['rbfParams'] = {
    type: 'bitcoin',
    txid: 'txid',
    utxo: [],
    outputs: [],
    feeRate: '1',
    baseFee: 144,
};

const buildBumpFeeRbfTx = (useNativeRbf: boolean): GeneralPrecomposedTransactionFinal =>
    ({
        rbfType: 'bump-fee',
        useNativeRbf,
    }) as unknown as GeneralPrecomposedTransactionFinal;

const buildCancelRbfTx = (): GeneralPrecomposedTransactionFinal =>
    ({
        rbfType: 'cancel',
    }) as unknown as GeneralPrecomposedTransactionFinal;

const buildNonRbfTx = (): GeneralPrecomposedTransactionFinal =>
    ({}) as unknown as GeneralPrecomposedTransactionFinal;

describe('transaction utils', () => {
    describe('parseTransactionDateKey', () => {
        it('parses date key correctly', () => {
            expect(parseTransactionDateKey('2019-10-05')).toEqual(new Date(2019, 9, 5));
        });
    });

    describe('parseTransactionMonthKey', () => {
        it('parses month key correctly', () => {
            expect(parseTransactionMonthKey('2023-01-01T00:00:00.000Z' as MonthKey)).toEqual(
                new Date('2023-01'),
            );
        });
    });

    describe('isPending', () => {
        Object.keys(fixtures.isPending).forEach(f => {
            it(f, () => {
                const { isPending: pendingFixtures } = fixtures;
                // @ts-expect-error: indexing with noUncheckedIndexedAccess
                const transaction: (typeof pendingFixtures)[string] = pendingFixtures[f];
                const { blockHeight } = transaction;
                expect(isPending(transaction)).toEqual(!blockHeight || blockHeight < 0);
            });
        });
    });

    describe('getConfirmations', () => {
        it('returns 0 for a pending transaction', () => {
            expect(getConfirmations(getWalletTransaction({ blockHeight: 0 }), 100)).toBe(0);
        });

        it('counts blocks from the transaction block to the tip', () => {
            expect(getConfirmations(getWalletTransaction({ blockHeight: 90 }), 100)).toBe(11);
        });

        it('returns 1 for a mined transaction when the tip lags behind it', () => {
            expect(getConfirmations(getWalletTransaction({ blockHeight: 100 }), 90)).toBe(1);
        });

        it('returns 1 for a mined transaction when the tip is unknown', () => {
            expect(getConfirmations(getWalletTransaction({ blockHeight: 100 }), 0)).toBe(1);
        });
    });

    describe('isTransactionCancellable', () => {
        it('is cancellable for a pending sent tx with rbfParams on an rbf network', () => {
            const tx = getWalletTransaction({ type: 'sent', rbfParams });
            expect(isTransactionCancellable(tx, true, ['rbf', 'sign-verify'])).toBe(true);
        });

        it('is not cancellable for a received tx (never has rbfParams)', () => {
            const tx = getWalletTransaction({ type: 'recv', rbfParams: undefined });
            expect(isTransactionCancellable(tx, true, ['rbf'])).toBe(false);
        });

        it('is not cancellable for a pending tx without rbfParams (e.g. a non-replaceable swap)', () => {
            const tx = getWalletTransaction({ type: 'sent', rbfParams: undefined });
            expect(isTransactionCancellable(tx, true, ['rbf'])).toBe(false);
        });

        it('is not cancellable when the tx is not pending', () => {
            const tx = getWalletTransaction({ type: 'sent', rbfParams });
            expect(isTransactionCancellable(tx, false, ['rbf'])).toBe(false);
        });

        it('is not cancellable for a self tx', () => {
            const tx = getWalletTransaction({ type: 'self', rbfParams });
            expect(isTransactionCancellable(tx, true, ['rbf'])).toBe(false);
        });

        it('is not cancellable for a joint (coinjoin) tx', () => {
            const tx = getWalletTransaction({ type: 'joint', rbfParams });
            expect(isTransactionCancellable(tx, true, ['rbf'])).toBe(false);
        });

        it('is not cancellable on a network without the rbf feature (e.g. LTC, ETC)', () => {
            const tx = getWalletTransaction({ type: 'sent', rbfParams });
            expect(isTransactionCancellable(tx, true, ['sign-verify', 'graph'])).toBe(false);
        });

        it('is not cancellable when the network has no features', () => {
            const tx = getWalletTransaction({ type: 'sent', rbfParams });
            expect(isTransactionCancellable(tx, true, undefined)).toBe(false);
        });
    });

    describe('groupTransactionsByDate', () => {
        it('groups by day', () => {
            const groupedTxs = groupTransactionsByDate([
                getWalletTransaction({ blockTime: 1565792979, blockHeight: undefined }),
                getWalletTransaction({ blockTime: 1565792979, blockHeight: 5 }),
                getWalletTransaction({ blockTime: 1565792379, blockHeight: 4 }),
                getWalletTransaction({ blockHeight: 0, blockTime: 0 }),
                getWalletTransaction({ blockTime: 1570147200, blockHeight: 2 }),
                getWalletTransaction({ blockTime: 1570127200, blockHeight: 3 }),
                getWalletTransaction({ blockHeight: 0, blockTime: undefined }),
            ]);
            expect(groupedTxs).toEqual({
                'no-blocktime': [
                    getWalletTransaction({ blockHeight: 0, blockTime: 0 }),
                    getWalletTransaction({ blockHeight: 0, blockTime: undefined }),
                ],
                '2019-10-4': [getWalletTransaction({ blockTime: 1570147200, blockHeight: 2 })],
                '2019-10-3': [getWalletTransaction({ blockTime: 1570127200, blockHeight: 3 })],
                '2019-8-14': [
                    getWalletTransaction({ blockTime: 1565792979, blockHeight: undefined }),
                    getWalletTransaction({ blockTime: 1565792979, blockHeight: 5 }),
                    getWalletTransaction({ blockTime: 1565792379, blockHeight: 4 }),
                ],
            });
        });

        it('groups by month', () => {
            const groupedTxs = groupTransactionsByDate(
                [
                    getWalletTransaction({ blockTime: 1565792979, blockHeight: undefined }),
                    getWalletTransaction({ blockTime: 1565792979, blockHeight: 5 }),
                    getWalletTransaction({ blockTime: 1565792379, blockHeight: 4 }),
                    getWalletTransaction({ blockHeight: 0, blockTime: 0 }),
                    getWalletTransaction({ blockTime: 1570147200, blockHeight: 2 }),
                    getWalletTransaction({ blockTime: 1570127200, blockHeight: 3 }),
                    getWalletTransaction({ blockHeight: 0, blockTime: undefined }),
                ],
                'month',
            );

            const firstBlocktime = 1570127200;
            const secondBlocktime = 1565792979;
            const firstMonth = generateTransactionMonthKey(new Date(firstBlocktime * 1000));
            const secondMonth = generateTransactionMonthKey(new Date(secondBlocktime * 1000));
            expect(groupedTxs).toEqual({
                'no-blocktime': [
                    getWalletTransaction({ blockHeight: 0, blockTime: 0 }),
                    getWalletTransaction({ blockHeight: 0, blockTime: undefined }),
                ],
                [firstMonth]: [
                    getWalletTransaction({ blockTime: firstBlocktime, blockHeight: 3 }),
                    getWalletTransaction({ blockTime: 1570147200, blockHeight: 2 }),
                ],
                [secondMonth]: [
                    getWalletTransaction({ blockTime: secondBlocktime, blockHeight: undefined }),
                    getWalletTransaction({ blockTime: secondBlocktime, blockHeight: 5 }),
                    getWalletTransaction({ blockTime: 1565792379, blockHeight: 4 }),
                ],
            });
        });
    });

    describe('getTransactionWithLowestNonce', () => {
        it('ethereum network', () => {
            const transactionGroups = {
                '2019-10-3': [getOwnEvmTransaction({ nonce: 1 })],
                '2019-10-4': [getOwnEvmTransaction({ nonce: 0 })],
                '2019-8-14': [
                    getOwnEvmTransaction({ nonce: 2 }),
                    getOwnEvmTransaction({ nonce: 3 }),
                ],
            };

            const transactionWithLowestNonce: WalletAccountTransaction | null =
                getTransactionWithLowestNonce(transactionGroups);

            expect(transactionWithLowestNonce).toStrictEqual(getOwnEvmTransaction({ nonce: 0 }));
        });

        it('non ethereum network', () => {
            const transactionGroups = {
                '2019-10-4': [getWalletTransaction()],
                '2019-10-3': [getWalletTransaction()],
                '2019-8-14': [getWalletTransaction(), getWalletTransaction()],
            };

            const transactionWithLowestNonce: WalletAccountTransaction | null =
                getTransactionWithLowestNonce(transactionGroups);

            expect(transactionWithLowestNonce).toStrictEqual(null);
        });

        it('returns the own tx with the lowest nonce across multiple dates, ignoring txs the account did not sign', () => {
            const recvTx = getForeignEvmTransaction({ nonce: 0, type: 'recv' });
            // A stranger's transfer *out of* the account: labelled 'sent', but its nonce is the
            // stranger's, so it must not steal the bump-fee slot from our own lowest-nonce tx.
            const foreignSentTx = getForeignEvmTransaction({ nonce: 0 });

            const sentTxLow = getOwnEvmTransaction({ nonce: 1 });
            const sentTxHigh = getOwnEvmTransaction({ nonce: 5 });
            const sentTxMid = getOwnEvmTransaction({ nonce: 3 });

            const transactionGroups = {
                '2019-10-2': [recvTx, foreignSentTx], // nonce = 0 (should be ignored)
                '2019-10-3': [sentTxHigh], // nonce = 5
                '2019-10-4': [sentTxMid, sentTxLow], // nonce = 3 and 1 (should return 1)
            };

            const result = getTransactionWithLowestNonce(transactionGroups);

            expect(result).toBe(sentTxLow);
        });

        it('returns null when the account signed none of the transactions', () => {
            const transactionGroups = {
                '2019-10-04': [
                    getForeignEvmTransaction({ nonce: 1, type: 'recv' }),
                    getForeignEvmTransaction({ nonce: 2 }),
                ],
            };

            const result = getTransactionWithLowestNonce(transactionGroups);

            expect(result).toBeNull();
        });
    });

    describe('groupJointTransactions', () => {
        it('groups joint transactions', () => {
            type Tx = ReturnType<typeof getWalletTransaction>;
            // @ts-expect-error: indexing with noUncheckedIndexedAccess
            const [j1, r2, j3, j4, s5, s6, j7, f8, j9, j10, j11]: [
                Tx,
                Tx,
                Tx,
                Tx,
                Tx,
                Tx,
                Tx,
                Tx,
                Tx,
                Tx,
                Tx,
            ] = (
                [
                    'joint',
                    'recv',
                    'joint',
                    'joint',
                    'sent',
                    'sent',
                    'joint',
                    'failed',
                    'joint',
                    'joint',
                    'joint',
                ] as const
            ).map((type, blockHeight) => getWalletTransaction({ type, blockHeight }));
            const groupedTxs = groupJointTransactions([
                j1,
                r2,
                j3,
                j4,
                s5,
                s6,
                j7,
                f8,
                j9,
                j10,
                j11,
            ]);
            expect(groupedTxs).toEqual([
                { type: 'single-tx', tx: j1 },
                { type: 'single-tx', tx: r2 },
                { type: 'joint-batch', rounds: [j3, j4] },
                { type: 'single-tx', tx: s5 },
                { type: 'single-tx', tx: s6 },
                { type: 'single-tx', tx: j7 },
                { type: 'single-tx', tx: f8 },
                { type: 'joint-batch', rounds: [j9, j10, j11] },
            ]);
        });
    });

    describe('groupTokensTransactionsByContractAddress', () => {
        it('groups tokens by contract address', () => {
            const groupedTokensTxs = groupTokensTransactionsByContractAddress([
                getWalletTransaction({ symbol: ethSymbol }),
                getWalletTransaction({ symbol: ethSymbol }),
                getWalletTransaction({ symbol: ethSymbol }),
                getWalletTransaction({
                    symbol: ethSymbol,
                    tokens: [
                        {
                            ...fixtures.token,
                            contract: '0x01',
                        },
                    ],
                }),
                getWalletTransaction({
                    symbol: ethSymbol,
                    tokens: [
                        {
                            ...fixtures.token,
                            contract: '0x02',
                        },
                    ],
                }),
                getWalletTransaction({
                    symbol: ethSymbol,
                    tokens: [
                        {
                            ...fixtures.token,
                            contract: '0x02',
                        },
                    ],
                }),
            ]);
            expect(groupedTokensTxs).toEqual({
                '0x01': [
                    getWalletTransaction({
                        symbol: ethSymbol,
                        tokens: [
                            {
                                ...fixtures.token,
                                contract: '0x01',
                            },
                        ],
                    }),
                ],
                '0x02': [
                    getWalletTransaction({
                        symbol: ethSymbol,
                        tokens: [
                            {
                                ...fixtures.token,
                                contract: '0x02',
                            },
                        ],
                    }),
                    getWalletTransaction({
                        symbol: ethSymbol,
                        tokens: [
                            {
                                ...fixtures.token,
                                contract: '0x02',
                            },
                        ],
                    }),
                ],
            });
        });
    });

    describe('analyzeTransactions', () => {
        fixtures.analyzeTransactions.forEach(f => {
            it(f.description, () => {
                expect(
                    analyzeTransactions(f.fresh as any, f.known as any, { blockHeight: 0 }),
                ).toEqual(f.result);
            });
        });

        // Kept out of the shared fixtures, which packages/suite indexes into by position.
        describe('a block with no hash to identify it', () => {
            const tx = (blockHeight: number, txid: string) => ({ blockHeight, txid }) as any;

            it('adds a second transaction that landed in the same block', () => {
                const result = analyzeTransactions(
                    [tx(4, '4b'), tx(4, '4a'), tx(3, '3')],
                    [tx(4, '4a'), tx(3, '3')],
                    { blockHeight: 0 },
                );

                expect(result).toEqual({
                    newTransactions: [tx(4, '4b')],
                    add: [tx(4, '4b')],
                    remove: [],
                });
            });

            it('does not add a transaction it already knows', () => {
                const result = analyzeTransactions(
                    [tx(4, '4a'), tx(3, '3')],
                    [tx(4, '4a'), tx(3, '3')],
                    {
                        blockHeight: 0,
                    },
                );

                expect(result).toEqual({ newTransactions: [], add: [], remove: [] });
            });
        });

        fixtures.analyzeTransactionsPrepending.forEach(f => {
            it(`analyzeTransactions: ${f.description}`, () => {
                expect(
                    analyzeTransactions(f.fresh as any, f.known as any, {
                        blockHeight: f.blockHeight,
                    }),
                ).toEqual(f.result);
            });
        });

        // The stored list is written by index (see transactionsReducer `addTransaction`), so a
        // partially paginated account holds empty slots. `getAccountTransactions` passes that array
        // through unfiltered.
        it('confirms a pre-pending tx even when the known list has empty slots', () => {
            const known = [
                { blockHeight: undefined, blockHash: '1', txid: '1', deadline: 5 },
                { blockHeight: 3, blockHash: '3', txid: '3' },
                undefined,
                { blockHeight: 2, blockHash: '2', txid: '2' },
            ];

            const fresh = [
                { blockHeight: 4, blockHash: '1', txid: '1' },
                { blockHeight: 3, blockHash: '3', txid: '3' },
                { blockHeight: 2, blockHash: '2', txid: '2' },
            ];

            expect(analyzeTransactions(fresh as any, known as any, { blockHeight: 4 })).toEqual({
                newTransactions: [{ blockHeight: 4, blockHash: '1', txid: '1' }],
                add: [{ blockHeight: 4, blockHash: '1', txid: '1' }],
                remove: [],
            });
        });
    });

    describe('sumTransactions (cardano staking)', () => {
        fixtures.sumTransactionsCardanoStaking.forEach(f => {
            it(f.description, () => {
                expect(sumTransactions(f.transactions).toString()).toEqual(f.result);
            });
        });
    });

    describe('getCardanoStakingAmount', () => {
        fixtures.getCardanoStakingAmount.forEach(f => {
            it(f.description, () => {
                expect(getCardanoStakingAmount(f.cardanoSpecific)).toEqual(f.result);
            });
        });
    });

    describe('enhanceTransaction', () => {
        fixtures.enhanceTransaction.forEach(f => {
            it('enhances transaction', () => {
                expect(enhanceTransaction(f.tx as any, f.account)).toEqual(f.result);
            });
        });
    });

    describe('getRbfParams', () => {
        fixtures.getRbfParams.forEach(f => {
            it(f.description, () => {
                expect(getRbfParams(f.tx as any, f.account as any)).toEqual(f.result);
            });
        });

        it('preserves zero native value for a token-moving transferFrom call', () => {
            const transaction = getPendingTokenMovingContractTransaction({
                data: TRANSFER_FROM_DATA,
                nativeValue: '0',
                tokenAmount: '500000000',
            });

            expect(getRbfParams(transaction, ethereumAccount)).toEqual({
                type: 'ethereum',
                txid: transaction.txid,
                outputs: [
                    {
                        type: 'payment',
                        address: CONTRACT_ADDRESS,
                        amount: '0',
                        formattedAmount: '0',
                    },
                ],
                ethereumNonce: 45,
                transactionData: TRANSFER_FROM_DATA,
                gasPrice: '1',
                maxFeePerGas: '',
                maxPriorityFeePerGas: '',
            });
        });

        it('keeps the token amount for an ERC-4626 deposit call', () => {
            const transaction = getPendingTokenMovingContractTransaction({
                data: ERC4626_DEPOSIT_DATA,
                nativeValue: '0',
                tokenAmount: '1000000',
            });

            expect(getRbfParams(transaction, ethereumAccount)?.outputs).toEqual([
                {
                    type: 'payment',
                    address: CONTRACT_ADDRESS,
                    token: TOKEN_CONTRACT,
                    amount: '1000000',
                    formattedAmount: '1',
                },
            ]);
        });
    });

    describe('findChainedTransactions', () => {
        fixtures.findChainedTransactions.forEach(f => {
            it(f.description, () => {
                const chained = findChainedTransactions(
                    f.descriptor,
                    f.txid,
                    f.transactions as any,
                );
                if (!chained || !f.result) {
                    expect(chained).toEqual(f.result);

                    return;
                }

                expect(
                    chained.own.map(t => ({
                        txid: t.txid,
                    })),
                ).toEqual(f.result.own);
                expect(
                    chained.others.map(t => ({
                        txid: t.txid,
                    })),
                ).toEqual(f.result.others);
            });
        });
    });

    describe('getEvmPrivatePendingHint', () => {
        type PendingTxParams = { txid?: string };

        const pendingTx = (nonce: number, { txid = `0x${nonce}` }: PendingTxParams = {}) =>
            getOwnEvmTransaction({ nonce, blockHeight: -1, txid });

        it('returns undefined when there is no pending own-nonce tx', () => {
            expect(getEvmPrivatePendingHint([])).toBeUndefined();
            // an incoming pending tx does not consume our nonce and must not be declared
            const incoming = getForeignEvmTransaction({ nonce: 41, blockHeight: -1, type: 'recv' });
            expect(getEvmPrivatePendingHint([incoming])).toBeUndefined();
        });

        it('declares a local pending nonce and its txid', () => {
            expect(getEvmPrivatePendingHint([pendingTx(41)])).toEqual({
                nonces: [41],
                txids: ['0x41'],
            });
        });

        it('declares every pending nonce the account signed, whatever the tx is labelled', () => {
            const transactions = [
                getOwnEvmTransaction({
                    nonce: 43,
                    blockHeight: -1,
                    txid: '0x43',
                    type: 'contract',
                }),
                pendingTx(41),
                getOwnEvmTransaction({ nonce: 42, blockHeight: -1, txid: '0x42', type: 'self' }),
                pendingTx(44),
            ];
            expect(getEvmPrivatePendingHint(transactions)).toEqual({
                nonces: [41, 42, 43, 44],
                txids: ['0x41', '0x42', '0x43', '0x44'],
            });
        });

        it('never declares a pending tx the account did not sign', () => {
            // A stranger's mempool transferFrom(account, …) is labelled 'sent' and indexed against
            // the account. Declaring its nonce would have blockbook report a pending nonce the
            // account never used, and its txid is not ours to declare either.
            const transactions = [
                getForeignEvmTransaction({ nonce: 40, blockHeight: -1, txid: '0x40' }),
                getForeignEvmTransaction({ nonce: 45, blockHeight: -1, txid: '0x45' }),
            ];
            expect(getEvmPrivatePendingHint(transactions)).toBeUndefined();
        });

        it('excludes the nonce and txid of a tx that is already locally confirmed', () => {
            const confirmedTx41 = getOwnEvmTransaction({ nonce: 41, txid: '0x41-confirmed' });
            const transactions = [confirmedTx41, pendingTx(41), pendingTx(42)];
            expect(getEvmPrivatePendingHint(transactions)).toEqual({
                nonces: [42],
                txids: ['0x42'],
            });
        });

        it('dedupes the shared nonce of an RBF replacement but declares both txids', () => {
            // speed-up/cancel keeps the same nonce, only the txid changes — one nonce, both hashes
            const transactions = [
                pendingTx(41, { txid: '0xnew' }),
                pendingTx(41, { txid: '0xold' }),
            ];
            expect(getEvmPrivatePendingHint(transactions)).toEqual({
                nonces: [41],
                txids: ['0xnew', '0xold'],
            });
        });
    });

    describe('getPendingEvmNonceStatus', () => {
        it('nonce below confirmedNonce with a confirmed tx at that nonce is superseded', () => {
            // A different confirmed tx occupies 1470, so it is present in confirmedNonces.
            const bounds = {
                confirmedNonce: 1471,
                nextNonce: 1472,
                pendingNonces: [1471],
                confirmedNonces: [1470],
            };
            expect(getPendingEvmNonceStatus(1470, bounds)).toBe('superseded');
        });

        it('nonce below confirmedNonce but with no confirmed tx there is ok (just-sent, list not caught up)', () => {
            // Regression: right after sending, the live confirmed-nonce fetch already counts the nonce
            // as confirmed while the just-broadcast tx has not landed in selectAccountTransactions yet,
            // so nothing is confirmed at 1470 locally. Must NOT flash 'superseded' at a healthy tx.
            const bounds = {
                confirmedNonce: 1471,
                nextNonce: 1471,
                pendingNonces: [],
                confirmedNonces: [],
            };
            expect(getPendingEvmNonceStatus(1470, bounds)).toBe('ok');
        });

        it('nonce above nextNonce is a gap', () => {
            const bounds = {
                confirmedNonce: 41,
                nextNonce: 42,
                pendingNonces: [],
                confirmedNonces: [],
            };
            expect(getPendingEvmNonceStatus(44, bounds)).toBe('gap');
        });

        it('nonce within the pending range is ok', () => {
            const bounds = {
                confirmedNonce: 41,
                nextNonce: 44,
                pendingNonces: [41, 42, 43],
                confirmedNonces: [],
            };
            expect(getPendingEvmNonceStatus(42, bounds)).toBe('ok');
        });
    });

    describe('getEvmNonceStatus', () => {
        const bounds = {
            confirmedNonce: 41,
            nextNonce: 43,
            pendingNonces: [41, 42],
            confirmedNonces: [],
        };

        it('below confirmedNonce is superseded', () => {
            expect(getEvmNonceStatus(40, bounds)).toBe('superseded');
        });

        it('matching an own pending nonce is a replacement', () => {
            expect(getEvmNonceStatus(41, bounds)).toBe('replacement');
            expect(getEvmNonceStatus(42, bounds)).toBe('replacement');
        });

        it('above nextNonce is a gap', () => {
            expect(getEvmNonceStatus(44, bounds)).toBe('gap');
        });

        it('below nextNonce but not a known pending nonce is still a replacement', () => {
            // e.g. displayNonce/pendingNonces resolved from slightly different snapshots of the
            // local tx list — the range itself is authoritative, not just the known nonce set.
            expect(getEvmNonceStatus(42, { ...bounds, pendingNonces: [] })).toBe('replacement');
        });

        it('equal to nextNonce with no colliding pending tx is ok', () => {
            expect(getEvmNonceStatus(43, bounds)).toBe('ok');
        });
    });

    describe('isTransactionBumpable', () => {
        const rbfFeatures: NetworkFeature[] = ['rbf'];
        const bumpableTx = (overrides?: Partial<WalletAccountTransaction>) =>
            getWalletTransaction({ type: 'sent', rbfParams, ...overrides });

        it('is true with rbfParams, the rbf network feature, no deadline and a non-joint tx', () => {
            expect(isTransactionBumpable(bumpableTx(), rbfFeatures)).toBe(true);
        });

        it('is false without rbfParams', () => {
            expect(isTransactionBumpable(bumpableTx({ rbfParams: undefined }), rbfFeatures)).toBe(
                false,
            );
        });

        it('is false when the network has no rbf feature', () => {
            expect(isTransactionBumpable(bumpableTx(), [])).toBe(false);
            expect(isTransactionBumpable(bumpableTx(), undefined)).toBe(false);
        });

        it('is false when the tx has a deadline (e.g. a time-boxed swap)', () => {
            expect(isTransactionBumpable(bumpableTx({ deadline: 123456 }), rbfFeatures)).toBe(
                false,
            );
        });

        it("is false for a 'joint' (coinjoin) tx", () => {
            expect(isTransactionBumpable(bumpableTx({ type: 'joint' }), rbfFeatures)).toBe(false);
        });
    });

    describe('getAccountTransactions', () => {
        fixtures.getAccountTransactions.forEach(f => {
            it(f.testName, () => {
                expect(getAccountTransactions(f.account.key, f.transactions as any)).toEqual(
                    f.result,
                );
            });
        });
    });

    describe('getTargetAmount', () => {
        type Target = WalletAccountTransaction['targets'][number];

        const buildTarget = (target: Partial<Target>): Target => ({
            addresses: ['mvbu1Gdy8SUjTenqerxUaZyYjmveZvt33q'],
            isAddress: true,
            n: 0,
            ...target,
        });

        it('returns null when there is no target and the transaction amount is zero', () => {
            const transaction = getWalletTransaction({ amount: '0' });

            expect(getTargetAmount(undefined, transaction)).toBeNull();
        });

        it('returns the formatted transaction amount when there is no target', () => {
            const transaction = getWalletTransaction({
                symbol: btcSymbol,
                amount: '1000',
            });

            expect(getTargetAmount(undefined, transaction)).toBe('0.00001');
        });

        it('returns the formatted target amount for a non "sent to self" target', () => {
            const target = buildTarget({ amount: '2000', isAccountTarget: true });
            const transaction = getWalletTransaction({
                symbol: btcSymbol,
                type: 'recv',
                amount: '1000',
                targets: [target],
            });

            expect(getTargetAmount(target, transaction)).toBe('0.00002');
        });

        it('returns the formatted amount of an external target in a sent transaction', () => {
            const externalTarget = buildTarget({ amount: '500', isAccountTarget: false });
            const transaction = getWalletTransaction({
                symbol: btcSymbol,
                type: 'sent',
                amount: '1000',
                targets: [externalTarget],
            });

            expect(getTargetAmount(externalTarget, transaction)).toBe('0.000005');
        });

        it('returns the transaction amount for a "sent to self" target when there is no external target', () => {
            const selfTarget = buildTarget({ amount: '1000', isAccountTarget: true, n: 1 });
            const transaction = getWalletTransaction({
                symbol: btcSymbol,
                type: 'sent',
                amount: '1000',
                targets: [selfTarget],
            });

            expect(getTargetAmount(selfTarget, transaction)).toBe('0.00001');
        });

        it('returns null for a "sent to self" target when an external target is also present', () => {
            const selfTarget = buildTarget({ amount: '1000', isAccountTarget: true, n: 1 });
            const externalTarget = buildTarget({ amount: '500', isAccountTarget: false, n: 0 });
            const transaction = getWalletTransaction({
                symbol: btcSymbol,
                type: 'sent',
                amount: '1000',
                targets: [selfTarget, externalTarget],
            });

            expect(getTargetAmount(selfTarget, transaction)).toBeNull();
        });
    });

    describe('getDecreaseOutputId', () => {
        const precomposedForm = { setMaxOutputId: 2 } as unknown as FormState;

        it('returns the form setMaxOutputId for a native RBF bump-fee transaction', () => {
            expect(getDecreaseOutputId(buildBumpFeeRbfTx(true), precomposedForm)).toBe(2);
        });

        it('returns undefined when the transaction is undefined', () => {
            expect(getDecreaseOutputId(undefined, precomposedForm)).toBeUndefined();
        });

        it('returns undefined for a bump-fee transaction that is not native RBF', () => {
            expect(getDecreaseOutputId(buildBumpFeeRbfTx(false), precomposedForm)).toBeUndefined();
        });

        it('returns undefined for a cancel RBF transaction', () => {
            expect(getDecreaseOutputId(buildCancelRbfTx(), precomposedForm)).toBeUndefined();
        });

        it('returns undefined for a non-RBF transaction', () => {
            expect(getDecreaseOutputId(buildNonRbfTx(), precomposedForm)).toBeUndefined();
        });

        it('returns undefined when the form is missing', () => {
            expect(getDecreaseOutputId(buildBumpFeeRbfTx(true), undefined)).toBeUndefined();
        });
    });
});

describe('getProviderTransactionValidityMs', () => {
    it('returns the blockhash validity for solana', () => {
        expect(getProviderTransactionValidityMs('solana')).toBe(SOLANA_BLOCKHASH_VALIDITY_MS);
    });

    it('returns undefined where a provider transaction does not expire', () => {
        expect(getProviderTransactionValidityMs('ethereum')).toBeUndefined();
        expect(getProviderTransactionValidityMs(undefined)).toBeUndefined();
    });
});

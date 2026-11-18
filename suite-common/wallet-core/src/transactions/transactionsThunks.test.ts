import {
    type Address,
    type TransactionSerializable,
    encodeFunctionData,
    erc20Abi,
    serializeTransaction,
} from 'viem';

import { type TestCompositionStore, createTestCompositionRoot } from '@suite-common/test-utils';
import { asNetworkSymbol } from '@suite-common/wallet-config';
import {
    type Account,
    type FormState,
    type PrecomposedTransactionCardanoFinal,
    type PrecomposedTransactionFinal,
    type SolanaTxMeta,
    type StakeType,
    asAccountDescriptor,
} from '@suite-common/wallet-types';
import {
    mockAccountToken,
    mockWalletAccount,
    networkSpecificDefaultCardano,
    networkSpecificDefaultEthereum,
    networkSpecificDefaultSolana,
} from '@suite-common/wallet-types/mocks';
import { isPending } from '@suite-common/wallet-utils';
import { type AccountInfo } from '@trezor/connect';
import {
    SOLANA_BLOCKHASH_VALIDITY_BLOCKS,
    SOLANA_SLOT_TIME_MS,
} from '@trezor/network-solana/constants';
import { createMockDispatch } from '@trezor/redux-utils/mocks';

import { transactionsActions } from './transactionsActions';
import { transactionsInitialState } from './transactionsReducer';
import {
    type AddFakePendingCardanoTxThunkState,
    type AddFakePendingEvmTxThunkState,
    type AddFakePendingSolanaTxThunkState,
    type AddFakePendingStellarTxThunkState,
    addFakePendingCardanoTxThunk,
    addFakePendingEvmSignedTxThunk,
    addFakePendingEvmTxThunk,
    addFakePendingSolanaSendTxThunk,
    addFakePendingSolanaStakeTxThunk,
    addFakePendingStellarTxThunk,
    hasTransactionsPageAfter,
} from './transactionsThunks';
import { blockchainInitialState } from '../blockchain/blockchainReducer';

const OWN_ADDRESS = 'addr1-own';
const OWN_PATH = "m/1852'/1815'/0'/0/0";
const CHANGE_ADDRESS = 'addr1-change';
const CHANGE_PATH = "m/1852'/1815'/0'/1/0";
const RECIPIENT_ADDRESS = 'addr1-recipient';
const PREV_TXID = 'ab'.repeat(32);
const POLICY_ID = 'policy-id';
const ASSET_NAME_HEX = '544f4b';
const TOKEN_UNIT = POLICY_ID + ASSET_NAME_HEX;

const createAddress = (address: string, path: string) => ({
    address,
    path,
    transfers: 1,
    balance: '0',
    sent: '0',
    received: '0',
});

const createUtxo = (amount: string, unit?: string) => ({
    txid: PREV_TXID,
    vout: 0,
    confirmations: 10,
    address: OWN_ADDRESS,
    path: OWN_PATH,
    amount,
    blockHeight: 90,
    cardanoSpecific: unit ? { unit } : undefined,
});

const account = mockWalletAccount(
    {
        symbol: asNetworkSymbol('ada'),
        descriptor: asAccountDescriptor('descriptor'),
        addresses: {
            change: [createAddress(CHANGE_ADDRESS, CHANGE_PATH)],
            used: [createAddress(OWN_ADDRESS, OWN_PATH)],
            unused: [],
        },
        utxo: [createUtxo('5000000'), createUtxo('7', TOKEN_UNIT)],
        tokens: [
            {
                standard: 'BLOCKFROST',
                contract: TOKEN_UNIT,
                name: 'Token',
                symbol: 'TOK',
                decimals: 2,
                balance: '7',
            },
        ],
    },
    networkSpecificDefaultCardano,
);

type PrecomposedTransaction = Pick<
    PrecomposedTransactionCardanoFinal,
    'totalSpent' | 'fee' | 'inputs' | 'outputs'
>;

const precomposedTransaction: PrecomposedTransaction = {
    totalSpent: '2170000',
    fee: '170000',
    inputs: [{ path: OWN_PATH, prev_hash: PREV_TXID, prev_index: 0 }],
    outputs: [
        { address: RECIPIENT_ADDRESS, amount: '2000000' },
        { addressParameters: { addressType: 0, path: CHANGE_PATH }, amount: '2830000' },
    ],
};

const BLOCK_HEIGHT = 100;

const initStore = () =>
    createTestCompositionRoot<void, AddFakePendingCardanoTxThunkState>({
        preloadedState: {
            wallet: {
                blockchain: { ada: { blockHeight: BLOCK_HEIGHT } },
            },
        },
    }).services.store;

const dispatchFakePendingTx = async (
    store: TestCompositionStore<AddFakePendingCardanoTxThunkState, void>,
    transaction: PrecomposedTransaction = precomposedTransaction,
) => {
    await store.dispatch(
        addFakePendingCardanoTxThunk({
            precomposedTransaction: transaction,
            txid: 'test-txid',
            account,
        }),
    );

    return store.getActions().find(transactionsActions.addTransaction.match);
};

describe('addFakePendingCardanoTxThunk', () => {
    it('stores the pending tx with the fee excluded from the amount, matching the confirmed tx from blockfrost', async () => {
        const addTransactionAction = await dispatchFakePendingTx(initStore());

        expect(addTransactionAction?.payload.transactions).toEqual([
            expect.objectContaining({
                txid: 'test-txid',
                type: 'sent',
                amount: '2000000',
                fee: '170000',
                totalSpent: '2170000',
                blockHash: undefined,
                deadline: 145,
            }),
        ]);
    });

    it('fills targets and inputs/outputs from the precomposed tx, excluding the change output from targets', async () => {
        const addTransactionAction = await dispatchFakePendingTx(initStore());

        const [transaction] = addTransactionAction?.payload.transactions ?? [];

        expect(transaction?.targets).toEqual([
            {
                n: 0,
                addresses: [RECIPIENT_ADDRESS],
                isAddress: true,
                amount: '2000000',
                isAccountTarget: undefined,
            },
        ]);
        expect(transaction?.details).toEqual({
            vin: [
                {
                    n: 0,
                    addresses: [OWN_ADDRESS],
                    isAddress: true,
                    value: '5000000',
                    isAccountOwned: true,
                },
            ],
            vout: [
                {
                    n: 0,
                    addresses: [RECIPIENT_ADDRESS],
                    isAddress: true,
                    value: '2000000',
                    isAccountOwned: undefined,
                },
                {
                    n: 1,
                    addresses: [CHANGE_ADDRESS],
                    isAddress: true,
                    value: '2830000',
                    isAccountOwned: true,
                },
            ],
            size: 0,
            totalInput: '5000000',
            totalOutput: '4830000',
        });
    });

    it('reports a native token transfer to the recipient, like the confirmed tx from blockfrost', async () => {
        const addTransactionAction = await dispatchFakePendingTx(initStore(), {
            totalSpent: '1370000',
            fee: '170000',
            inputs: [{ path: OWN_PATH, prev_hash: PREV_TXID, prev_index: 0 }],
            outputs: [
                {
                    address: RECIPIENT_ADDRESS,
                    amount: '1200000',
                    tokenBundle: [
                        {
                            policyId: POLICY_ID,
                            tokenAmounts: [{ assetNameBytes: ASSET_NAME_HEX, amount: '5' }],
                        },
                    ],
                },
                {
                    addressParameters: { addressType: 0, path: CHANGE_PATH },
                    amount: '3630000',
                    tokenBundle: [
                        {
                            policyId: POLICY_ID,
                            tokenAmounts: [{ assetNameBytes: ASSET_NAME_HEX, amount: '2' }],
                        },
                    ],
                },
            ],
        });

        const [transaction] = addTransactionAction?.payload.transactions ?? [];

        expect(transaction?.amount).toBe('1200000');
        expect(transaction?.tokens).toEqual([
            {
                type: 'sent',
                standard: 'BLOCKFROST',
                amount: '5',
                from: 'descriptor',
                to: RECIPIENT_ADDRESS,
                contract: TOKEN_UNIT,
                name: 'Token',
                symbol: 'TOK',
                decimals: 2,
            },
        ]);
    });

    it('marks a tx whose outputs all belong to the account as sent to self, with only the fee as the amount', async () => {
        const addTransactionAction = await dispatchFakePendingTx(initStore(), {
            totalSpent: '170000',
            fee: '170000',
            inputs: [{ path: OWN_PATH, prev_hash: PREV_TXID, prev_index: 0 }],
            outputs: [
                { address: OWN_ADDRESS, amount: '2000000' },
                { addressParameters: { addressType: 0, path: CHANGE_PATH }, amount: '2830000' },
            ],
        });

        const [transaction] = addTransactionAction?.payload.transactions ?? [];

        expect(transaction).toEqual(
            expect.objectContaining({
                type: 'self',
                amount: '170000',
                targets: [
                    {
                        n: 0,
                        addresses: [OWN_ADDRESS],
                        isAddress: true,
                        amount: '2000000',
                        isAccountTarget: true,
                    },
                ],
                tokens: [],
            }),
        );
    });

    it('keeps the pending tx alive for 15 minutes worth of Cardano blocks, as Blockfrost only reports the tx once it is confirmed and indexed', async () => {
        const addTransactionAction = await dispatchFakePendingTx(initStore());

        const [transaction] = addTransactionAction?.payload.transactions ?? [];
        const cardanoBlockTimeSeconds = 20;

        expect(transaction?.deadline).toBe(
            BLOCK_HEIGHT + Math.ceil((15 * 60) / cardanoBlockTimeSeconds),
        );
    });
});

describe('addFakePendingStellarTxThunk', () => {
    const stellarAccount = {
        key: 'GAXSFOOGF4ELO5HT5PTN23T5XE6D5QWL3YBHSVQ2HWOFEJNYYMRJENBV-xlm-device',
        descriptor: 'GAXSFOOGF4ELO5HT5PTN23T5XE6D5QWL3YBHSVQ2HWOFEJNYYMRJENBV',
        deviceState: 'device-state',
        symbol: 'xlm',
        networkType: 'stellar',
    } as unknown as Account;
    const recipient = 'GA5ZSEJYB37JRC5AVCIA5MOP4RHTM335X2KGX3IHOJAPP5RE34K4KZVN';
    const contractToken = {
        standard: 'STELLAR-CONTRACT',
        contract: 'CCW67TSZV3SSS2HXMBQ5JFGCKJNXKZM7UQUWUZPUTHXSTZLEO7SJMI75',
        name: 'USD Coin',
        symbol: 'USDC',
        decimals: 7,
    };

    const initStellarStore = () =>
        createTestCompositionRoot<void, AddFakePendingStellarTxThunkState>({
            preloadedState: { wallet: { blockchain: { xlm: { blockHeight: BLOCK_HEIGHT } } } },
        }).services.store;

    const dispatchStellarFakeTx = async (
        stellarPrecomposedTransaction: Record<string, unknown>,
        memo?: string,
    ) => {
        const store = initStellarStore();
        await store.dispatch(
            addFakePendingStellarTxThunk({
                precomposedTransaction: stellarPrecomposedTransaction as any,
                memo,
                txid: 'stellar-hash',
                account: stellarAccount,
            }),
        );

        return store.getActions().find(transactionsActions.addTransaction.match)?.payload
            .transactions[0];
    };

    it('stores a native payment with the amount in stroops, its memo and a ledger-based deadline', async () => {
        const transaction = await dispatchStellarFakeTx(
            { outputs: [{ address: recipient, amount: '50000000' }], fee: '100' },
            'invoice 42',
        );

        expect(transaction).toEqual(
            expect.objectContaining({
                txid: 'stellar-hash',
                type: 'sent',
                amount: '50000000',
                fee: '100',
                blockHash: undefined,
                targets: [{ n: 0, addresses: [recipient], isAddress: true, amount: '50000000' }],
                tokens: [],
                stellarSpecific: {
                    memo: 'invoice 42',
                    feeSource: stellarAccount.descriptor,
                    operationType: 'payment',
                },
                deadline: BLOCK_HEIGHT + Math.ceil((15 * 60) / 5),
            }),
        );
    });

    it('stores a contract-token transfer as a token movement in base units with no native amount', async () => {
        const transaction = await dispatchStellarFakeTx({
            outputs: [{ address: recipient, amount: '50000000' }],
            fee: '1234',
            token: contractToken,
        });

        expect(transaction).toEqual(
            expect.objectContaining({
                type: 'sent',
                amount: '0',
                fee: '1234',
                targets: [],
                tokens: [
                    expect.objectContaining({
                        type: 'sent',
                        standard: 'STELLAR-CONTRACT',
                        contract: contractToken.contract,
                        amount: '50000000',
                        decimals: 7,
                        from: stellarAccount.descriptor,
                        to: recipient,
                    }),
                ],
                stellarSpecific: expect.objectContaining({
                    memo: undefined,
                    operationType: 'invokeHostFunction',
                }),
            }),
        );
    });

    it('does nothing for an account of another network', async () => {
        const store = initStellarStore();
        await store.dispatch(
            addFakePendingStellarTxThunk({
                precomposedTransaction: {
                    outputs: [{ address: recipient, amount: '1' }],
                    fee: '1',
                } as any,
                txid: 'x',
                account: { ...stellarAccount, networkType: 'ripple' } as Account,
            }),
        );

        expect(store.getActions().find(transactionsActions.addTransaction.match)).toBeUndefined();
    });
});

describe('Solana fake pending transactions', () => {
    const SOL_DESCRIPTOR = asAccountDescriptor('soldescriptor');
    const SOL_RECIPIENT = 'sol-recipient';
    const SOL_FEE = '5000';
    const SOL_DEADLINE = BLOCK_HEIGHT + Math.ceil((3 * 60) / (SOLANA_SLOT_TIME_MS / 1000));

    const solanaAccount = mockWalletAccount(
        { symbol: asNetworkSymbol('sol'), descriptor: SOL_DESCRIPTOR },
        networkSpecificDefaultSolana,
    );

    const state: AddFakePendingSolanaTxThunkState = {
        wallet: {
            blockchain: {
                ...blockchainInitialState,
                sol: { ...blockchainInitialState.sol, blockHeight: BLOCK_HEIGHT },
            },
        },
    };
    const getState = () => state;

    const getAddedTransaction = (actions: unknown[]) =>
        actions.find(transactionsActions.addTransaction.match)?.payload.transactions[0];

    describe('addFakePendingSolanaSendTxThunk', () => {
        it('stores a native transfer as sent with the fee included in the amount', async () => {
            const { actions, dispatch } = createMockDispatch({ getState });

            await addFakePendingSolanaSendTxThunk({
                precomposedTransaction: {
                    outputs: [{ address: SOL_RECIPIENT, amount: '1000' }],
                    fee: SOL_FEE,
                },
                txid: 'sol-send-txid',
                account: solanaAccount,
            })(dispatch, getState, {});

            expect(getAddedTransaction(actions)).toEqual(
                expect.objectContaining({
                    txid: 'sol-send-txid',
                    type: 'sent',
                    amount: '6000',
                    fee: SOL_FEE,
                    targets: [
                        { n: 0, addresses: [SOL_RECIPIENT], isAddress: true, amount: '1000' },
                    ],
                    tokens: [],
                    internalTransfers: [],
                    solanaSpecific: undefined,
                    deadline: SOL_DEADLINE,
                }),
            );
        });
    });

    describe('addFakePendingSolanaStakeTxThunk', () => {
        const dispatchStakeTransaction = async (
            stakeType: StakeType,
            solanaTxMeta?: SolanaTxMeta,
            fee = SOL_FEE,
        ) => {
            const { actions, dispatch } = createMockDispatch({ getState });

            await addFakePendingSolanaStakeTxThunk({
                precomposedTransaction: {
                    outputs: [{ address: SOL_DESCRIPTOR, amount: '1000' }],
                    fee,
                    solanaTxMeta,
                },
                stakeType,
                txid: `sol-${stakeType}-txid`,
                account: solanaAccount,
            })(dispatch, getState, {});

            return getAddedTransaction(actions);
        };

        it('stores a claim as a pending stake operation that credits the account', async () => {
            const transaction = await dispatchStakeTransaction('claim');

            expect(transaction).toEqual(
                expect.objectContaining({
                    txid: 'sol-claim-txid',
                    type: 'sent',
                    amount: '0',
                    fee: SOL_FEE,
                    targets: [],
                    internalTransfers: [
                        { type: 'recv', from: '', to: SOL_DESCRIPTOR, amount: '1000' },
                    ],
                    solanaSpecific: {
                        status: 'pending',
                        stakeOperation: { type: 'claim', amount: '1000' },
                    },
                    deadline: SOL_DEADLINE,
                }),
            );
            expect(transaction && isPending(transaction)).toBe(true);
        });

        it('expires with the blockhash of the stake when the metadata carries its last valid height', async () => {
            const transaction = await dispatchStakeTransaction('stake', {
                deviceAmountLamports: '1000',
                feeLamports: SOL_FEE,
                rentLamports: '0',
                feeIncludingRentLamports: SOL_FEE,
                lastValidBlockHeight: 1000,
            });

            expect(transaction?.deadline).toBe(1000 + SOLANA_BLOCKHASH_VALIDITY_BLOCKS);
        });

        it('stores a stake with the staked amount and the fee as the balance change', async () => {
            const transaction = await dispatchStakeTransaction('stake');

            expect(transaction).toEqual(
                expect.objectContaining({
                    type: 'sent',
                    amount: '6000',
                    internalTransfers: [],
                    solanaSpecific: {
                        status: 'pending',
                        stakeOperation: { type: 'stake', amount: '1000' },
                    },
                }),
            );
        });

        it('stores an unstake without a balance change', async () => {
            const transaction = await dispatchStakeTransaction('unstake');

            expect(transaction).toEqual(
                expect.objectContaining({
                    type: 'sent',
                    amount: '0',
                    internalTransfers: [],
                    solanaSpecific: {
                        status: 'pending',
                        stakeOperation: { type: 'unstake', amount: '1000' },
                    },
                }),
            );
        });

        it('prefers the amount the device reviewed over the form output', async () => {
            const transaction = await dispatchStakeTransaction('claim', {
                deviceAmountLamports: '2500',
                feeLamports: SOL_FEE,
                rentLamports: '0',
                feeIncludingRentLamports: SOL_FEE,
            });

            expect(transaction?.solanaSpecific?.stakeOperation?.amount).toBe('2500');
        });

        it('counts the rent of a new stake account once and reports the bare network fee', async () => {
            const RENT = '2282880';
            const transaction = await dispatchStakeTransaction(
                'stake',
                {
                    deviceAmountLamports: '2283880',
                    feeLamports: SOL_FEE,
                    rentLamports: RENT,
                    feeIncludingRentLamports: '2287880',
                },
                '2287880',
            );

            expect(transaction).toEqual(
                expect.objectContaining({
                    amount: '2288880',
                    fee: SOL_FEE,
                    solanaSpecific: {
                        status: 'pending',
                        stakeOperation: { type: 'stake', amount: '2283880' },
                    },
                }),
            );
        });

        it('does nothing for an account on another network', async () => {
            const { actions, dispatch } = createMockDispatch({ getState });

            await addFakePendingSolanaStakeTxThunk({
                precomposedTransaction: {
                    outputs: [{ address: OWN_ADDRESS, amount: '1000' }],
                    fee: SOL_FEE,
                },
                stakeType: 'claim',
                txid: 'ada-claim-txid',
                account,
            })(dispatch, getState, {});

            expect(getAddedTransaction(actions)).toBeUndefined();
        });
    });
});

describe('EVM fake pending transactions', () => {
    const EVM_RECIPIENT = '0x00000000219ab540356cBB839Cbe05303d7705Fa';
    const EVM_TXID = `0x${'cd'.repeat(32)}`;
    const EVM_BLOCK_TIME = 12;
    const EVM_DEADLINE = BLOCK_HEIGHT + (15 * 60) / EVM_BLOCK_TIME;

    const ethAccount = mockWalletAccount(
        { symbol: asNetworkSymbol('eth') },
        networkSpecificDefaultEthereum,
    );

    const state: AddFakePendingEvmTxThunkState = {
        wallet: {
            blockchain: {
                ...blockchainInitialState,
                eth: { ...blockchainInitialState.eth, blockHeight: BLOCK_HEIGHT },
            },
            fees: {
                eth: {
                    status: 'loaded',
                    data: {
                        blockHeight: BLOCK_HEIGHT,
                        blockTime: EVM_BLOCK_TIME,
                        minFee: 1,
                        maxFee: 100,
                        minPriorityFee: 1,
                        levels: [],
                    },
                },
            },
            transactions: transactionsInitialState,
            accounts: [ethAccount],
        },
    };
    const getState = () => state;

    const getAddedTransaction = (actions: unknown[]) =>
        actions.find(transactionsActions.addTransaction.match)?.payload.transactions[0];

    describe('addFakePendingEvmTxThunk', () => {
        it('stores a send form transaction with the nonce it was signed with', async () => {
            const { actions, dispatch } = createMockDispatch({ getState });

            await addFakePendingEvmTxThunk({
                precomposedTransaction: {
                    type: 'final',
                    outputs: [{ type: 'payment', address: EVM_RECIPIENT, amount: '1000' }],
                    fee: '42000',
                    feePerByte: '2',
                    feeLimit: '21000',
                    totalSpent: '43000',
                } as unknown as PrecomposedTransactionFinal,
                precomposedForm: { transactionData: '' } as FormState,
                txid: EVM_TXID,
                account: ethAccount,
                ethereumNonce: '7',
            })(dispatch, getState, {});

            expect(getAddedTransaction(actions)).toEqual(
                expect.objectContaining({
                    txid: EVM_TXID,
                    type: 'sent',
                    amount: '1000',
                    fee: '42000',
                    deadline: EVM_DEADLINE,
                    targets: [
                        { n: 0, addresses: [EVM_RECIPIENT], isAddress: true, amount: '1000' },
                    ],
                    ethereumSpecific: expect.objectContaining({
                        status: -1,
                        nonce: 7,
                        gasLimit: 21000,
                        gasPrice: '2000000000',
                        maxFeePerGas: undefined,
                    }),
                }),
            );
        });
    });

    describe('addFakePendingEvmSignedTxThunk', () => {
        const TOKEN_CONTRACT = '0x128cC466B61f542da60c70e3aA11c10e19B84EDB';
        const TOKEN_AMOUNT = 1_500_000n;
        const accountToken = mockAccountToken({
            contract: TOKEN_CONTRACT.toLowerCase(),
            symbol: 'TKN',
            decimals: 6,
        });
        const tokenTransferData = encodeFunctionData({
            abi: erc20Abi,
            functionName: 'transfer',
            args: [EVM_RECIPIENT, TOKEN_AMOUNT],
        });

        // Placeholder values: the thunk reads the transaction fields, not who signed them.
        const signature = { r: `0x${'11'.repeat(32)}`, s: `0x${'22'.repeat(32)}`, v: 27n } as const;
        const serialize = (transaction: TransactionSerializable) =>
            serializeTransaction(transaction, signature);

        it('stores the EIP-1559 transaction that was signed, with the maximum fee', async () => {
            const { actions, dispatch } = createMockDispatch({ getState });

            await addFakePendingEvmSignedTxThunk({
                serializedTx: serialize({
                    chainId: 1,
                    to: EVM_RECIPIENT.toLowerCase() as Address,
                    value: 1000n,
                    data: '0x095ea7b3',
                    gas: 50000n,
                    maxFeePerGas: 2_000_000_000n,
                    maxPriorityFeePerGas: 1_000_000_000n,
                    nonce: 7,
                }),
                txid: EVM_TXID,
                account: ethAccount,
            })(dispatch, getState, {});

            expect(getAddedTransaction(actions)).toEqual(
                expect.objectContaining({
                    txid: EVM_TXID,
                    type: 'sent',
                    amount: '1000',
                    // Fee is 50000 gas at 2 gwei.
                    fee: '100000000000000',
                    deadline: EVM_DEADLINE,
                    tokens: [],
                    targets: [
                        { n: 0, addresses: [EVM_RECIPIENT], isAddress: true, amount: '1000' },
                    ],
                    ethereumSpecific: expect.objectContaining({
                        status: -1,
                        nonce: 7,
                        gasLimit: 50000,
                        gasPrice: undefined,
                        maxFeePerGas: '2000000000',
                        maxPriorityFeePerGas: '1000000000',
                        data: '0x095ea7b3',
                    }),
                }),
            );
        });

        it('stores a legacy transaction with its gas price', async () => {
            const { actions, dispatch } = createMockDispatch({ getState });

            await addFakePendingEvmSignedTxThunk({
                serializedTx: serialize({
                    chainId: 1,
                    to: EVM_RECIPIENT,
                    gas: 21000n,
                    gasPrice: 1_000_000_000n,
                    nonce: 0,
                }),
                txid: EVM_TXID,
                account: ethAccount,
            })(dispatch, getState, {});

            expect(getAddedTransaction(actions)).toEqual(
                expect.objectContaining({
                    amount: '0',
                    fee: '21000000000000',
                    ethereumSpecific: expect.objectContaining({
                        nonce: 0,
                        gasLimit: 21000,
                        gasPrice: '1000000000',
                        maxFeePerGas: undefined,
                    }),
                }),
            );
        });

        it('stores a transfer of an account token as a token movement to its recipient', async () => {
            const { actions, dispatch } = createMockDispatch({ getState });

            await addFakePendingEvmSignedTxThunk({
                serializedTx: serialize({
                    chainId: 1,
                    to: TOKEN_CONTRACT,
                    data: tokenTransferData,
                    gas: 65000n,
                    gasPrice: 1n,
                    nonce: 3,
                }),
                txid: EVM_TXID,
                account: { ...ethAccount, tokens: [accountToken] },
            })(dispatch, getState, {});

            const addedTransaction = getAddedTransaction(actions);
            expect(addedTransaction).toEqual(
                expect.objectContaining({
                    amount: '0',
                    targets: [],
                    tokens: [
                        expect.objectContaining({
                            type: 'sent',
                            amount: TOKEN_AMOUNT.toString(),
                            to: EVM_RECIPIENT,
                            contract: accountToken.contract,
                        }),
                    ],
                    ethereumSpecific: expect.objectContaining({ data: tokenTransferData }),
                }),
            );
            expect(addedTransaction?.details?.vout[0]?.addresses).toEqual([TOKEN_CONTRACT]);
        });

        it('stores a transfer of a token the account does not hold as a call of its contract', async () => {
            const { actions, dispatch } = createMockDispatch({ getState });

            await addFakePendingEvmSignedTxThunk({
                serializedTx: serialize({
                    chainId: 1,
                    to: TOKEN_CONTRACT,
                    data: tokenTransferData,
                    gas: 65000n,
                    gasPrice: 1n,
                    nonce: 3,
                }),
                txid: EVM_TXID,
                account: ethAccount,
            })(dispatch, getState, {});

            expect(getAddedTransaction(actions)).toEqual(
                expect.objectContaining({
                    amount: '0',
                    tokens: [],
                    targets: [expect.objectContaining({ addresses: [TOKEN_CONTRACT] })],
                }),
            );
        });

        it('does nothing when the network fee info is not loaded', async () => {
            const getStateWithoutFees = () => ({ ...state, wallet: { ...state.wallet, fees: {} } });
            const { actions, dispatch } = createMockDispatch({ getState: getStateWithoutFees });

            const result = await addFakePendingEvmSignedTxThunk({
                serializedTx: serialize({
                    chainId: 1,
                    to: EVM_RECIPIENT,
                    gas: 21000n,
                    gasPrice: 1n,
                }),
                txid: EVM_TXID,
                account: ethAccount,
            })(dispatch, getStateWithoutFees, {});

            expect(addFakePendingEvmSignedTxThunk.fulfilled.match(result)).toBe(true);
            expect(getAddedTransaction(actions)).toBeUndefined();
        });

        it('does nothing for a contract deployment, which has no recipient', async () => {
            const { actions, dispatch } = createMockDispatch({ getState });

            await addFakePendingEvmSignedTxThunk({
                serializedTx: serialize({ chainId: 1, data: '0x6080', gas: 21000n, gasPrice: 1n }),
                txid: EVM_TXID,
                account: ethAccount,
            })(dispatch, getState, {});

            expect(getAddedTransaction(actions)).toBeUndefined();
        });

        it('does nothing for an account on another network', async () => {
            const loadedFees = state.wallet.fees.eth;
            // Fees load for every enabled network, so only the network check keeps the record out.
            const getStateWithSolanaFees = () => ({
                ...state,
                wallet: { ...state.wallet, fees: { ...state.wallet.fees, sol: loadedFees } },
            });
            const { actions, dispatch } = createMockDispatch({ getState: getStateWithSolanaFees });

            await addFakePendingEvmSignedTxThunk({
                serializedTx: serialize({
                    chainId: 1,
                    to: EVM_RECIPIENT,
                    gas: 21000n,
                    gasPrice: 1n,
                }),
                txid: EVM_TXID,
                account: mockWalletAccount(
                    { symbol: asNetworkSymbol('sol'), descriptor: asAccountDescriptor('sol') },
                    networkSpecificDefaultSolana,
                ),
            })(dispatch, getStateWithSolanaFees, {});

            expect(getAddedTransaction(actions)).toBeUndefined();
        });
    });
});

describe(hasTransactionsPageAfter.name, () => {
    const page = (transactionCount: number, total?: number) =>
        ({
            history: { transactions: Array.from({ length: transactionCount }, () => ({})) },
            ...(total === undefined ? {} : { page: { total } }),
        }) as unknown as AccountInfo;

    it('has one more while the reported total is not reached', () => {
        expect(hasTransactionsPageAfter(page(25, 3), 1)).toBe(true);
        expect(hasTransactionsPageAfter(page(25, 3), 3)).toBe(false);
    });

    it('takes the total of an earlier page when a response leaves it out', () => {
        expect(hasTransactionsPageAfter(page(25), 1)).toBe(false);
        expect(hasTransactionsPageAfter(page(25), 1, 3)).toBe(true);
    });

    it('ends at an empty page, however many the backend reports', () => {
        expect(hasTransactionsPageAfter(page(0, 10), 1, 10)).toBe(false);
    });

    it('has one more while a cursor is handed over', () => {
        const withMarker = { ...page(25), marker: { ledger: 1, seq: 1 } } as AccountInfo;

        expect(hasTransactionsPageAfter(withMarker, 1)).toBe(true);
    });

    it('has one more when the page was stored before', () => {
        expect(hasTransactionsPageAfter('ALREADY_FETCHED', 9)).toBe(true);
    });
});

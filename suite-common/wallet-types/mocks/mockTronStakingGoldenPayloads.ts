import type { TronAccountExtraData } from '@trezor/blockchain-link-types';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import type { TronResourceType } from '@trezor/network-tron-types';

import {
    MOCK_STAKING_NOW_SECONDS,
    MOCK_TRON_LUGANODES_SR,
    MOCK_TRON_P2P_ORG_SR,
    type TronStakingScenario,
    mockTronStakingAccount,
} from './mockStakingAccounts';
import type { AccountWithNetworkType } from '../src/account';
import { AddressDisplayOptions } from '../src/settings';
import type { FeeInfo } from '../src/transaction';

/**
 * The oracle of the Tron staking write side: every Connect, backend and Earn API call the legacy
 * desktop submit thunks make for a freeze, a vote, an unstake, a withdrawal and a reward claim,
 * recorded once from them on the P0.1 scenario accounts below. The legacy recording test keeps
 * asserting its calls equal these, and the Tron kit's golden test asserts the same calls with the
 * known differences named.
 *
 * Tron composes through Connect twice, on a dummy block for the bandwidth and on the real block
 * before signing, so both replies are scripted here per operation: what the recordings pin is
 * every parameter of the composes, the sign, the report and the push, not the encoding.
 */
export type TronStakingGoldenOperation = 'freeze' | 'vote' | 'unstake' | 'withdraw' | 'claim';

export type TronStakingGoldenCall = {
    method:
        | 'tronComposeTransaction'
        | 'getInfo'
        | 'tronSignTransaction'
        | 'reportStakingTxIds'
        | 'pushTransaction';
    params: unknown;
};

export type TronStakingGoldenRecording = {
    /** The dummy-block compose that prices the bandwidth. */
    compose: readonly TronStakingGoldenCall[];
    /** The real block, the compose on it and the device call. */
    sign: readonly TronStakingGoldenCall[];
    /** The signed transaction in hex, as the sign returns it and the push sends it. */
    signedTransaction: string;
    /** The txid report that precedes the push; only the vote makes one. */
    report: readonly TronStakingGoldenCall[];
    push: readonly TronStakingGoldenCall[];
    /** The placeholder transaction the legacy push added, as toTronStakingGoldenPendingTransaction leaves it. */
    pendingTransaction: unknown;
};

type TronStakingGoldenStampedFields =
    | 'txid'
    | 'blockTime'
    | 'blockHash'
    | 'feeRate'
    | 'deadline'
    | 'descriptor'
    | 'deviceState'
    | 'symbol';

// The placeholder as a staking product returns it: without what the engine stamps when it adds one
// (the txid, the time, no block, no fee rate, the deadline) and the account fields addTransaction
// adds itself.
export const toTronStakingGoldenPendingTransaction = <
    TTransaction extends Partial<Record<TronStakingGoldenStampedFields, unknown>>,
>({
    txid,
    blockTime,
    blockHash,
    feeRate,
    deadline,
    descriptor,
    deviceState,
    symbol,
    ...pendingTransaction
}: TTransaction): Omit<TTransaction, TronStakingGoldenStampedFields> => pendingTransaction;

export const MOCK_TRON_STAKING_GOLDEN_SCENARIOS: Record<
    TronStakingGoldenOperation,
    TronStakingScenario
> = {
    freeze: 'none',
    vote: 'frozenNotVoted',
    unstake: 'votedLuganodes',
    withdraw: 'unstakingWithdrawable',
    claim: 'votedLuganodes',
};

// In sun: a freeze of 100 TRX for bandwidth on the 500 TRX balance, an unstake of 500 of the
// 1,000 TRX frozen for energy, the withdrawal of the expired 300 TRX batch, the 1.5 TRX reward.
export const MOCK_TRON_STAKING_GOLDEN_AMOUNTS: Record<TronStakingGoldenOperation, string> = {
    freeze: '100000000',
    vote: '0',
    unstake: '500000000',
    withdraw: '300000000',
    claim: '1500000',
};

export const MOCK_TRON_STAKING_GOLDEN_RESOURCE_TYPES: Record<
    TronStakingGoldenOperation,
    TronResourceType | undefined
> = {
    freeze: 'bandwidth',
    vote: undefined,
    unstake: 'energy',
    withdraw: undefined,
    claim: undefined,
};

/** The vote allocation in whole votes, the 1,000 unallocated votes of the frozen account. */
export const MOCK_TRON_STAKING_GOLDEN_VOTES = [
    { address: MOCK_TRON_LUGANODES_SR, count: 600 },
    { address: MOCK_TRON_P2P_ORG_SR, count: 400 },
] as const;

// The first Tron account of the staking test mnemonic the E2E specs use, a public test wallet.
export const MOCK_TRON_STAKING_GOLDEN_DESCRIPTOR = 'TWcuc2Mg9Hu3iLTfhCF1AMZdfyDVrEKg9k';

export const MOCK_TRON_STAKING_GOLDEN_PATH = "m/44'/195'/0'/0/0";

// The withdrawal runs on an account whose free bandwidth is spent, so it pays the bandwidth in
// TRX; every other operation is covered by the daily allotment.
const MOCK_TRON_STAKING_GOLDEN_RESOURCES: Record<
    TronStakingGoldenOperation,
    Partial<TronAccountExtraData>
> = {
    freeze: {},
    vote: {},
    unstake: {},
    withdraw: { availableFreeBandwidth: 0 },
    claim: {},
};

export const mockTronStakingGoldenAccount = (
    operation: TronStakingGoldenOperation,
): AccountWithNetworkType<'tron'> => {
    const account = mockTronStakingAccount(MOCK_TRON_STAKING_GOLDEN_SCENARIOS[operation], {
        descriptor: asAccountDescriptor(MOCK_TRON_STAKING_GOLDEN_DESCRIPTOR),
        path: MOCK_TRON_STAKING_GOLDEN_PATH,
        index: 0,
    });

    const { tronResources } = account.misc;

    if (tronResources === undefined) {
        throw new Error(`The ${operation} scenario account carries no Tron resources.`);
    }

    return {
        ...account,
        misc: {
            ...account.misc,
            tronResources: { ...tronResources, ...MOCK_TRON_STAKING_GOLDEN_RESOURCES[operation] },
        },
    };
};

export const MOCK_TRON_STAKING_GOLDEN_NOW_MS = MOCK_STAKING_NOW_SECONDS * 1000;

export const MOCK_TRON_STAKING_GOLDEN_BLOCK_HEIGHT = 75_000_000;

/** The block the sign composes on, as the backend reports it through getInfo. */
export const MOCK_TRON_STAKING_GOLDEN_BACKEND = {
    url: 'https://trx1.trezor.io',
    blockHeight: MOCK_TRON_STAKING_GOLDEN_BLOCK_HEIGHT,
    blockHash: '0000000004787c40b1b1a8b4a4f0b3b3d7c9e7a2a1b0c9d8e7f6a5b4c3d2e1f0',
} as const;

/** The dummy block the legacy composes priced the bandwidth on. */
export const MOCK_TRON_STAKING_GOLDEN_DUMMY_BLOCK = {
    blockHash: '0'.repeat(64),
    blockHeight: 0,
} as const;

export const MOCK_TRON_STAKING_GOLDEN_FEE_INFO: FeeInfo = {
    blockHeight: MOCK_TRON_STAKING_GOLDEN_BLOCK_HEIGHT,
    blockTime: 3,
    minFee: 1000,
    maxFee: 1000,
    minPriorityFee: 0,
    levels: [{ label: 'normal', feePerUnit: '1000', blocks: -1 }],
};

// The wallet settings the signing and the push read: chunkified addresses on the device, which
// the legacy Tron sign never passes on, the alternative RPC allowed.
export const MOCK_TRON_STAKING_GOLDEN_SETTINGS = {
    addressDisplayType: AddressDisplayOptions.CHUNKED,
    mevProtection: true,
} as const;

export const MOCK_TRON_STAKING_GOLDEN_DEVICE = {
    path: 'device-id:1',
    instance: 1,
    state: { sessionId: '1', staticSessionId: '1stTestnetAddress@device_id:0' },
    useEmptyPassphrase: true,
} as const;

/** The composed transaction as Connect returns it from either block. */
export type TronStakingGoldenComposedTransaction = {
    rawDataHex: string;
    ref_block_bytes: string;
    ref_block_hash: string;
    expiration: number;
    timestamp: number;
    bandwidth: number;
};

export type TronStakingGoldenSignedTransaction = {
    signature: string;
    serializedTx: string;
    rawDataHex: string;
};

const toGoldenHex = (text: string): string => Buffer.from(text).toString('hex');

const toRawDataHex = (operation: TronStakingGoldenOperation): string =>
    toGoldenHex(`tron staking golden ${operation} raw data`);

type ToComposedTransactionParams = {
    operation: TronStakingGoldenOperation;
    bandwidth: number;
};

// Connect stamps the transaction with the block reference and an hour of validity from now.
const toComposedTransaction = ({
    operation,
    bandwidth,
}: ToComposedTransactionParams): TronStakingGoldenComposedTransaction => ({
    rawDataHex: toRawDataHex(operation),
    ref_block_bytes: '7c40',
    ref_block_hash: '0000000004787c40',
    expiration: MOCK_TRON_STAKING_GOLDEN_NOW_MS + 60 * 60 * 1000,
    timestamp: MOCK_TRON_STAKING_GOLDEN_NOW_MS,
    bandwidth,
});

const toSignedTransaction = (
    operation: TronStakingGoldenOperation,
): TronStakingGoldenSignedTransaction => ({
    signature: toGoldenHex(`tron staking golden ${operation} signature`),
    serializedTx: toGoldenHex(`tron staking golden ${operation} signed`),
    rawDataHex: toRawDataHex(operation),
});

// What the mocked Connect and backend answer, the same in the legacy recording and in the kit. The
// bandwidth is what the raw data of each contract takes with the signature overhead; the txid is
// the sha256 of the raw data, as tronTxIdFromRawData derives it, and the push returns the same one.
export const MOCK_TRON_STAKING_GOLDEN_RESPONSES = {
    composedTransactions: {
        freeze: toComposedTransaction({ operation: 'freeze', bandwidth: 282 }),
        vote: toComposedTransaction({ operation: 'vote', bandwidth: 322 }),
        unstake: toComposedTransaction({ operation: 'unstake', bandwidth: 282 }),
        withdraw: toComposedTransaction({ operation: 'withdraw', bandwidth: 258 }),
        claim: toComposedTransaction({ operation: 'claim', bandwidth: 258 }),
    } satisfies Record<TronStakingGoldenOperation, TronStakingGoldenComposedTransaction>,
    signedTransactions: {
        freeze: toSignedTransaction('freeze'),
        vote: toSignedTransaction('vote'),
        unstake: toSignedTransaction('unstake'),
        withdraw: toSignedTransaction('withdraw'),
        claim: toSignedTransaction('claim'),
    } satisfies Record<TronStakingGoldenOperation, TronStakingGoldenSignedTransaction>,
    txids: {
        freeze: 'd28132bf655fb2f82f70d1d3a946cf994f40c4d129ac634dc2cef422b77678ff',
        vote: '11920ff60393e49957bce92ecdaa5fa1e7aa7634e98175ed0a0955e6fae89b09',
        unstake: '28fd128d296a709704a161cc897feba7245abd42bb0ef6d9fb5938802da3b22e',
        withdraw: '291d70a540e9aa8ee1df78994029f9e7616590ed87479cd460b0c1ed1b9229f0',
        claim: 'd702246a411b53cc9054c6021ddbac7a958e1da473a8939b523d94ae83ceea8b',
    } satisfies Record<TronStakingGoldenOperation, string>,
} as const;

/** Collects the calls of the mocked device, backend and Earn API in the order they were made. */
export const createTronStakingGoldenRecorder = () => {
    const calls: TronStakingGoldenCall[] = [];

    const record =
        <TResponse>(method: TronStakingGoldenCall['method'], response: TResponse) =>
        (params: unknown): Promise<TResponse> => {
            calls.push({ method, params });

            return Promise.resolve(response);
        };

    const take = (): readonly TronStakingGoldenCall[] => calls.splice(0);

    return { record, take };
};

/** The account's descriptor as the contracts carry it: the 0x41 prefix and the raw address bytes. */
export const MOCK_TRON_STAKING_GOLDEN_OWNER_HEX = '41e283ccc086558e9b226ae19e58455ea455303cb3';

// The representatives as the vote contract carries them, in the same form.
const MOCK_TRON_STAKING_GOLDEN_VOTE_HEXES = {
    [MOCK_TRON_LUGANODES_SR]: '414ce8225c8ea6c8e1e0a483132211610c765fc6df',
    [MOCK_TRON_P2P_ORG_SR]: '414e4e68d51df137837ffda057af5efc587e01aac0',
} as const;

const MOCK_TRON_STAKING_GOLDEN_CONTRACTS = {
    freeze: {
        type: 'FreezeBalanceV2Contract',
        parameter: {
            value: {
                owner_address: MOCK_TRON_STAKING_GOLDEN_OWNER_HEX,
                balance: 100_000_000,
                resource: 0,
            },
        },
    },
    vote: {
        type: 'VoteWitnessContract',
        parameter: {
            value: {
                owner_address: MOCK_TRON_STAKING_GOLDEN_OWNER_HEX,
                votes: MOCK_TRON_STAKING_GOLDEN_VOTES.map(({ address, count }) => ({
                    address: MOCK_TRON_STAKING_GOLDEN_VOTE_HEXES[address],
                    count,
                })),
            },
        },
    },
    unstake: {
        type: 'UnfreezeBalanceV2Contract',
        parameter: {
            value: {
                owner_address: MOCK_TRON_STAKING_GOLDEN_OWNER_HEX,
                balance: 500_000_000,
                resource: 1,
            },
        },
    },
    withdraw: {
        type: 'WithdrawExpireUnfreezeContract',
        parameter: { value: { owner_address: MOCK_TRON_STAKING_GOLDEN_OWNER_HEX } },
    },
    claim: {
        type: 'WithdrawBalanceContract',
        parameter: { value: { owner_address: MOCK_TRON_STAKING_GOLDEN_OWNER_HEX } },
    },
} as const satisfies Record<TronStakingGoldenOperation, unknown>;

type ToPendingTransactionParams = {
    contractType: string;
    operation: string;
    fee: string;
    /** The addresses and the amount of the one target the legacy placeholder names. */
    target: { addresses: readonly string[]; amount: string };
    tronSpecific: Record<string, unknown>;
};

// The placeholder addFakePendingTronTxThunk added: a self transaction of amount zero whose target
// carries the operation's amount, the bandwidth it used when the fee was covered.
const toPendingTransaction = ({
    contractType,
    operation,
    fee,
    target,
    tronSpecific,
}: ToPendingTransactionParams) => ({
    type: 'self',
    amount: '0',
    fee,
    targets: [{ n: 0, addresses: [...target.addresses], isAddress: true, amount: target.amount }],
    tokens: [],
    internalTransfers: [],
    tronSpecific: { contractType, operation, ...tronSpecific },
    details: {
        vin: [
            {
                n: 0,
                addresses: [MOCK_TRON_STAKING_GOLDEN_DESCRIPTOR],
                isAddress: true,
                isOwn: true,
                isAccountOwned: true,
            },
        ],
        vout: [{ value: target.amount, n: 0, addresses: [...target.addresses], isAddress: true }],
        size: 0,
        totalInput: '0',
        totalOutput: target.amount,
    },
});

type ToRecordingParams = {
    operation: TronStakingGoldenOperation;
    pendingTransaction: unknown;
};

// Every submit composes the contract once on the dummy block, then reads the block, composes on it
// and signs with the four device params, then the vote alone reports, then pushes with the
// account's identity.
const toRecording = ({
    operation,
    pendingTransaction,
}: ToRecordingParams): TronStakingGoldenRecording => {
    const contract = MOCK_TRON_STAKING_GOLDEN_CONTRACTS[operation];
    const composed = MOCK_TRON_STAKING_GOLDEN_RESPONSES.composedTransactions[operation];
    const signed = MOCK_TRON_STAKING_GOLDEN_RESPONSES.signedTransactions[operation];
    const txid = MOCK_TRON_STAKING_GOLDEN_RESPONSES.txids[operation];
    const identity = MOCK_TRON_STAKING_GOLDEN_DEVICE.state.staticSessionId;

    return {
        compose: [
            {
                method: 'tronComposeTransaction',
                params: { contract, ...MOCK_TRON_STAKING_GOLDEN_DUMMY_BLOCK },
            },
        ],
        sign: [
            { method: 'getInfo', params: { coin: 'trx', identity } },
            {
                method: 'tronComposeTransaction',
                params: {
                    contract,
                    blockHash: MOCK_TRON_STAKING_GOLDEN_BACKEND.blockHash,
                    blockHeight: MOCK_TRON_STAKING_GOLDEN_BACKEND.blockHeight,
                },
            },
            {
                method: 'tronSignTransaction',
                params: {
                    device: MOCK_TRON_STAKING_GOLDEN_DEVICE,
                    path: MOCK_TRON_STAKING_GOLDEN_PATH,
                    ref_block_bytes: composed.ref_block_bytes,
                    ref_block_hash: composed.ref_block_hash,
                    expiration: composed.expiration,
                    timestamp: composed.timestamp,
                    contract: [contract],
                },
            },
        ],
        signedTransaction: signed.serializedTx,
        report:
            operation === 'vote'
                ? [
                      {
                          method: 'reportStakingTxIds',
                          params: { body: { txid, network: 'tron', kind: 'vote' } },
                      },
                  ]
                : [],
        push: [
            {
                method: 'pushTransaction',
                params: { tx: signed.serializedTx, coin: 'trx', identity },
            },
        ],
        pendingTransaction,
    };
};

export const mockTronStakingGoldenPayloads: Record<
    TronStakingGoldenOperation,
    TronStakingGoldenRecording
> = {
    freeze: toRecording({
        operation: 'freeze',
        pendingTransaction: toPendingTransaction({
            contractType: 'FreezeBalanceV2Contract',
            operation: 'freeze',
            fee: '0',
            target: { addresses: [MOCK_TRON_STAKING_GOLDEN_DESCRIPTOR], amount: '100000000' },
            tronSpecific: {
                resource: 'BANDWIDTH',
                stakeAmount: '100000000',
                bandwidthUsage: '282',
            },
        }),
    }),
    vote: toRecording({
        operation: 'vote',
        pendingTransaction: toPendingTransaction({
            contractType: 'VoteWitnessContract',
            operation: 'vote',
            fee: '0',
            target: {
                addresses: MOCK_TRON_STAKING_GOLDEN_VOTES.map(({ address }) => address),
                amount: '0',
            },
            tronSpecific: {
                votes: MOCK_TRON_STAKING_GOLDEN_VOTES.map(({ address, count }) => ({
                    address,
                    count: String(count),
                })),
            },
        }),
    }),
    unstake: toRecording({
        operation: 'unstake',
        pendingTransaction: toPendingTransaction({
            contractType: 'UnfreezeBalanceV2Contract',
            operation: 'unstake',
            fee: '0',
            target: { addresses: [MOCK_TRON_STAKING_GOLDEN_DESCRIPTOR], amount: '500000000' },
            tronSpecific: { resource: 'ENERGY', unstakeAmount: '500000000', bandwidthUsage: '282' },
        }),
    }),
    withdraw: toRecording({
        operation: 'withdraw',
        pendingTransaction: toPendingTransaction({
            contractType: 'WithdrawExpireUnfreezeContract',
            operation: 'withdraw',
            // The 258 bytes of bandwidth are paid in TRX, so no usage is recorded.
            fee: '258000',
            target: { addresses: [MOCK_TRON_STAKING_GOLDEN_DESCRIPTOR], amount: '300000000' },
            tronSpecific: {},
        }),
    }),
    claim: toRecording({
        operation: 'claim',
        pendingTransaction: toPendingTransaction({
            contractType: 'WithdrawBalanceContract',
            operation: 'claim',
            fee: '0',
            target: { addresses: [MOCK_TRON_STAKING_GOLDEN_DESCRIPTOR], amount: '1500000' },
            tronSpecific: { bandwidthUsage: '258' },
        }),
    }),
};

import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';

import { type SolanaStakingScenario, mockSolanaStakingAccount } from './mockStakingAccounts';
import type { AccountWithNetworkType } from '../src/account';
import { AddressDisplayOptions } from '../src/settings';
import type { FeeInfo } from '../src/transaction';

/**
 * The oracle of the Solana staking write side: every device and backend call the legacy desktop
 * actions and mobile thunks make for a stake, an unstake, an unstake that splits a stake account
 * and a withdrawal, recorded once from them on the P0.1 scenario accounts below. The legacy
 * recording tests keep asserting their calls equal these, and the Solana kit's golden test asserts
 * the same calls with the known differences named.
 *
 * The recordings run the real runtime builders on a scripted RPC connection and a fixed clock, so
 * the serialized messages are reproducible: the stake account seed carries the clock, the
 * blockhash and the stake accounts come from the connection.
 */
export type SolanaStakingGoldenOperation = 'stake' | 'unstake' | 'unstakeWithSplit' | 'withdraw';

export type SolanaStakingGoldenPlatform = 'desktop' | 'mobile';

export type SolanaStakingGoldenCall = {
    method: 'estimateFee' | 'solanaSignTransaction' | 'pushTransaction';
    params: unknown;
};

// The desktop push is not recorded: its thunk is private to the review modal's decision and
// sends the same four fields as the mobile push, which stakeActions.ts shows.
export type SolanaStakingGoldenRecording = {
    compose: readonly SolanaStakingGoldenCall[];
    sign: readonly SolanaStakingGoldenCall[];
    /** The signed transaction in hex, as the sign returns it and the push sends it. */
    signedTransaction: string;
    push: readonly SolanaStakingGoldenCall[];
    /** The placeholder transaction the legacy push added, as toSolanaStakingGoldenPendingTransaction leaves it. */
    pendingTransaction: unknown;
};

type SolanaStakingGoldenStampedFields =
    'txid' | 'blockTime' | 'blockHash' | 'feeRate' | 'descriptor' | 'deviceState' | 'symbol';

// The placeholder as a staking product returns it: without what the engine stamps when it adds one
// (the txid, the time, no block, no fee rate) and the account fields addTransaction adds itself.
export const toSolanaStakingGoldenPendingTransaction = <
    TTransaction extends Partial<Record<SolanaStakingGoldenStampedFields, unknown>>,
>({
    txid,
    blockTime,
    blockHash,
    feeRate,
    descriptor,
    deviceState,
    symbol,
    ...pendingTransaction
}: TTransaction): Omit<TTransaction, SolanaStakingGoldenStampedFields> => pendingTransaction;

export const MOCK_SOLANA_STAKING_GOLDEN_SCENARIOS: Record<
    SolanaStakingGoldenOperation,
    SolanaStakingScenario
> = {
    stake: 'active',
    unstake: 'active',
    unstakeWithSplit: 'active',
    withdraw: 'deactivated',
};

// In lamports: a stake of 1 SOL on the 2.5 SOL balance, an unstake of the whole 5 SOL stake
// account, an unstake of 2 SOL that splits it, the withdrawal of the 1.5 SOL deactivated account.
export const MOCK_SOLANA_STAKING_GOLDEN_AMOUNTS: Record<SolanaStakingGoldenOperation, string> = {
    stake: '1000000000',
    unstake: '5000000000',
    unstakeWithSplit: '2000000000',
    withdraw: '1500000000',
};

// The runtime validates the sender as a base58 address, which the scenario descriptors are not.
export const MOCK_SOLANA_STAKING_GOLDEN_DESCRIPTOR = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';

export const MOCK_SOLANA_STAKING_GOLDEN_PATH = "m/44'/501'/0'/0'";

export const mockSolanaStakingGoldenAccount = (
    operation: SolanaStakingGoldenOperation,
): AccountWithNetworkType<'solana'> =>
    mockSolanaStakingAccount(MOCK_SOLANA_STAKING_GOLDEN_SCENARIOS[operation], {
        descriptor: asAccountDescriptor(MOCK_SOLANA_STAKING_GOLDEN_DESCRIPTOR),
        path: MOCK_SOLANA_STAKING_GOLDEN_PATH,
    });

/** The clock the stake account seed carries; the recordings and the kit run on it. */
export const MOCK_SOLANA_STAKING_GOLDEN_NOW = Date.UTC(2026, 11, 13);

export const MOCK_SOLANA_STAKING_GOLDEN_BACKEND = {
    url: 'http://localhost:8899',
    blockHeight: 1_000_000,
} as const;

export const MOCK_SOLANA_STAKING_GOLDEN_FEE_INFO: FeeInfo = {
    blockHeight: 1_000_000,
    blockTime: -1,
    minFee: 5000,
    maxFee: 1_000_000_000,
    minPriorityFee: 0,
    levels: [
        {
            label: 'normal',
            feePerUnit: '100000',
            feeLimit: '200000',
            feePerTx: '25000',
            blocks: -1,
        },
    ],
};

// What the mocked backend and device answer, the same on every platform and in the kit. The
// estimated compute budget differs from the runtime's default one, so a message built on it
// proves the rebuild.
export const MOCK_SOLANA_STAKING_GOLDEN_RESPONSES = {
    estimatedFee: { feePerUnit: '150000', feeLimit: '250000', feePerTx: '42500' },
    signature: '11'.repeat(64),
    txid: 'solanaStakingTxid',
} as const;

// The wallet settings the signing and the push read: chunkified addresses on the device, the
// alternative RPC allowed.
export const MOCK_SOLANA_STAKING_GOLDEN_SETTINGS = {
    addressDisplayType: AddressDisplayOptions.CHUNKED,
    mevProtection: true,
} as const;

export const MOCK_SOLANA_STAKING_GOLDEN_DEVICE = {
    path: 'device-id:1',
    instance: 1,
    state: { sessionId: '1', staticSessionId: '1stTestnetAddress@device_id:0' },
    useEmptyPassphrase: true,
} as const;

// What the scripted RPC connection answers: the chain state the builders read.
export const MOCK_SOLANA_STAKING_GOLDEN_RPC = {
    blockhash: '8qbHbw2BbbTHBW1sbeqakYXVKRQM8Ne7pLK7m6CVfeR',
    lastValidBlockHeight: 1_000_000,
    epoch: 800,
    rentExemptReserve: 2_282_880,
} as const;

export type SolanaStakingGoldenBlockhash = {
    blockhash: string;
    lastValidBlockHeight: number;
};

// A later blockhash, for a transaction built again after the first one expired: 32 bytes of 0x07,
// where the golden blockhash is 32 bytes of 0x02.
export const MOCK_SOLANA_STAKING_GOLDEN_NEXT_BLOCKHASH = {
    blockhash: 'US517G5965aydkZ46HS38QLi7UQiSojurfbQfKCELFx',
    blockhashHex: '07'.repeat(32),
    lastValidBlockHeight: 1_000_160,
} as const;

export type SolanaStakingGoldenProgramAccount = {
    pubkey: string;
    account: {
        data: readonly [string, 'base64'];
        executable: boolean;
        lamports: bigint;
        owner: string;
        rentEpoch: bigint;
        space: bigint;
    };
};

const STAKE_PROGRAM_ADDRESS = 'Stake11111111111111111111111111111111111111';

type GoldenStakeAccountParams = {
    pubkey: string;
    /** The stake account encoded as the stake program lays it out, in base64. */
    data: string;
    stake: number;
};

const toProgramAccount = ({
    pubkey,
    data,
    stake,
}: GoldenStakeAccountParams): SolanaStakingGoldenProgramAccount => ({
    pubkey,
    account: {
        data: [data, 'base64'],
        executable: false,
        lamports: BigInt(stake + MOCK_SOLANA_STAKING_GOLDEN_RPC.rentExemptReserve),
        owner: STAKE_PROGRAM_ADDRESS,
        rentEpoch: 0n,
        space: 200n,
    },
});

// The stake accounts of the scenarios as the stake program stores them, delegated to the mainnet
// Everstake validator by the golden sender, activated in epoch 790: the active one with 5 SOL and
// no deactivation epoch, the deactivated one with 1.5 SOL deactivated in epoch 795. Encoded once
// with the stake program's account encoder on the scenario values.
export const MOCK_SOLANA_STAKING_GOLDEN_STAKE_ACCOUNTS: Record<
    SolanaStakingScenario,
    readonly SolanaStakingGoldenProgramAccount[]
> = {
    none: [],
    activating: [],
    active: [
        toProgramAccount({
            pubkey: 'CktRuQ2mttgRGkXJtyksdKHjUdc2C4TgDzyB98oEzy8',
            data: 'AgAAAIDVIgAAAAAAAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHzgaQ+C+2FHX+u9FgXvIMNGqRZ3BtgpzkaZQ1xMJ4CuAPIFKgEAAAAWAwAAAAAAAP//////////AAAAAAAAAAAAAAAAAAAAAAA=',
            stake: 5_000_000_000,
        }),
    ],
    deactivating: [],
    deactivated: [
        toProgramAccount({
            pubkey: 'LbUiWL3xVV8hTFYBVdbTNrpDo41NKS6o3LHHuDzjfcY',
            data: 'AgAAAIDVIgAAAAAAAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHzgaQ+C+2FHX+u9FgXvIMNGqRZ3BtgpzkaZQ1xMJ4CuAC9oWQAAAAAWAwAAAAAAABsDAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=',
            stake: 1_500_000_000,
        }),
    ],
    mixed: [],
    externalOnly: [],
    everstakeAndExternal: [],
};

type RpcCall<TResult> = { send: () => Promise<TResult> };

/** The RPC methods the runtime's staking builders call, answered as the Solana RPC client types them. */
export type SolanaStakingGoldenConnection = {
    getMinimumBalanceForRentExemption: () => RpcCall<bigint>;
    getLatestBlockhash: () => RpcCall<{
        context: { slot: bigint };
        value: { blockhash: string; lastValidBlockHeight: bigint };
    }>;
    getEpochInfo: () => RpcCall<{ epoch: bigint }>;
    getProgramAccounts: () => RpcCall<readonly SolanaStakingGoldenProgramAccount[]>;
    simulateTransaction: () => RpcCall<{ context: { slot: bigint }; value: { err: null } }>;
};

const rpcCall = <TResult>(result: TResult): RpcCall<TResult> => ({
    send: () => Promise.resolve(result),
});

export const mockSolanaStakingGoldenConnection = (
    scenario: SolanaStakingScenario,
    getBlockhash: () => SolanaStakingGoldenBlockhash = () => MOCK_SOLANA_STAKING_GOLDEN_RPC,
): SolanaStakingGoldenConnection => ({
    getMinimumBalanceForRentExemption: () =>
        rpcCall(BigInt(MOCK_SOLANA_STAKING_GOLDEN_RPC.rentExemptReserve)),
    getLatestBlockhash: () => {
        const { blockhash, lastValidBlockHeight } = getBlockhash();

        return rpcCall({
            context: { slot: 1n },
            value: { blockhash, lastValidBlockHeight: BigInt(lastValidBlockHeight) },
        });
    },
    getEpochInfo: () => rpcCall({ epoch: BigInt(MOCK_SOLANA_STAKING_GOLDEN_RPC.epoch) }),
    getProgramAccounts: () => rpcCall(MOCK_SOLANA_STAKING_GOLDEN_STAKE_ACCOUNTS[scenario]),
    // The kit simulates the transaction it signs; legacy never did.
    simulateTransaction: () => rpcCall({ context: { slot: 1n }, value: { err: null } }),
});

/** Collects the calls of the mocked device and backend in the order they were made. */
export const createSolanaStakingGoldenRecorder = () => {
    const calls: SolanaStakingGoldenCall[] = [];

    const record =
        <TResponse>(method: SolanaStakingGoldenCall['method'], response: TResponse) =>
        (params: unknown): Promise<TResponse> => {
            calls.push({ method, params });

            return Promise.resolve(response);
        };

    const take = (): readonly SolanaStakingGoldenCall[] => calls.splice(0);

    return { record, take };
};

// The placeholder each legacy push added, recorded through toSolanaStakingGoldenPendingTransaction;
// the desktop actions and the mobile thunks added the same one for every operation.
const MOCK_SOLANA_STAKING_GOLDEN_PENDING_TRANSACTIONS: Record<
    SolanaStakingGoldenOperation,
    unknown
> = {
    stake: {
        type: 'sent',
        amount: '1002325380',
        fee: '42500',
        targets: [],
        tokens: [],
        internalTransfers: [],
        solanaSpecific: {
            status: 'pending',
            stakeOperation: { type: 'stake', amount: '1002282880' },
        },
        details: {
            vin: [
                {
                    n: 0,
                    addresses: [MOCK_SOLANA_STAKING_GOLDEN_DESCRIPTOR],
                    isAddress: true,
                    isOwn: true,
                    isAccountOwned: true,
                },
            ],
            vout: [],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
        deadline: 1_000_150,
    },
    unstake: {
        type: 'sent',
        amount: '0',
        fee: '42500',
        targets: [],
        tokens: [],
        internalTransfers: [],
        solanaSpecific: {
            status: 'pending',
            stakeOperation: { type: 'unstake', amount: '5000000000' },
        },
        details: {
            vin: [
                {
                    n: 0,
                    addresses: [MOCK_SOLANA_STAKING_GOLDEN_DESCRIPTOR],
                    isAddress: true,
                    isOwn: true,
                    isAccountOwned: true,
                },
            ],
            vout: [],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
        deadline: 1_000_150,
    },
    unstakeWithSplit: {
        type: 'sent',
        amount: '0',
        fee: '42500',
        targets: [],
        tokens: [],
        internalTransfers: [],
        solanaSpecific: {
            status: 'pending',
            stakeOperation: { type: 'unstake', amount: '2000000000' },
        },
        details: {
            vin: [
                {
                    n: 0,
                    addresses: [MOCK_SOLANA_STAKING_GOLDEN_DESCRIPTOR],
                    isAddress: true,
                    isOwn: true,
                    isAccountOwned: true,
                },
            ],
            vout: [],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
        deadline: 1_000_150,
    },
    withdraw: {
        type: 'sent',
        amount: '0',
        fee: '42500',
        targets: [],
        tokens: [],
        internalTransfers: [
            {
                type: 'recv',
                from: '',
                to: MOCK_SOLANA_STAKING_GOLDEN_DESCRIPTOR,
                amount: '1502282880',
            },
        ],
        solanaSpecific: {
            status: 'pending',
            stakeOperation: { type: 'claim', amount: '1502282880' },
        },
        details: {
            vin: [
                {
                    n: 0,
                    addresses: [MOCK_SOLANA_STAKING_GOLDEN_DESCRIPTOR],
                    isAddress: true,
                    isOwn: true,
                    isAccountOwned: true,
                },
            ],
            vout: [],
            size: 0,
            totalInput: '0',
            totalOutput: '0',
        },
        deadline: 1_000_150,
    },
};

export const mockSolanaStakingGoldenPayloads: Record<
    SolanaStakingGoldenPlatform,
    Record<SolanaStakingGoldenOperation, SolanaStakingGoldenRecording>
> = {
    desktop: {
        stake: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'sol',
                        request: {
                            specific: {
                                data: '0100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000800100080a0101010101010101010101010101010101010101010101010101010101010101787353c43a93169590cbe29cacd00c98b585d8e989b6a73d2338d975e3fa0c8200000000000000000000000000000000000000000000000000000000000000007ce0690f82fb61475febbd1605ef20c346a9167706d829ce4699435c4c2780ae0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a1d817a502050b680791e6ce6db88e1e5b7150f61fc6790a4eb4d10000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517192c5c51218cc94c3d4af17f58daee089ba1fd44e3dbd98a0000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020504000903a08601000000000004000502400d03000203000100750300000001010101010101010101010101010101010101010101010101010101010101011900000000000000657665727374616b6520313a31373937313230303030303030809fbd3b00000000c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000050201087400000000010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000506010307090600040200000000',
                                newAccountProgramName: 'staking',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'solanaSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/501'/0'/0'",
                        serializedTx:
                            '800100080a0101010101010101010101010101010101010101010101010101010101010101787353c43a93169590cbe29cacd00c98b585d8e989b6a73d2338d975e3fa0c8200000000000000000000000000000000000000000000000000000000000000007ce0690f82fb61475febbd1605ef20c346a9167706d829ce4699435c4c2780ae0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a1d817a502050b680791e6ce6db88e1e5b7150f61fc6790a4eb4d10000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517192c5c51218cc94c3d4af17f58daee089ba1fd44e3dbd98a0000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020504000903f0490200000000000400050290d003000203000100750300000001010101010101010101010101010101010101010101010101010101010101011900000000000000657665727374616b6520313a31373937313230303030303030809fbd3b00000000c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000050201087400000000010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000506010307090600040200000000',
                        chunkify: true,
                    },
                },
            ],
            signedTransaction:
                '0111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111800100080a0101010101010101010101010101010101010101010101010101010101010101787353c43a93169590cbe29cacd00c98b585d8e989b6a73d2338d975e3fa0c8200000000000000000000000000000000000000000000000000000000000000007ce0690f82fb61475febbd1605ef20c346a9167706d829ce4699435c4c2780ae0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a1d817a502050b680791e6ce6db88e1e5b7150f61fc6790a4eb4d10000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517192c5c51218cc94c3d4af17f58daee089ba1fd44e3dbd98a0000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020504000903f0490200000000000400050290d003000203000100750300000001010101010101010101010101010101010101010101010101010101010101011900000000000000657665727374616b6520313a31373937313230303030303030809fbd3b00000000c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000050201087400000000010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000506010307090600040200000000',
            push: [],
            pendingTransaction: MOCK_SOLANA_STAKING_GOLDEN_PENDING_TRANSACTIONS.stake,
        },
        unstake: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'sol',
                        request: {
                            specific: {
                                data: '01000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000008001000305010101010101010101010101010101010101010101010101010101010101010103030303030303030303030303030303030303030303030303030303030303030306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020302000903a08601000000000002000502400d03000303010400040500000000',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'solanaSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/501'/0'/0'",
                        serializedTx:
                            '8001000305010101010101010101010101010101010101010101010101010101010101010103030303030303030303030303030303030303030303030303030303030303030306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020302000903f0490200000000000200050290d003000303010400040500000000',
                        chunkify: true,
                    },
                },
            ],
            signedTransaction:
                '01111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111118001000305010101010101010101010101010101010101010101010101010101010101010103030303030303030303030303030303030303030303030303030303030303030306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020302000903f0490200000000000200050290d003000303010400040500000000',
            push: [],
            pendingTransaction: MOCK_SOLANA_STAKING_GOLDEN_PENDING_TRANSACTIONS.unstake,
        },
        unstakeWithSplit: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'sol',
                        request: {
                            specific: {
                                data: '010000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000080010004070101010101010101010101010101010101010101010101010101010101010101787353c43a93169590cbe29cacd00c98b585d8e989b6a73d2338d975e3fa0c82030303030303030303030303030303030303030303030303030303030303030300000000000000000000000000000000000000000000000000000000000000000306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020604000903a08601000000000004000502400d0300030201006d0900000001010101010101010101010101010101010101010101010101010101010101011900000000000000657665727374616b6520313a31373937313230303030303030c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000030200010c0200000080d522000000000005030201000c0300000000943577000000000503010600040500000000',
                                newAccountProgramName: 'staking',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'solanaSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/501'/0'/0'",
                        serializedTx:
                            '80010004070101010101010101010101010101010101010101010101010101010101010101787353c43a93169590cbe29cacd00c98b585d8e989b6a73d2338d975e3fa0c82030303030303030303030303030303030303030303030303030303030303030300000000000000000000000000000000000000000000000000000000000000000306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020604000903f0490200000000000400050290d00300030201006d0900000001010101010101010101010101010101010101010101010101010101010101011900000000000000657665727374616b6520313a31373937313230303030303030c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000030200010c0200000080d522000000000005030201000c0300000000943577000000000503010600040500000000',
                        chunkify: true,
                    },
                },
            ],
            signedTransaction:
                '011111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111180010004070101010101010101010101010101010101010101010101010101010101010101787353c43a93169590cbe29cacd00c98b585d8e989b6a73d2338d975e3fa0c82030303030303030303030303030303030303030303030303030303030303030300000000000000000000000000000000000000000000000000000000000000000306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020604000903f0490200000000000400050290d00300030201006d0900000001010101010101010101010101010101010101010101010101010101010101011900000000000000657665727374616b6520313a31373937313230303030303030c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000030200010c0200000080d522000000000005030201000c0300000000943577000000000503010600040500000000',
            push: [],
            pendingTransaction: MOCK_SOLANA_STAKING_GOLDEN_PENDING_TRANSACTIONS.unstakeWithSplit,
        },
        withdraw: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'sol',
                        request: {
                            specific: {
                                data: '01000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000008001000406010101010101010101010101010101010101010101010101010101010101010105050505050505050505050505050505050505050505050505050505050505050306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020302000903a08601000000000002000502400d0300030501000405000c0400000080048b590000000000',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'solanaSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/501'/0'/0'",
                        serializedTx:
                            '8001000406010101010101010101010101010101010101010101010101010101010101010105050505050505050505050505050505050505050505050505050505050505050306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020302000903f0490200000000000200050290d00300030501000405000c0400000080048b590000000000',
                        chunkify: true,
                    },
                },
            ],
            signedTransaction:
                '01111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111118001000406010101010101010101010101010101010101010101010101010101010101010105050505050505050505050505050505050505050505050505050505050505050306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020302000903f0490200000000000200050290d00300030501000405000c0400000080048b590000000000',
            push: [],
            pendingTransaction: MOCK_SOLANA_STAKING_GOLDEN_PENDING_TRANSACTIONS.withdraw,
        },
    },
    mobile: {
        stake: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'sol',
                        request: {
                            specific: {
                                data: '0100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000800100080a0101010101010101010101010101010101010101010101010101010101010101bda1bd9d23ff8cfc4a4a3db0227824dc729de6713f10b9698b66da4f04d9535800000000000000000000000000000000000000000000000000000000000000007ce0690f82fb61475febbd1605ef20c346a9167706d829ce4699435c4c2780ae0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a1d817a502050b680791e6ce6db88e1e5b7150f61fc6790a4eb4d10000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517192c5c51218cc94c3d4af17f58daee089ba1fd44e3dbd98a0000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020504000903a08601000000000004000502400d03000203000100770300000001010101010101010101010101010101010101010101010101010101010101011b00000000000000657665727374616b65203131313a31373937313230303030303030809fbd3b00000000c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000050201087400000000010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000506010307090600040200000000',
                                newAccountProgramName: 'staking',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'solanaSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/501'/0'/0'",
                        serializedTx:
                            '800100080a0101010101010101010101010101010101010101010101010101010101010101bda1bd9d23ff8cfc4a4a3db0227824dc729de6713f10b9698b66da4f04d9535800000000000000000000000000000000000000000000000000000000000000007ce0690f82fb61475febbd1605ef20c346a9167706d829ce4699435c4c2780ae0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a1d817a502050b680791e6ce6db88e1e5b7150f61fc6790a4eb4d10000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517192c5c51218cc94c3d4af17f58daee089ba1fd44e3dbd98a0000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020504000903f0490200000000000400050290d003000203000100770300000001010101010101010101010101010101010101010101010101010101010101011b00000000000000657665727374616b65203131313a31373937313230303030303030809fbd3b00000000c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000050201087400000000010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000506010307090600040200000000',
                        chunkify: true,
                    },
                },
            ],
            signedTransaction:
                '0111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111800100080a0101010101010101010101010101010101010101010101010101010101010101bda1bd9d23ff8cfc4a4a3db0227824dc729de6713f10b9698b66da4f04d9535800000000000000000000000000000000000000000000000000000000000000007ce0690f82fb61475febbd1605ef20c346a9167706d829ce4699435c4c2780ae0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a1d817a502050b680791e6ce6db88e1e5b7150f61fc6790a4eb4d10000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517192c5c51218cc94c3d4af17f58daee089ba1fd44e3dbd98a0000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020504000903f0490200000000000400050290d003000203000100770300000001010101010101010101010101010101010101010101010101010101010101011b00000000000000657665727374616b65203131313a31373937313230303030303030809fbd3b00000000c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000050201087400000000010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000506010307090600040200000000',
            push: [
                {
                    method: 'pushTransaction',
                    params: {
                        tx: '0111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111800100080a0101010101010101010101010101010101010101010101010101010101010101bda1bd9d23ff8cfc4a4a3db0227824dc729de6713f10b9698b66da4f04d9535800000000000000000000000000000000000000000000000000000000000000007ce0690f82fb61475febbd1605ef20c346a9167706d829ce4699435c4c2780ae0306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a1d817a502050b680791e6ce6db88e1e5b7150f61fc6790a4eb4d10000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517192c5c51218cc94c3d4af17f58daee089ba1fd44e3dbd98a0000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020504000903f0490200000000000400050290d003000203000100770300000001010101010101010101010101010101010101010101010101010101010101011b00000000000000657665727374616b65203131313a31373937313230303030303030809fbd3b00000000c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000050201087400000000010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010101010000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000506010307090600040200000000',
                        coin: 'sol',
                        disableAlternativeRPC: false,
                    },
                },
            ],
            pendingTransaction: MOCK_SOLANA_STAKING_GOLDEN_PENDING_TRANSACTIONS.stake,
        },
        unstake: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'sol',
                        request: {
                            specific: {
                                data: '01000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000008001000305010101010101010101010101010101010101010101010101010101010101010103030303030303030303030303030303030303030303030303030303030303030306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020302000903a08601000000000002000502400d03000303010400040500000000',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'solanaSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/501'/0'/0'",
                        serializedTx:
                            '8001000305010101010101010101010101010101010101010101010101010101010101010103030303030303030303030303030303030303030303030303030303030303030306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020302000903f0490200000000000200050290d003000303010400040500000000',
                        chunkify: true,
                    },
                },
            ],
            signedTransaction:
                '01111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111118001000305010101010101010101010101010101010101010101010101010101010101010103030303030303030303030303030303030303030303030303030303030303030306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020302000903f0490200000000000200050290d003000303010400040500000000',
            push: [
                {
                    method: 'pushTransaction',
                    params: {
                        tx: '01111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111118001000305010101010101010101010101010101010101010101010101010101010101010103030303030303030303030303030303030303030303030303030303030303030306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020302000903f0490200000000000200050290d003000303010400040500000000',
                        coin: 'sol',
                        disableAlternativeRPC: false,
                    },
                },
            ],
            pendingTransaction: MOCK_SOLANA_STAKING_GOLDEN_PENDING_TRANSACTIONS.unstake,
        },
        unstakeWithSplit: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'sol',
                        request: {
                            specific: {
                                data: '0100000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000800100040701010101010101010101010101010101010101010101010101010101010101010303030303030303030303030303030303030303030303030303030303030303bda1bd9d23ff8cfc4a4a3db0227824dc729de6713f10b9698b66da4f04d9535800000000000000000000000000000000000000000000000000000000000000000306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020604000903a08601000000000004000502400d0300030202006f0900000001010101010101010101010101010101010101010101010101010101010101011b00000000000000657665727374616b65203131313a31373937313230303030303030c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000030200020c0200000080d522000000000005030102000c0300000000943577000000000503020600040500000000',
                                newAccountProgramName: 'staking',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'solanaSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/501'/0'/0'",
                        serializedTx:
                            '800100040701010101010101010101010101010101010101010101010101010101010101010303030303030303030303030303030303030303030303030303030303030303bda1bd9d23ff8cfc4a4a3db0227824dc729de6713f10b9698b66da4f04d9535800000000000000000000000000000000000000000000000000000000000000000306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020604000903f0490200000000000400050290d00300030202006f0900000001010101010101010101010101010101010101010101010101010101010101011b00000000000000657665727374616b65203131313a31373937313230303030303030c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000030200020c0200000080d522000000000005030102000c0300000000943577000000000503020600040500000000',
                        chunkify: true,
                    },
                },
            ],
            signedTransaction:
                '0111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111800100040701010101010101010101010101010101010101010101010101010101010101010303030303030303030303030303030303030303030303030303030303030303bda1bd9d23ff8cfc4a4a3db0227824dc729de6713f10b9698b66da4f04d9535800000000000000000000000000000000000000000000000000000000000000000306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020604000903f0490200000000000400050290d00300030202006f0900000001010101010101010101010101010101010101010101010101010101010101011b00000000000000657665727374616b65203131313a31373937313230303030303030c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000030200020c0200000080d522000000000005030102000c0300000000943577000000000503020600040500000000',
            push: [
                {
                    method: 'pushTransaction',
                    params: {
                        tx: '0111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111800100040701010101010101010101010101010101010101010101010101010101010101010303030303030303030303030303030303030303030303030303030303030303bda1bd9d23ff8cfc4a4a3db0227824dc729de6713f10b9698b66da4f04d9535800000000000000000000000000000000000000000000000000000000000000000306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000002020202020202020202020202020202020202020202020202020202020202020604000903f0490200000000000400050290d00300030202006f0900000001010101010101010101010101010101010101010101010101010101010101011b00000000000000657665727374616b65203131313a31373937313230303030303030c80000000000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc000000000030200020c0200000080d522000000000005030102000c0300000000943577000000000503020600040500000000',
                        coin: 'sol',
                        disableAlternativeRPC: false,
                    },
                },
            ],
            pendingTransaction: MOCK_SOLANA_STAKING_GOLDEN_PENDING_TRANSACTIONS.unstakeWithSplit,
        },
        withdraw: {
            compose: [
                {
                    method: 'estimateFee',
                    params: {
                        coin: 'sol',
                        request: {
                            specific: {
                                data: '01000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000000008001000406010101010101010101010101010101010101010101010101010101010101010105050505050505050505050505050505050505050505050505050505050505050306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020302000903a08601000000000002000502400d0300030501000405000c0400000080048b590000000000',
                            },
                        },
                    },
                },
            ],
            sign: [
                {
                    method: 'solanaSignTransaction',
                    params: {
                        device: {
                            path: 'device-id:1',
                            instance: 1,
                            state: {
                                sessionId: '1',
                                staticSessionId: '1stTestnetAddress@device_id:0',
                            },
                            useEmptyPassphrase: true,
                        },
                        path: "m/44'/501'/0'/0'",
                        serializedTx:
                            '8001000406010101010101010101010101010101010101010101010101010101010101010105050505050505050505050505050505050505050505050505050505050505050306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020302000903f0490200000000000200050290d00300030501000405000c0400000080048b590000000000',
                        chunkify: true,
                    },
                },
            ],
            signedTransaction:
                '01111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111118001000406010101010101010101010101010101010101010101010101010101010101010105050505050505050505050505050505050505050505050505050505050505050306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020302000903f0490200000000000200050290d00300030501000405000c0400000080048b590000000000',
            push: [
                {
                    method: 'pushTransaction',
                    params: {
                        tx: '01111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111111118001000406010101010101010101010101010101010101010101010101010101010101010105050505050505050505050505050505050505050505050505050505050505050306466fe5211732ffecadba72c39be7bc8ce5bbc5f7126b2c439b3a4000000006a1d8179137542a983437bdfe2a7ab2557f535c8a78722b68a49dc00000000006a7d51718c774c928566398691d5eb68b5eb8a39b4b6d5c73555b210000000006a7d517193584d0feed9bb3431d13206be544281b57b8566cc5375ff400000002020202020202020202020202020202020202020202020202020202020202020302000903f0490200000000000200050290d00300030501000405000c0400000080048b590000000000',
                        coin: 'sol',
                        disableAlternativeRPC: false,
                    },
                },
            ],
            pendingTransaction: MOCK_SOLANA_STAKING_GOLDEN_PENDING_TRANSACTIONS.withdraw,
        },
    },
};

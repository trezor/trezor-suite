import type { CardanoProtocolParameters } from '@trezor/blockchain-link-types';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';

import { type CardanoStakingScenario, mockCardanoStakingAccount } from './mockStakingAccounts';
import type { AccountWithNetworkType } from '../src/account';
import { AddressDisplayOptions } from '../src/settings';
import type { FeeInfo } from '../src/transaction';

/**
 * The oracle of the Cardano staking write side: every Connect call the legacy desktop actions
 * make for a first stake with each DRep choice, a provider update that keeps the vote, a
 * deregistration with and without rewards, a reward withdrawal and a vote, recorded once from them
 * on the P0.1 scenario accounts below. The legacy recording test keeps asserting its calls equal
 * these, and the Cardano kit's golden test asserts the same calls with the known differences named.
 *
 * Cardano composes through Connect, so the composed plan is scripted here per operation: what the
 * recordings pin is every parameter of the compose and the sign, not the coin selection.
 */
export type CardanoStakingGoldenOperation =
    | 'stake'
    | 'stakeWithEverstakeDrep'
    | 'stakeWithCustomDrep'
    | 'restakeKeepingVote'
    | 'unstake'
    | 'unstakeWithoutRewards'
    | 'claim'
    | 'vote';

export type CardanoStakingGoldenCall = {
    method: 'cardanoComposeTransaction' | 'cardanoSignTransaction' | 'pushTransaction';
    params: unknown;
};

// The desktop push is not recorded: its thunk is private to the review modal's decision and
// sends the four fields stakeActions.ts shows, without an identity on Cardano.
export type CardanoStakingGoldenRecording = {
    compose: readonly CardanoStakingGoldenCall[];
    sign: readonly CardanoStakingGoldenCall[];
    /** The signed transaction in hex, as the sign returns it and the push sends it. */
    signedTransaction: string;
    push: readonly CardanoStakingGoldenCall[];
};

export const MOCK_CARDANO_STAKING_GOLDEN_SCENARIOS: Record<
    CardanoStakingGoldenOperation,
    CardanoStakingScenario
> = {
    stake: 'notDelegated',
    stakeWithEverstakeDrep: 'notDelegated',
    stakeWithCustomDrep: 'notDelegated',
    restakeKeepingVote: 'fiveBinaries',
    unstake: 'everstake',
    unstakeWithoutRewards: 'everstakeNoRewards',
    claim: 'everstake',
    vote: 'everstake',
};

/** The DRep the user chose in the form, in the terms both the legacy option and the `drep` option name. */
export type CardanoStakingGoldenVote =
    | { kind: 'abstain' }
    | { kind: 'no-confidence' }
    | { kind: 'everstake' }
    | { kind: 'custom'; drepId: string }
    | { kind: 'current' };

// A CIP-129 key-hash DRep id with its hash, the one the legacy actions test delegates to.
export const MOCK_CARDANO_STAKING_GOLDEN_CUSTOM_DREP = {
    id: 'drep1yfpfkyjxzeqvalf6fgvj7lznrk8kcmfnvy9hyl6gr6ez6wgsqdglp',
    keyHash: '429b12461640cefd3a4a192f7c531d8f6c6d33610b727f481eb22d39',
} as const;

// The deregistration and the withdrawal take no vote; the recordings give them the default.
export const MOCK_CARDANO_STAKING_GOLDEN_VOTES: Record<
    CardanoStakingGoldenOperation,
    CardanoStakingGoldenVote
> = {
    stake: { kind: 'abstain' },
    stakeWithEverstakeDrep: { kind: 'everstake' },
    stakeWithCustomDrep: { kind: 'custom', drepId: MOCK_CARDANO_STAKING_GOLDEN_CUSTOM_DREP.id },
    restakeKeepingVote: { kind: 'current' },
    unstake: { kind: 'abstain' },
    unstakeWithoutRewards: { kind: 'abstain' },
    claim: { kind: 'abstain' },
    vote: { kind: 'no-confidence' },
};

// The account of the wallet-utils Cardano fixtures, a public test wallet.
export const MOCK_CARDANO_STAKING_GOLDEN_DESCRIPTOR =
    'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b5a2f00353c9c5cc88c7ff18e71dc08724d90fc238213b789c0b02438e336be07';

export const MOCK_CARDANO_STAKING_GOLDEN_PATH = "m/1852'/1815'/0'";

export const MOCK_CARDANO_STAKING_GOLDEN_STAKING_PATH = "m/1852'/1815'/0'/2/0";

export const MOCK_CARDANO_STAKING_GOLDEN_CHANGE_ADDRESS = {
    address:
        'addr1q8u30j2rdmvm499n60p62f6azwp83urw5ruwl3s6u7psw2shmlkldaf8yf9ucw9gwlm9q72eget795gztmdw0sskftzqtfmggl',
    path: "m/1852'/1815'/0'/1/0",
    transfers: 0,
    balance: '0',
    sent: '0',
    received: '0',
} as const;

export const MOCK_CARDANO_STAKING_GOLDEN_AVAILABLE_BALANCE = '100000000';

const USED_ADDRESS = {
    address:
        'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
    path: "m/1852'/1815'/0'/0/0",
    transfers: 3,
    balance: MOCK_CARDANO_STAKING_GOLDEN_AVAILABLE_BALANCE,
    sent: '0',
    received: MOCK_CARDANO_STAKING_GOLDEN_AVAILABLE_BALANCE,
} as const;

export const MOCK_CARDANO_STAKING_GOLDEN_ADDRESSES: NonNullable<
    AccountWithNetworkType<'cardano'>['addresses']
> = {
    used: [USED_ADDRESS],
    unused: [
        {
            address:
                'addr1qq2zpf6lqjs0lm0y624qv3a4j3w9x9ynaf5hkx8yqwgxl30m2tfs2k368ger3n3pngluz0lympuh65rzarw5vux862ds83yr28',
            path: "m/1852'/1815'/0'/0/1",
            transfers: 0,
            balance: '0',
            sent: '0',
            received: '0',
        },
    ],
    change: [MOCK_CARDANO_STAKING_GOLDEN_CHANGE_ADDRESS],
};

export const MOCK_CARDANO_STAKING_GOLDEN_BLOCK_HEIGHT = 12_783_742;

// Two lovelace UTXOs on the used address, the whole 100 ADA available balance.
export const MOCK_CARDANO_STAKING_GOLDEN_UTXOS: AccountWithNetworkType<'cardano'>['utxo'] = [
    {
        txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
        vout: 1,
        amount: '88858306',
        blockHeight: MOCK_CARDANO_STAKING_GOLDEN_BLOCK_HEIGHT,
        address: USED_ADDRESS.address,
        path: USED_ADDRESS.path,
        confirmations: 38_895,
        cardanoSpecific: { unit: 'lovelace' },
    },
    {
        txid: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
        vout: 0,
        amount: '11141694',
        blockHeight: MOCK_CARDANO_STAKING_GOLDEN_BLOCK_HEIGHT - 1200,
        address: USED_ADDRESS.address,
        path: USED_ADDRESS.path,
        confirmations: 40_095,
        cardanoSpecific: { unit: 'lovelace' },
    },
];

export const mockCardanoStakingGoldenAccount = (
    operation: CardanoStakingGoldenOperation,
): AccountWithNetworkType<'cardano'> =>
    mockCardanoStakingAccount(MOCK_CARDANO_STAKING_GOLDEN_SCENARIOS[operation], {
        descriptor: asAccountDescriptor(MOCK_CARDANO_STAKING_GOLDEN_DESCRIPTOR),
        path: MOCK_CARDANO_STAKING_GOLDEN_PATH,
        index: 0,
        availableBalance: MOCK_CARDANO_STAKING_GOLDEN_AVAILABLE_BALANCE,
        addresses: MOCK_CARDANO_STAKING_GOLDEN_ADDRESSES,
        utxo: MOCK_CARDANO_STAKING_GOLDEN_UTXOS,
    });

export const MOCK_CARDANO_STAKING_GOLDEN_BACKEND = {
    url: 'http://localhost:3005',
    blockHeight: MOCK_CARDANO_STAKING_GOLDEN_BLOCK_HEIGHT,
} as const;

// The live parameters the backend reports; the legacy compose read them from the blockchain
// reducer and the kit reads them through getInfo.
export const MOCK_CARDANO_STAKING_GOLDEN_PROTOCOL_PARAMETERS: CardanoProtocolParameters = {
    epoch: 601,
    minFeeA: '44',
    minFeeB: '155381',
    maxTxSize: 16_384,
    maxValueSize: 5000,
    keyDeposit: '2000000',
    poolDeposit: '500000000',
    coinsPerUtxoByte: '4310',
};

export const MOCK_CARDANO_STAKING_GOLDEN_FEE_INFO: FeeInfo = {
    blockHeight: MOCK_CARDANO_STAKING_GOLDEN_BLOCK_HEIGHT,
    blockTime: 20,
    minFee: 44,
    maxFee: 44,
    minPriorityFee: 0,
    levels: [{ label: 'normal', feePerUnit: '44', blocks: -1 }],
};

// The bundled Everstake pools as the product info targets them: a first stake and a provider
// update go to the least saturated one, EVE7.
export const MOCK_CARDANO_STAKING_GOLDEN_POOLS = [
    {
        id: 'pool1sysgx87cwxnqy0pqn8g97gdhd0dmre9rw3jvpn2k7apuwa7cgkn',
        name: 'EVE6',
        apy: 2.4,
        saturation: 80.77,
    },
    {
        id: 'pool1n0uxgs5qfk5n9xl7qvq9jt8zuu02cntrsjnjayjlqtejyffnemj',
        name: 'EVE7',
        apy: 2.5,
        saturation: 40.5,
    },
    {
        id: 'pool13rt3ngkek4l876980ect869cu978d36dcyh22ts4nwuf7ncq02u',
        name: 'EVE8',
        apy: 2.4,
        saturation: 62.64,
    },
] as const;

export const MOCK_CARDANO_STAKING_GOLDEN_DELEGATION_POOL = {
    bech32: MOCK_CARDANO_STAKING_GOLDEN_POOLS[1].id,
    hex: '9bf86442804da9329bfe0300592ce2e71eac4d6384a72e925f02f322',
} as const;

// The wallet settings the signing and the push read: chunkified addresses on the device, which
// the Cardano sign never passes on, the alternative RPC allowed.
export const MOCK_CARDANO_STAKING_GOLDEN_SETTINGS = {
    addressDisplayType: AddressDisplayOptions.CHUNKED,
    mevProtection: true,
} as const;

export const MOCK_CARDANO_STAKING_GOLDEN_DEVICE = {
    path: 'device-id:1',
    instance: 1,
    state: { sessionId: '1', staticSessionId: '1stTestnetAddress@device_id:0' },
    useEmptyPassphrase: true,
} as const;

/** The composed plan as Connect returns it, in the shape the legacy actions and the kit read. */
export type CardanoStakingGoldenPlan = {
    type: 'final';
    fee: string;
    feePerByte: string;
    deposit?: string;
    totalSpent: string;
    bytes: number;
    ttl: number;
    inputs: { path: string; prev_hash: string; prev_index: number }[];
    outputs: {
        addressParameters: { addressType: number; path: string; stakingPath: string };
        amount: string;
    }[];
    unsignedTx: { body: string; hash: string };
};

const toGoldenHex = (text: string): string => Buffer.from(text).toString('hex');

const toGoldenHash = (text: string): string => toGoldenHex(text.padEnd(32, '.'));

type ToComposedPlanParams = {
    operation: CardanoStakingGoldenOperation;
    fee: string;
    deposit?: string;
    bytes: number;
    /** What the change output keeps: the UTXOs less the fee, plus a withdrawal or a refund. */
    changeAmount: string;
};

// Every plan spends both UTXOs into one change output; the registration deposit is in the
// total spent, a withdrawal and the deregistration refund are in the change.
const toComposedPlan = ({
    operation,
    fee,
    deposit,
    bytes,
    changeAmount,
}: ToComposedPlanParams): CardanoStakingGoldenPlan => ({
    type: 'final',
    fee,
    feePerByte: '0',
    ...(deposit === undefined ? {} : { deposit }),
    totalSpent: (BigInt(fee) + BigInt(deposit ?? '0')).toString(),
    bytes,
    ttl: 179_245_631,
    inputs: MOCK_CARDANO_STAKING_GOLDEN_UTXOS.map(({ path, txid, vout }) => ({
        path,
        prev_hash: txid,
        prev_index: vout,
    })),
    outputs: [
        {
            addressParameters: {
                addressType: 0,
                path: MOCK_CARDANO_STAKING_GOLDEN_CHANGE_ADDRESS.path,
                stakingPath: MOCK_CARDANO_STAKING_GOLDEN_STAKING_PATH,
            },
            amount: changeAmount,
        },
    ],
    unsignedTx: {
        body: toGoldenHex(`cardano staking golden ${operation} body`),
        hash: toGoldenHash(`golden ${operation} hash`),
    },
});

// What the mocked Connect answers, the same in the legacy recording and in the kit. A key-hash
// DRep makes the vote certificate thirty bytes longer than a predefined one, as the fees show.
export const MOCK_CARDANO_STAKING_GOLDEN_RESPONSES = {
    plans: {
        stake: toComposedPlan({
            operation: 'stake',
            fee: '176281',
            deposit: '2000000',
            bytes: 483,
            changeAmount: '97823719',
        }),
        stakeWithEverstakeDrep: toComposedPlan({
            operation: 'stakeWithEverstakeDrep',
            fee: '177601',
            deposit: '2000000',
            bytes: 513,
            changeAmount: '97822399',
        }),
        stakeWithCustomDrep: toComposedPlan({
            operation: 'stakeWithCustomDrep',
            fee: '177601',
            deposit: '2000000',
            bytes: 513,
            changeAmount: '97822399',
        }),
        restakeKeepingVote: toComposedPlan({
            operation: 'restakeKeepingVote',
            fee: '174301',
            bytes: 438,
            changeAmount: '99825699',
        }),
        unstake: toComposedPlan({
            operation: 'unstake',
            fee: '175005',
            bytes: 454,
            changeAmount: '107074995',
        }),
        unstakeWithoutRewards: toComposedPlan({
            operation: 'unstakeWithoutRewards',
            fee: '172629',
            bytes: 400,
            changeAmount: '101827371',
        }),
        claim: toComposedPlan({
            operation: 'claim',
            fee: '174345',
            bytes: 439,
            changeAmount: '105075655',
        }),
        vote: toComposedPlan({
            operation: 'vote',
            fee: '171969',
            bytes: 385,
            changeAmount: '99828031',
        }),
    } satisfies Record<CardanoStakingGoldenOperation, CardanoStakingGoldenPlan>,
    signedTransactions: {
        stake: toGoldenHex('cardano staking golden stake signed'),
        stakeWithEverstakeDrep: toGoldenHex('cardano staking golden stakeWithEverstakeDrep signed'),
        stakeWithCustomDrep: toGoldenHex('cardano staking golden stakeWithCustomDrep signed'),
        restakeKeepingVote: toGoldenHex('cardano staking golden restakeKeepingVote signed'),
        unstake: toGoldenHex('cardano staking golden unstake signed'),
        unstakeWithoutRewards: toGoldenHex('cardano staking golden unstakeWithoutRewards signed'),
        claim: toGoldenHex('cardano staking golden claim signed'),
        vote: toGoldenHex('cardano staking golden vote signed'),
    } satisfies Record<CardanoStakingGoldenOperation, string>,
    txid: 'f67d0ba095ab897c388c07f6911a70fb48ab4927652c7def353184eb3a4fe8a5',
} as const;

/** Collects the calls of the mocked device and backend in the order they were made. */
export const createCardanoStakingGoldenRecorder = () => {
    const calls: CardanoStakingGoldenCall[] = [];

    const record =
        <TResponse>(method: CardanoStakingGoldenCall['method'], response: TResponse) =>
        (params: unknown): Promise<TResponse> => {
            calls.push({ method, params });

            return Promise.resolve(response);
        };

    const take = (): readonly CardanoStakingGoldenCall[] => calls.splice(0);

    return { record, take };
};

type ToRecordingParams = {
    composeParams: unknown;
    signParams: unknown;
    signedTransaction: string;
};

// The sign thunk plans again with the compose params before it signs, so each recording names
// them once.
const toRecording = ({
    composeParams,
    signParams,
    signedTransaction,
}: ToRecordingParams): CardanoStakingGoldenRecording => ({
    compose: [{ method: 'cardanoComposeTransaction', params: composeParams }],
    sign: [
        { method: 'cardanoComposeTransaction', params: composeParams },
        { method: 'cardanoSignTransaction', params: signParams },
    ],
    signedTransaction,
    push: [],
});

export const mockCardanoStakingGoldenPayloads: Record<
    CardanoStakingGoldenOperation,
    CardanoStakingGoldenRecording
> = {
    stake: toRecording({
        composeParams: {
            account: {
                descriptor:
                    'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b5a2f00353c9c5cc88c7ff18e71dc08724d90fc238213b789c0b02438e336be07',
                utxo: [
                    {
                        txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                        vout: 1,
                        amount: '88858306',
                        blockHeight: 12783742,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 38895,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                    {
                        txid: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                        vout: 0,
                        amount: '11141694',
                        blockHeight: 12782542,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 40095,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                ],
            },
            certificates: [
                {
                    type: 0,
                    path: "m/1852'/1815'/0'/2/0",
                },
                {
                    type: 2,
                    path: "m/1852'/1815'/0'/2/0",
                    pool: '9bf86442804da9329bfe0300592ce2e71eac4d6384a72e925f02f322',
                },
                {
                    type: 9,
                    path: "m/1852'/1815'/0'/2/0",
                    dRep: {
                        type: 2,
                    },
                },
            ],
            withdrawals: [],
            changeAddress: {
                address:
                    'addr1q8u30j2rdmvm499n60p62f6azwp83urw5ruwl3s6u7psw2shmlkldaf8yf9ucw9gwlm9q72eget795gztmdw0sskftzqtfmggl',
                path: "m/1852'/1815'/0'/1/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
            addressParameters: {
                path: "m/1852'/1815'/0'/1/0",
                addressType: 0,
                stakingPath: "m/1852'/1815'/0'/2/0",
            },
            testnet: false,
            protocolParameters: {
                epoch: 601,
                minFeeA: '44',
                minFeeB: '155381',
                maxTxSize: 16384,
                maxValueSize: 5000,
                keyDeposit: '2000000',
                poolDeposit: '500000000',
                coinsPerUtxoByte: '4310',
            },
        },
        signParams: {
            signingMode: 0,
            device: {
                path: 'device-id:1',
                instance: 1,
                state: {
                    sessionId: '1',
                    staticSessionId: '1stTestnetAddress@device_id:0',
                },
                useEmptyPassphrase: true,
            },
            inputs: [
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                    prev_index: 1,
                },
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                    prev_index: 0,
                },
            ],
            outputs: [
                {
                    addressParameters: {
                        addressType: 0,
                        path: "m/1852'/1815'/0'/1/0",
                        stakingPath: "m/1852'/1815'/0'/2/0",
                    },
                    amount: '97823719',
                },
            ],
            unsignedTx: {
                body: '63617264616e6f207374616b696e6720676f6c64656e207374616b6520626f6479',
                hash: '676f6c64656e207374616b6520686173682e2e2e2e2e2e2e2e2e2e2e2e2e2e2e',
            },
            testnet: false,
            fee: '176281',
            protocolMagic: 764824073,
            networkId: 1,
            derivationType: 1,
            tagCborSets: true,
            ttl: '179245631',
            certificates: [
                {
                    type: 0,
                    path: "m/1852'/1815'/0'/2/0",
                },
                {
                    type: 2,
                    path: "m/1852'/1815'/0'/2/0",
                    pool: '9bf86442804da9329bfe0300592ce2e71eac4d6384a72e925f02f322',
                },
                {
                    type: 9,
                    path: "m/1852'/1815'/0'/2/0",
                    dRep: {
                        type: 2,
                    },
                },
            ],
        },
        signedTransaction: '63617264616e6f207374616b696e6720676f6c64656e207374616b65207369676e6564',
    }),
    stakeWithEverstakeDrep: toRecording({
        composeParams: {
            account: {
                descriptor:
                    'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b5a2f00353c9c5cc88c7ff18e71dc08724d90fc238213b789c0b02438e336be07',
                utxo: [
                    {
                        txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                        vout: 1,
                        amount: '88858306',
                        blockHeight: 12783742,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 38895,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                    {
                        txid: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                        vout: 0,
                        amount: '11141694',
                        blockHeight: 12782542,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 40095,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                ],
            },
            certificates: [
                {
                    type: 0,
                    path: "m/1852'/1815'/0'/2/0",
                },
                {
                    type: 2,
                    path: "m/1852'/1815'/0'/2/0",
                    pool: '9bf86442804da9329bfe0300592ce2e71eac4d6384a72e925f02f322',
                },
                {
                    type: 9,
                    path: "m/1852'/1815'/0'/2/0",
                    dRep: {
                        keyHash: 'ce179dfd95a1a136666945aee81a784b0d96541ffcbc6a3b4cfa71eb',
                        type: 0,
                    },
                },
            ],
            withdrawals: [],
            changeAddress: {
                address:
                    'addr1q8u30j2rdmvm499n60p62f6azwp83urw5ruwl3s6u7psw2shmlkldaf8yf9ucw9gwlm9q72eget795gztmdw0sskftzqtfmggl',
                path: "m/1852'/1815'/0'/1/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
            addressParameters: {
                path: "m/1852'/1815'/0'/1/0",
                addressType: 0,
                stakingPath: "m/1852'/1815'/0'/2/0",
            },
            testnet: false,
            protocolParameters: {
                epoch: 601,
                minFeeA: '44',
                minFeeB: '155381',
                maxTxSize: 16384,
                maxValueSize: 5000,
                keyDeposit: '2000000',
                poolDeposit: '500000000',
                coinsPerUtxoByte: '4310',
            },
        },
        signParams: {
            signingMode: 0,
            device: {
                path: 'device-id:1',
                instance: 1,
                state: {
                    sessionId: '1',
                    staticSessionId: '1stTestnetAddress@device_id:0',
                },
                useEmptyPassphrase: true,
            },
            inputs: [
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                    prev_index: 1,
                },
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                    prev_index: 0,
                },
            ],
            outputs: [
                {
                    addressParameters: {
                        addressType: 0,
                        path: "m/1852'/1815'/0'/1/0",
                        stakingPath: "m/1852'/1815'/0'/2/0",
                    },
                    amount: '97822399',
                },
            ],
            unsignedTx: {
                body: '63617264616e6f207374616b696e6720676f6c64656e207374616b6557697468457665727374616b654472657020626f6479',
                hash: '676f6c64656e207374616b6557697468457665727374616b65447265702068617368',
            },
            testnet: false,
            fee: '177601',
            protocolMagic: 764824073,
            networkId: 1,
            derivationType: 1,
            tagCborSets: true,
            ttl: '179245631',
            certificates: [
                {
                    type: 0,
                    path: "m/1852'/1815'/0'/2/0",
                },
                {
                    type: 2,
                    path: "m/1852'/1815'/0'/2/0",
                    pool: '9bf86442804da9329bfe0300592ce2e71eac4d6384a72e925f02f322',
                },
                {
                    type: 9,
                    path: "m/1852'/1815'/0'/2/0",
                    dRep: {
                        keyHash: 'ce179dfd95a1a136666945aee81a784b0d96541ffcbc6a3b4cfa71eb',
                        type: 0,
                    },
                },
            ],
        },
        signedTransaction:
            '63617264616e6f207374616b696e6720676f6c64656e207374616b6557697468457665727374616b6544726570207369676e6564',
    }),
    stakeWithCustomDrep: toRecording({
        composeParams: {
            account: {
                descriptor:
                    'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b5a2f00353c9c5cc88c7ff18e71dc08724d90fc238213b789c0b02438e336be07',
                utxo: [
                    {
                        txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                        vout: 1,
                        amount: '88858306',
                        blockHeight: 12783742,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 38895,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                    {
                        txid: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                        vout: 0,
                        amount: '11141694',
                        blockHeight: 12782542,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 40095,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                ],
            },
            certificates: [
                {
                    type: 0,
                    path: "m/1852'/1815'/0'/2/0",
                },
                {
                    type: 2,
                    path: "m/1852'/1815'/0'/2/0",
                    pool: '9bf86442804da9329bfe0300592ce2e71eac4d6384a72e925f02f322',
                },
                {
                    type: 9,
                    path: "m/1852'/1815'/0'/2/0",
                    dRep: {
                        keyHash: '429b12461640cefd3a4a192f7c531d8f6c6d33610b727f481eb22d39',
                        type: 0,
                    },
                },
            ],
            withdrawals: [],
            changeAddress: {
                address:
                    'addr1q8u30j2rdmvm499n60p62f6azwp83urw5ruwl3s6u7psw2shmlkldaf8yf9ucw9gwlm9q72eget795gztmdw0sskftzqtfmggl',
                path: "m/1852'/1815'/0'/1/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
            addressParameters: {
                path: "m/1852'/1815'/0'/1/0",
                addressType: 0,
                stakingPath: "m/1852'/1815'/0'/2/0",
            },
            testnet: false,
            protocolParameters: {
                epoch: 601,
                minFeeA: '44',
                minFeeB: '155381',
                maxTxSize: 16384,
                maxValueSize: 5000,
                keyDeposit: '2000000',
                poolDeposit: '500000000',
                coinsPerUtxoByte: '4310',
            },
        },
        signParams: {
            signingMode: 0,
            device: {
                path: 'device-id:1',
                instance: 1,
                state: {
                    sessionId: '1',
                    staticSessionId: '1stTestnetAddress@device_id:0',
                },
                useEmptyPassphrase: true,
            },
            inputs: [
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                    prev_index: 1,
                },
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                    prev_index: 0,
                },
            ],
            outputs: [
                {
                    addressParameters: {
                        addressType: 0,
                        path: "m/1852'/1815'/0'/1/0",
                        stakingPath: "m/1852'/1815'/0'/2/0",
                    },
                    amount: '97822399',
                },
            ],
            unsignedTx: {
                body: '63617264616e6f207374616b696e6720676f6c64656e207374616b6557697468437573746f6d4472657020626f6479',
                hash: '676f6c64656e207374616b6557697468437573746f6d4472657020686173682e',
            },
            testnet: false,
            fee: '177601',
            protocolMagic: 764824073,
            networkId: 1,
            derivationType: 1,
            tagCborSets: true,
            ttl: '179245631',
            certificates: [
                {
                    type: 0,
                    path: "m/1852'/1815'/0'/2/0",
                },
                {
                    type: 2,
                    path: "m/1852'/1815'/0'/2/0",
                    pool: '9bf86442804da9329bfe0300592ce2e71eac4d6384a72e925f02f322',
                },
                {
                    type: 9,
                    path: "m/1852'/1815'/0'/2/0",
                    dRep: {
                        keyHash: '429b12461640cefd3a4a192f7c531d8f6c6d33610b727f481eb22d39',
                        type: 0,
                    },
                },
            ],
        },
        signedTransaction:
            '63617264616e6f207374616b696e6720676f6c64656e207374616b6557697468437573746f6d44726570207369676e6564',
    }),
    restakeKeepingVote: toRecording({
        composeParams: {
            account: {
                descriptor:
                    'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b5a2f00353c9c5cc88c7ff18e71dc08724d90fc238213b789c0b02438e336be07',
                utxo: [
                    {
                        txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                        vout: 1,
                        amount: '88858306',
                        blockHeight: 12783742,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 38895,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                    {
                        txid: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                        vout: 0,
                        amount: '11141694',
                        blockHeight: 12782542,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 40095,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                ],
            },
            certificates: [
                {
                    type: 2,
                    path: "m/1852'/1815'/0'/2/0",
                    pool: '9bf86442804da9329bfe0300592ce2e71eac4d6384a72e925f02f322',
                },
            ],
            withdrawals: [],
            changeAddress: {
                address:
                    'addr1q8u30j2rdmvm499n60p62f6azwp83urw5ruwl3s6u7psw2shmlkldaf8yf9ucw9gwlm9q72eget795gztmdw0sskftzqtfmggl',
                path: "m/1852'/1815'/0'/1/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
            addressParameters: {
                path: "m/1852'/1815'/0'/1/0",
                addressType: 0,
                stakingPath: "m/1852'/1815'/0'/2/0",
            },
            testnet: false,
            protocolParameters: {
                epoch: 601,
                minFeeA: '44',
                minFeeB: '155381',
                maxTxSize: 16384,
                maxValueSize: 5000,
                keyDeposit: '2000000',
                poolDeposit: '500000000',
                coinsPerUtxoByte: '4310',
            },
        },
        signParams: {
            signingMode: 0,
            device: {
                path: 'device-id:1',
                instance: 1,
                state: {
                    sessionId: '1',
                    staticSessionId: '1stTestnetAddress@device_id:0',
                },
                useEmptyPassphrase: true,
            },
            inputs: [
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                    prev_index: 1,
                },
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                    prev_index: 0,
                },
            ],
            outputs: [
                {
                    addressParameters: {
                        addressType: 0,
                        path: "m/1852'/1815'/0'/1/0",
                        stakingPath: "m/1852'/1815'/0'/2/0",
                    },
                    amount: '99825699',
                },
            ],
            unsignedTx: {
                body: '63617264616e6f207374616b696e6720676f6c64656e2072657374616b654b656570696e67566f746520626f6479',
                hash: '676f6c64656e2072657374616b654b656570696e67566f746520686173682e2e',
            },
            testnet: false,
            fee: '174301',
            protocolMagic: 764824073,
            networkId: 1,
            derivationType: 1,
            tagCborSets: true,
            ttl: '179245631',
            certificates: [
                {
                    type: 2,
                    path: "m/1852'/1815'/0'/2/0",
                    pool: '9bf86442804da9329bfe0300592ce2e71eac4d6384a72e925f02f322',
                },
            ],
        },
        signedTransaction:
            '63617264616e6f207374616b696e6720676f6c64656e2072657374616b654b656570696e67566f7465207369676e6564',
    }),
    unstake: toRecording({
        composeParams: {
            account: {
                descriptor:
                    'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b5a2f00353c9c5cc88c7ff18e71dc08724d90fc238213b789c0b02438e336be07',
                utxo: [
                    {
                        txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                        vout: 1,
                        amount: '88858306',
                        blockHeight: 12783742,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 38895,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                    {
                        txid: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                        vout: 0,
                        amount: '11141694',
                        blockHeight: 12782542,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 40095,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                ],
            },
            certificates: [
                {
                    type: 1,
                    path: "m/1852'/1815'/0'/2/0",
                },
            ],
            withdrawals: [
                {
                    amount: '5250000',
                    path: "m/1852'/1815'/0'/2/0",
                    stakeAddress: 'stake1u9ylzsgxaa6xctf4juup682ar3juj85n8tx3hthnljg47zctvm3rc',
                },
            ],
            changeAddress: {
                address:
                    'addr1q8u30j2rdmvm499n60p62f6azwp83urw5ruwl3s6u7psw2shmlkldaf8yf9ucw9gwlm9q72eget795gztmdw0sskftzqtfmggl',
                path: "m/1852'/1815'/0'/1/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
            addressParameters: {
                path: "m/1852'/1815'/0'/1/0",
                addressType: 0,
                stakingPath: "m/1852'/1815'/0'/2/0",
            },
            testnet: false,
            protocolParameters: {
                epoch: 601,
                minFeeA: '44',
                minFeeB: '155381',
                maxTxSize: 16384,
                maxValueSize: 5000,
                keyDeposit: '2000000',
                poolDeposit: '500000000',
                coinsPerUtxoByte: '4310',
            },
        },
        signParams: {
            signingMode: 0,
            device: {
                path: 'device-id:1',
                instance: 1,
                state: {
                    sessionId: '1',
                    staticSessionId: '1stTestnetAddress@device_id:0',
                },
                useEmptyPassphrase: true,
            },
            inputs: [
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                    prev_index: 1,
                },
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                    prev_index: 0,
                },
            ],
            outputs: [
                {
                    addressParameters: {
                        addressType: 0,
                        path: "m/1852'/1815'/0'/1/0",
                        stakingPath: "m/1852'/1815'/0'/2/0",
                    },
                    amount: '107074995',
                },
            ],
            unsignedTx: {
                body: '63617264616e6f207374616b696e6720676f6c64656e20756e7374616b6520626f6479',
                hash: '676f6c64656e20756e7374616b6520686173682e2e2e2e2e2e2e2e2e2e2e2e2e',
            },
            testnet: false,
            fee: '175005',
            protocolMagic: 764824073,
            networkId: 1,
            derivationType: 1,
            tagCborSets: true,
            ttl: '179245631',
            certificates: [
                {
                    type: 1,
                    path: "m/1852'/1815'/0'/2/0",
                },
            ],
            withdrawals: [
                {
                    amount: '5250000',
                    path: "m/1852'/1815'/0'/2/0",
                    stakeAddress: 'stake1u9ylzsgxaa6xctf4juup682ar3juj85n8tx3hthnljg47zctvm3rc',
                },
            ],
        },
        signedTransaction:
            '63617264616e6f207374616b696e6720676f6c64656e20756e7374616b65207369676e6564',
    }),
    unstakeWithoutRewards: toRecording({
        composeParams: {
            account: {
                descriptor:
                    'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b5a2f00353c9c5cc88c7ff18e71dc08724d90fc238213b789c0b02438e336be07',
                utxo: [
                    {
                        txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                        vout: 1,
                        amount: '88858306',
                        blockHeight: 12783742,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 38895,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                    {
                        txid: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                        vout: 0,
                        amount: '11141694',
                        blockHeight: 12782542,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 40095,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                ],
            },
            certificates: [
                {
                    type: 1,
                    path: "m/1852'/1815'/0'/2/0",
                },
            ],
            withdrawals: [],
            changeAddress: {
                address:
                    'addr1q8u30j2rdmvm499n60p62f6azwp83urw5ruwl3s6u7psw2shmlkldaf8yf9ucw9gwlm9q72eget795gztmdw0sskftzqtfmggl',
                path: "m/1852'/1815'/0'/1/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
            addressParameters: {
                path: "m/1852'/1815'/0'/1/0",
                addressType: 0,
                stakingPath: "m/1852'/1815'/0'/2/0",
            },
            testnet: false,
            protocolParameters: {
                epoch: 601,
                minFeeA: '44',
                minFeeB: '155381',
                maxTxSize: 16384,
                maxValueSize: 5000,
                keyDeposit: '2000000',
                poolDeposit: '500000000',
                coinsPerUtxoByte: '4310',
            },
        },
        signParams: {
            signingMode: 0,
            device: {
                path: 'device-id:1',
                instance: 1,
                state: {
                    sessionId: '1',
                    staticSessionId: '1stTestnetAddress@device_id:0',
                },
                useEmptyPassphrase: true,
            },
            inputs: [
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                    prev_index: 1,
                },
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                    prev_index: 0,
                },
            ],
            outputs: [
                {
                    addressParameters: {
                        addressType: 0,
                        path: "m/1852'/1815'/0'/1/0",
                        stakingPath: "m/1852'/1815'/0'/2/0",
                    },
                    amount: '101827371',
                },
            ],
            unsignedTx: {
                body: '63617264616e6f207374616b696e6720676f6c64656e20756e7374616b65576974686f75745265776172647320626f6479',
                hash: '676f6c64656e20756e7374616b65576974686f7574526577617264732068617368',
            },
            testnet: false,
            fee: '172629',
            protocolMagic: 764824073,
            networkId: 1,
            derivationType: 1,
            tagCborSets: true,
            ttl: '179245631',
            certificates: [
                {
                    type: 1,
                    path: "m/1852'/1815'/0'/2/0",
                },
            ],
        },
        signedTransaction:
            '63617264616e6f207374616b696e6720676f6c64656e20756e7374616b65576974686f757452657761726473207369676e6564',
    }),
    claim: toRecording({
        composeParams: {
            account: {
                descriptor:
                    'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b5a2f00353c9c5cc88c7ff18e71dc08724d90fc238213b789c0b02438e336be07',
                utxo: [
                    {
                        txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                        vout: 1,
                        amount: '88858306',
                        blockHeight: 12783742,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 38895,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                    {
                        txid: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                        vout: 0,
                        amount: '11141694',
                        blockHeight: 12782542,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 40095,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                ],
            },
            certificates: [],
            withdrawals: [
                {
                    amount: '5250000',
                    path: "m/1852'/1815'/0'/2/0",
                    stakeAddress: 'stake1u9ylzsgxaa6xctf4juup682ar3juj85n8tx3hthnljg47zctvm3rc',
                },
            ],
            changeAddress: {
                address:
                    'addr1q8u30j2rdmvm499n60p62f6azwp83urw5ruwl3s6u7psw2shmlkldaf8yf9ucw9gwlm9q72eget795gztmdw0sskftzqtfmggl',
                path: "m/1852'/1815'/0'/1/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
            addressParameters: {
                path: "m/1852'/1815'/0'/1/0",
                addressType: 0,
                stakingPath: "m/1852'/1815'/0'/2/0",
            },
            testnet: false,
            protocolParameters: {
                epoch: 601,
                minFeeA: '44',
                minFeeB: '155381',
                maxTxSize: 16384,
                maxValueSize: 5000,
                keyDeposit: '2000000',
                poolDeposit: '500000000',
                coinsPerUtxoByte: '4310',
            },
        },
        signParams: {
            signingMode: 0,
            device: {
                path: 'device-id:1',
                instance: 1,
                state: {
                    sessionId: '1',
                    staticSessionId: '1stTestnetAddress@device_id:0',
                },
                useEmptyPassphrase: true,
            },
            inputs: [
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                    prev_index: 1,
                },
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                    prev_index: 0,
                },
            ],
            outputs: [
                {
                    addressParameters: {
                        addressType: 0,
                        path: "m/1852'/1815'/0'/1/0",
                        stakingPath: "m/1852'/1815'/0'/2/0",
                    },
                    amount: '105075655',
                },
            ],
            unsignedTx: {
                body: '63617264616e6f207374616b696e6720676f6c64656e20636c61696d20626f6479',
                hash: '676f6c64656e20636c61696d20686173682e2e2e2e2e2e2e2e2e2e2e2e2e2e2e',
            },
            testnet: false,
            fee: '174345',
            protocolMagic: 764824073,
            networkId: 1,
            derivationType: 1,
            tagCborSets: true,
            ttl: '179245631',
            withdrawals: [
                {
                    amount: '5250000',
                    path: "m/1852'/1815'/0'/2/0",
                    stakeAddress: 'stake1u9ylzsgxaa6xctf4juup682ar3juj85n8tx3hthnljg47zctvm3rc',
                },
            ],
        },
        signedTransaction: '63617264616e6f207374616b696e6720676f6c64656e20636c61696d207369676e6564',
    }),
    vote: toRecording({
        composeParams: {
            account: {
                descriptor:
                    'ec8fdf616242f430855ad7477acda53395eb30c295f5a7ef038712578877375b5a2f00353c9c5cc88c7ff18e71dc08724d90fc238213b789c0b02438e336be07',
                utxo: [
                    {
                        txid: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                        vout: 1,
                        amount: '88858306',
                        blockHeight: 12783742,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 38895,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                    {
                        txid: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                        vout: 0,
                        amount: '11141694',
                        blockHeight: 12782542,
                        address:
                            'addr1q9xzs0ptvuu8twtwlgrz3c4lw6cxm0fkym9qt607uvrpe2pj2fnhvv26nr4fcxck2fs03m0rc6x3fymxrr4yealp9vpqe4ndhn',
                        path: "m/1852'/1815'/0'/0/0",
                        confirmations: 40095,
                        cardanoSpecific: {
                            unit: 'lovelace',
                        },
                    },
                ],
            },
            certificates: [
                {
                    type: 9,
                    path: "m/1852'/1815'/0'/2/0",
                    dRep: {
                        type: 3,
                    },
                },
            ],
            withdrawals: [],
            changeAddress: {
                address:
                    'addr1q8u30j2rdmvm499n60p62f6azwp83urw5ruwl3s6u7psw2shmlkldaf8yf9ucw9gwlm9q72eget795gztmdw0sskftzqtfmggl',
                path: "m/1852'/1815'/0'/1/0",
                transfers: 0,
                balance: '0',
                sent: '0',
                received: '0',
            },
            addressParameters: {
                path: "m/1852'/1815'/0'/1/0",
                addressType: 0,
                stakingPath: "m/1852'/1815'/0'/2/0",
            },
            testnet: false,
            protocolParameters: {
                epoch: 601,
                minFeeA: '44',
                minFeeB: '155381',
                maxTxSize: 16384,
                maxValueSize: 5000,
                keyDeposit: '2000000',
                poolDeposit: '500000000',
                coinsPerUtxoByte: '4310',
            },
        },
        signParams: {
            signingMode: 0,
            device: {
                path: 'device-id:1',
                instance: 1,
                state: {
                    sessionId: '1',
                    staticSessionId: '1stTestnetAddress@device_id:0',
                },
                useEmptyPassphrase: true,
            },
            inputs: [
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '48df2ef4a46c6df38818273d5d63b3b8251c3c3d032954763fdf1fa5f90a17a8',
                    prev_index: 1,
                },
                {
                    path: "m/1852'/1815'/0'/0/0",
                    prev_hash: '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
                    prev_index: 0,
                },
            ],
            outputs: [
                {
                    addressParameters: {
                        addressType: 0,
                        path: "m/1852'/1815'/0'/1/0",
                        stakingPath: "m/1852'/1815'/0'/2/0",
                    },
                    amount: '99828031',
                },
            ],
            unsignedTx: {
                body: '63617264616e6f207374616b696e6720676f6c64656e20766f746520626f6479',
                hash: '676f6c64656e20766f746520686173682e2e2e2e2e2e2e2e2e2e2e2e2e2e2e2e',
            },
            testnet: false,
            fee: '171969',
            protocolMagic: 764824073,
            networkId: 1,
            derivationType: 1,
            tagCborSets: true,
            ttl: '179245631',
            certificates: [
                {
                    type: 9,
                    path: "m/1852'/1815'/0'/2/0",
                    dRep: {
                        type: 3,
                    },
                },
            ],
        },
        signedTransaction: '63617264616e6f207374616b696e6720676f6c64656e20766f7465207369676e6564',
    }),
};

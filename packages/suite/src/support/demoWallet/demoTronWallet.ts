import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import { transformTransaction } from '@trezor/blockchain-link-utils/src/blockbook';
import { type AccountInfo } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type DemoWalletAccount, createDemoWalletAccount } from './createDemoWalletAccount';
import { DEMO_COUNTERPARTIES, DEMO_TRON_ADDRESS } from './demoWalletAddresses';
import { createDemoHash, getDemoBlockHeight, getDemoTimestamp } from './demoWalletFixtureUtils';

const TRON = asNetworkSymbol('trx');

const TIP_HEIGHT = getDemoBlockHeight('trx', getDemoTimestamp({ day: 31, hour: 23, minute: 59 }));

const SUN_PER_TRX = 1_000_000;
const STAKED_SUN = 100 * SUN_PER_TRX;

type TronPayload = Extract<
    NonNullable<BlockbookTransaction['chainExtraData']>,
    { payloadType: 'tron' }
>['payload'];

type CreateTronTransactionParams = {
    seed: string;
    timestamp: number;
    from: string;
    to: string;
    sun: number;
    payload: TronPayload;
};

const createTronTransaction = ({
    seed,
    timestamp,
    from,
    to,
    sun,
    payload,
}: CreateTronTransactionParams): BlockbookTransaction => {
    const blockHeight = getDemoBlockHeight('trx', timestamp);

    return {
        txid: createDemoHash(seed),
        vin: [{ n: 0, addresses: [from], isAddress: true }],
        vout: [{ n: 0, value: sun.toString(), addresses: [to], isAddress: true }],
        blockHash: createDemoHash(`trx-block-${blockHeight}`),
        blockHeight,
        confirmations: TIP_HEIGHT - blockHeight + 1,
        blockTime: timestamp,
        value: sun.toString(),
        // The free daily bandwidth of the account covers transactions this small.
        fees: '0',
        // Blockbook serves Tron through its EVM pipeline, and the transformer takes the amount of
        // a sent transaction from its value only when this block is there.
        ethereumSpecific: { status: 1, nonce: 0, gasLimit: 0, gasUsed: 0, gasPrice: '0' },
        chainExtraData: { payloadType: 'tron', payload },
    };
};

const TRON_TRANSACTIONS: BlockbookTransaction[] = [
    createTronTransaction({
        seed: 'trx-received-1',
        timestamp: getDemoTimestamp({ day: 4, hour: 11, minute: 25 }),
        from: DEMO_COUNTERPARTIES.tronOther,
        to: DEMO_TRON_ADDRESS,
        sun: 500 * SUN_PER_TRX,
        payload: { contractType: 'TransferContract', operation: 'transfer' },
    }),
    // F20: a freeze has no recipient, Blockbook addresses it to the account itself.
    createTronTransaction({
        seed: 'F20',
        timestamp: getDemoTimestamp({ day: 15, hour: 9, minute: 10 }),
        from: DEMO_TRON_ADDRESS,
        to: DEMO_TRON_ADDRESS,
        sun: 0,
        payload: {
            contractType: 'FreezeBalanceV2Contract',
            operation: 'freeze',
            resource: 'BANDWIDTH',
            stakeAmount: STAKED_SUN.toString(),
        },
    }),
    createTronTransaction({
        seed: 'trx-sent-1',
        timestamp: getDemoTimestamp({ day: 23, hour: 14, minute: 40 }),
        from: DEMO_TRON_ADDRESS,
        to: DEMO_COUNTERPARTIES.tronOther,
        sun: 50 * SUN_PER_TRX,
        payload: { contractType: 'TransferContract', operation: 'transfer' },
    }),
];

const SPENDABLE_SUN = (500 - 50) * SUN_PER_TRX - STAKED_SUN;

export const createDemoTronAccounts = (): DemoWalletAccount[] => {
    const accountInfo: AccountInfo = {
        descriptor: DEMO_TRON_ADDRESS,
        balance: SPENDABLE_SUN.toString(),
        availableBalance: SPENDABLE_SUN.toString(),
        empty: false,
        history: {
            total: TRON_TRANSACTIONS.length,
            unconfirmed: 0,
            transactions: TRON_TRANSACTIONS.map(transaction =>
                transformTransaction(transaction, DEMO_TRON_ADDRESS),
            ),
        },
        misc: {
            tronResources: {
                // One staked TRX gives 2.16 bandwidth at the network weights below.
                availableStakedBandwidth: 216,
                totalStakedBandwidth: 216,
                availableFreeBandwidth: 600,
                totalFreeBandwidth: 600,
                availableEnergy: 0,
                totalEnergy: 0,
                totalEnergyLimit: 180_000_000_000,
                totalEnergyWeight: 10_000_000_000,
                totalBandwidthLimit: 43_200_000_000,
                totalBandwidthWeight: 20_000_000_000,
                stakingInfo: {
                    stakedBalance: STAKED_SUN.toString(),
                    stakedBalanceEnergy: '0',
                    stakedBalanceBandwidth: STAKED_SUN.toString(),
                    unstakingBatches: [],
                    totalVotingPower: '100',
                    availableVotingPower: '100',
                    votes: [],
                    unclaimedReward: '0',
                    latestWithdrawTime: 0,
                    delegatedBalanceEnergy: '0',
                    delegatedBalanceBandwidth: '0',
                },
            },
        },
        page: { index: 1, size: 25, total: 1 },
    };

    return [
        createDemoWalletAccount({
            symbol: TRON,
            index: 0,
            path: "m/44'/195'/0'/0/0",
            accountType: 'normal',
            accountInfo,
        }),
    ];
};

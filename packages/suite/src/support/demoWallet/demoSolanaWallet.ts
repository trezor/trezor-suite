import { type AccountInfo, type AccountTransaction } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type DemoWalletAccount, createDemoWalletAccount } from './createDemoWalletAccount';
import {
    DEMO_COUNTERPARTIES,
    DEMO_SOLANA_ADDRESS,
    DEMO_SOLANA_STAKE_ACCOUNT,
} from './demoWalletAddresses';
import { createDemoBase58, getDemoBlockHeight, getDemoTimestamp } from './demoWalletFixtureUtils';

const SOLANA = asNetworkSymbol('sol');

const LAMPORTS_PER_SOL = 1_000_000_000;
const FEE_LAMPORTS = 5_000;

type DemoSolanaBalanceChange = {
    address: string;
    /** Negative when the balance of the address went down. */
    lamports: number;
};

type CreateSolanaTransactionParams = Pick<
    AccountTransaction,
    'type' | 'amount' | 'targets' | 'internalTransfers'
> & {
    seed: string;
    timestamp: number;
    balanceChanges: DemoSolanaBalanceChange[];
    stakeOperation?: NonNullable<AccountTransaction['solanaSpecific']>['stakeOperation'];
};

// The other networks of the demo wallet run backend data through the transformer of their
// backend. A raw Solana transaction is too large for that, so these are written as the Solana
// transformer of @trezor/blockchain-link-utils returns them: the balance changes of the accounts
// become the inputs and outputs, and the fee payer's change includes the fee.
const createSolanaTransaction = ({
    seed,
    timestamp,
    balanceChanges,
    stakeOperation,
    ...transaction
}: CreateSolanaTransactionParams): AccountTransaction => {
    const txid = createDemoBase58(seed, 88);
    const senders = balanceChanges.filter(({ lamports }) => lamports < 0);
    // Only the account's own gains are listed, unless the account sent the transaction.
    const receivers = balanceChanges.filter(
        ({ address, lamports }) =>
            lamports > 0 && (transaction.type === 'sent' || address === DEMO_SOLANA_ADDRESS),
    );
    const toVinVout = ({ address, lamports }: DemoSolanaBalanceChange, n: number) => ({
        txid,
        isAddress: true,
        isAccountOwned: address === DEMO_SOLANA_ADDRESS,
        n,
        value: Math.abs(lamports).toString(),
        addresses: [address],
    });
    const sumLamports = (changes: readonly DemoSolanaBalanceChange[]) =>
        changes.reduce((sum, { lamports }) => sum + Math.abs(lamports), 0).toString();

    return {
        ...transaction,
        txid,
        blockTime: timestamp,
        blockHeight: getDemoBlockHeight('sol', timestamp),
        blockHash: createDemoBase58(`${seed}-blockhash`, 44),
        fee: FEE_LAMPORTS.toString(),
        tokens: [],
        details: {
            size: 450,
            totalInput: sumLamports(senders),
            totalOutput: sumLamports(receivers),
            vin: senders.map(toVinVout),
            vout: receivers.map(toVinVout),
        },
        solanaSpecific: {
            status: 'confirmed',
            stakeOperation,
        },
    };
};

const RECEIVED_LAMPORTS = 25 * LAMPORTS_PER_SOL;
const SENT_LAMPORTS = 1.5 * LAMPORTS_PER_SOL;
// F17 takes 10 SOL from the account, the fee included.
const STAKE_TOTAL_LAMPORTS = 10 * LAMPORTS_PER_SOL;
const CLAIMED_LAMPORTS = 10 * LAMPORTS_PER_SOL;

const SOLANA_TRANSACTIONS: AccountTransaction[] = [
    createSolanaTransaction({
        seed: 'sol-received-1',
        timestamp: getDemoTimestamp({ day: 3, hour: 8, minute: 10 }),
        type: 'recv',
        amount: RECEIVED_LAMPORTS.toString(),
        targets: [
            {
                n: 0,
                addresses: [DEMO_SOLANA_ADDRESS],
                isAddress: true,
                amount: RECEIVED_LAMPORTS.toString(),
                isAccountTarget: true,
            },
        ],
        internalTransfers: [],
        balanceChanges: [
            {
                address: DEMO_COUNTERPARTIES.solanaOther,
                lamports: -(RECEIVED_LAMPORTS + FEE_LAMPORTS),
            },
            { address: DEMO_SOLANA_ADDRESS, lamports: RECEIVED_LAMPORTS },
        ],
    }),
    // F17: a new stake account is funded and delegated.
    createSolanaTransaction({
        seed: 'F17',
        timestamp: getDemoTimestamp({ day: 11, hour: 12, minute: 0 }),
        type: 'sent',
        amount: STAKE_TOTAL_LAMPORTS.toString(),
        targets: [
            {
                n: 0,
                addresses: [DEMO_SOLANA_STAKE_ACCOUNT],
                isAddress: true,
                amount: (STAKE_TOTAL_LAMPORTS - FEE_LAMPORTS).toString(),
                isAccountTarget: false,
            },
        ],
        internalTransfers: [],
        balanceChanges: [
            { address: DEMO_SOLANA_ADDRESS, lamports: -STAKE_TOTAL_LAMPORTS },
            { address: DEMO_SOLANA_STAKE_ACCOUNT, lamports: STAKE_TOTAL_LAMPORTS - FEE_LAMPORTS },
        ],
        stakeOperation: { type: 'stake', amount: STAKE_TOTAL_LAMPORTS.toString() },
    }),
    createSolanaTransaction({
        seed: 'sol-sent-1',
        timestamp: getDemoTimestamp({ day: 16, hour: 17, minute: 35 }),
        type: 'sent',
        amount: (SENT_LAMPORTS + FEE_LAMPORTS).toString(),
        targets: [
            {
                n: 0,
                addresses: [DEMO_COUNTERPARTIES.solanaOther],
                isAddress: true,
                amount: SENT_LAMPORTS.toString(),
                isAccountTarget: false,
            },
        ],
        internalTransfers: [],
        balanceChanges: [
            { address: DEMO_SOLANA_ADDRESS, lamports: -(SENT_LAMPORTS + FEE_LAMPORTS) },
            { address: DEMO_COUNTERPARTIES.solanaOther, lamports: SENT_LAMPORTS },
        ],
    }),
    // F18: a withdrawal from the stake account reports what arrived as an internal transfer and
    // leaves the amount of the transaction at zero.
    createSolanaTransaction({
        seed: 'F18',
        timestamp: getDemoTimestamp({ day: 25, hour: 9, minute: 20 }),
        type: 'sent',
        amount: '0',
        targets: [],
        internalTransfers: [
            {
                type: 'recv',
                from: '',
                to: DEMO_SOLANA_ADDRESS,
                amount: CLAIMED_LAMPORTS.toString(),
            },
        ],
        balanceChanges: [
            { address: DEMO_SOLANA_STAKE_ACCOUNT, lamports: -CLAIMED_LAMPORTS },
            { address: DEMO_SOLANA_ADDRESS, lamports: CLAIMED_LAMPORTS - FEE_LAMPORTS },
        ],
        stakeOperation: { type: 'claim', amount: (CLAIMED_LAMPORTS - FEE_LAMPORTS).toString() },
    }),
];

const BALANCE_LAMPORTS =
    RECEIVED_LAMPORTS -
    STAKE_TOTAL_LAMPORTS -
    (SENT_LAMPORTS + FEE_LAMPORTS) +
    (CLAIMED_LAMPORTS - FEE_LAMPORTS);

export const createDemoSolanaAccounts = (): DemoWalletAccount[] => {
    const accountInfo: AccountInfo = {
        descriptor: DEMO_SOLANA_ADDRESS,
        balance: BALANCE_LAMPORTS.toString(),
        availableBalance: BALANCE_LAMPORTS.toString(),
        empty: false,
        tokens: [],
        history: {
            total: SOLANA_TRANSACTIONS.length,
            unconfirmed: 0,
            transactions: SOLANA_TRANSACTIONS,
        },
        misc: {
            owner: '11111111111111111111111111111111',
            rent: 890_880,
        },
        page: { index: 1, size: 25, total: 1 },
    };

    return [
        createDemoWalletAccount({
            symbol: SOLANA,
            index: 0,
            path: "m/44'/501'/0'/0'",
            accountType: 'normal',
            accountInfo,
        }),
    ];
};

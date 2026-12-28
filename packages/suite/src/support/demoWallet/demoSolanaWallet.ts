import { type AccountInfo, type AccountTransaction } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type DemoWalletAccount, createDemoWalletAccount } from './createDemoWalletAccount';
import {
    DEMO_CONTRACTS,
    DEMO_COUNTERPARTIES,
    DEMO_SOLANA_ADDRESS,
    DEMO_SOLANA_SECOND_ADDRESS,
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
    tokens?: AccountTransaction['tokens'];
    /** The account the transaction is listed for; the first one unless said otherwise. */
    ownAddress?: string;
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
    tokens = [],
    ownAddress = DEMO_SOLANA_ADDRESS,
    ...transaction
}: CreateSolanaTransactionParams): AccountTransaction => {
    const txid = createDemoBase58(seed, 88);
    const senders = balanceChanges.filter(({ lamports }) => lamports < 0);
    // Only the account's own gains are listed, unless the account sent the transaction.
    const receivers = balanceChanges.filter(
        ({ address, lamports }) =>
            lamports > 0 && (transaction.type === 'sent' || address === ownAddress),
    );
    const toVinVout = ({ address, lamports }: DemoSolanaBalanceChange, n: number) => ({
        txid,
        isAddress: true,
        isAccountOwned: address === ownAddress,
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
        tokens,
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

const USDC = {
    standard: 'SPL',
    contract: DEMO_CONTRACTS.usdcOnSolana,
    name: 'USD Coin',
    symbol: 'USDC',
    decimals: 6,
} as const;

type CreateReceivedSolanaParams = {
    seed: string;
    timestamp: number;
    to: string;
};

type CreateReceivedUsdcParams = CreateReceivedSolanaParams & {
    /** In the smallest unit of the token. */
    amount: number;
};

/** Someone else's transfer of USDC: the sender pays the fee, the account's SOL does not move. */
const createReceivedUsdc = ({ seed, timestamp, to, amount }: CreateReceivedUsdcParams) =>
    createSolanaTransaction({
        seed,
        timestamp,
        type: 'recv',
        amount: '0',
        targets: [],
        internalTransfers: [],
        balanceChanges: [{ address: DEMO_COUNTERPARTIES.solanaOther, lamports: -FEE_LAMPORTS }],
        tokens: [
            {
                type: 'recv',
                ...USDC,
                amount: amount.toString(),
                from: DEMO_COUNTERPARTIES.solanaOther,
                to,
            },
        ],
        ownAddress: to,
    });

type CreateReceivedSolParams = CreateReceivedSolanaParams & {
    lamports: number;
};

const createReceivedSol = ({ seed, timestamp, to, lamports }: CreateReceivedSolParams) =>
    createSolanaTransaction({
        seed,
        timestamp,
        type: 'recv',
        amount: lamports.toString(),
        targets: [
            {
                n: 0,
                addresses: [to],
                isAddress: true,
                amount: lamports.toString(),
                isAccountTarget: true,
            },
        ],
        internalTransfers: [],
        balanceChanges: [
            { address: DEMO_COUNTERPARTIES.solanaOther, lamports: -(lamports + FEE_LAMPORTS) },
            { address: to, lamports },
        ],
        ownAddress: to,
    });

const FIRST_ACCOUNT_USDC = 1_340_500_000;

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
    createReceivedUsdc({
        seed: 'sol-received-usdc',
        timestamp: getDemoTimestamp({ day: 7, hour: 13, minute: 25 }),
        to: DEMO_SOLANA_ADDRESS,
        amount: FIRST_ACCOUNT_USDC,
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

const SECOND_ACCOUNT_LAMPORTS = 4.2 * LAMPORTS_PER_SOL;
const SECOND_ACCOUNT_USDC = 3_100_000_000;

// The second account number: SOL and the token the first account holds too.
const SECOND_ACCOUNT_TRANSACTIONS: AccountTransaction[] = [
    createReceivedSol({
        seed: 'sol-2-received-1',
        timestamp: getDemoTimestamp({ day: 6, hour: 7, minute: 55 }),
        to: DEMO_SOLANA_SECOND_ADDRESS,
        lamports: SECOND_ACCOUNT_LAMPORTS,
    }),
    createReceivedUsdc({
        seed: 'sol-2-received-usdc',
        timestamp: getDemoTimestamp({ day: 13, hour: 19, minute: 40 }),
        to: DEMO_SOLANA_SECOND_ADDRESS,
        amount: SECOND_ACCOUNT_USDC,
    }),
];

type DemoSolanaAccount = {
    index: number;
    address: string;
    lamports: number;
    /** In the smallest unit of the token. */
    usdc: number;
    transactions: AccountTransaction[];
};

const createDemoSolanaAccount = ({
    index,
    address,
    lamports,
    usdc,
    transactions,
}: DemoSolanaAccount): DemoWalletAccount => {
    const accountInfo: AccountInfo = {
        descriptor: address,
        balance: lamports.toString(),
        availableBalance: lamports.toString(),
        empty: false,
        tokens: [
            {
                ...USDC,
                balance: usdc.toString(),
                // The token account that holds the balance, as unparseable as the wallet's own.
                accounts: [
                    {
                        publicKey: `DEMO0WALLET0SOLANA0USDC0ACCOUNT0${index + 1}`.padEnd(44, '0'),
                        balance: usdc.toString(),
                    },
                ],
            },
        ],
        history: {
            total: transactions.length,
            unconfirmed: 0,
            transactions,
        },
        misc: {
            owner: '11111111111111111111111111111111',
            rent: 890_880,
        },
        page: { index: 1, size: 25, total: 1 },
    };

    return createDemoWalletAccount({
        symbol: SOLANA,
        index,
        path: `m/44'/501'/${index}'/0'`,
        accountType: 'normal',
        accountInfo,
    });
};

export const createDemoSolanaAccounts = (): DemoWalletAccount[] => [
    createDemoSolanaAccount({
        index: 0,
        address: DEMO_SOLANA_ADDRESS,
        lamports: BALANCE_LAMPORTS,
        usdc: FIRST_ACCOUNT_USDC,
        transactions: SOLANA_TRANSACTIONS,
    }),
    createDemoSolanaAccount({
        index: 1,
        address: DEMO_SOLANA_SECOND_ADDRESS,
        lamports: SECOND_ACCOUNT_LAMPORTS,
        usdc: SECOND_ACCOUNT_USDC,
        transactions: SECOND_ACCOUNT_TRANSACTIONS,
    }),
];

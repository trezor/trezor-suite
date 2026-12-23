import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import { transformTransaction } from '@trezor/blockchain-link-utils/src/blockbook';
import { type AccountInfo } from '@trezor/connect';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { type DemoWalletAccount, createDemoWalletAccount } from './createDemoWalletAccount';
import {
    DEMO_TOKENS,
    type DemoToken,
    ETHER,
    GWEI,
    createEthereumTransaction,
    encodeCall,
} from './demoEthereumWallet';
import {
    DEMO_CONTRACTS,
    DEMO_COUNTERPARTIES,
    DEMO_ETHEREUM_ADDRESS,
    DEMO_ETHEREUM_SECOND_ADDRESS,
} from './demoWalletAddresses';
import { getDemoTimestamp } from './demoWalletFixtureUtils';

// The accounts that make the demo wallet multi-chain: the same token on a second EVM network of
// the first account number, and a second account number that holds the token too. Their histories
// are short on purpose, the kinds of transactions are all in the Ethereum account.

const USDC_ON_BASE: DemoToken = {
    contract: DEMO_CONTRACTS.usdcOnBase,
    name: 'USD Coin',
    symbol: 'USDC',
    decimals: 6,
};

// Calldata is hex, so the recipient in it is a stand-in, as in the Ethereum account.
const RECIPIENT_IN_CALLDATA = '0xde30000000000000000000000000000000000002';

type CreateReceivedParams = {
    seed: string;
    timestamp: number;
    to: string;
    nonce: number;
};

type CreateReceivedEtherParams = CreateReceivedParams & {
    wei: bigint;
};

const createReceivedEther = ({ seed, timestamp, to, nonce, wei }: CreateReceivedEtherParams) =>
    createEthereumTransaction({
        seed,
        timestamp,
        from: DEMO_COUNTERPARTIES.ethereumOther,
        to,
        nonce,
        wei,
        gasLimit: 21_000,
        gasUsed: 21_000,
        gasPriceWei: GWEI,
    });

type CreateReceivedTokenParams = CreateReceivedParams & {
    token: DemoToken;
    amount: bigint;
};

const createReceivedToken = ({
    seed,
    timestamp,
    to,
    nonce,
    token,
    amount,
}: CreateReceivedTokenParams) =>
    createEthereumTransaction({
        seed,
        timestamp,
        from: DEMO_COUNTERPARTIES.ethereumOther,
        to: token.contract,
        nonce,
        gasLimit: 90_000,
        gasUsed: 62_159,
        gasPriceWei: GWEI,
        data: encodeCall('0xa9059cbb', RECIPIENT_IN_CALLDATA, amount),
        parsedData: {
            methodId: '0xa9059cbb',
            name: 'Transfer',
            function: 'transfer(address, uint256)',
        },
        tokenTransfers: [{ token, from: DEMO_COUNTERPARTIES.ethereumOther, to, amount }],
    });

type CreateSentTokenParams = {
    seed: string;
    timestamp: number;
    from: string;
    nonce: number;
    token: DemoToken;
    amount: bigint;
};

const createSentToken = ({ seed, timestamp, from, nonce, token, amount }: CreateSentTokenParams) =>
    createEthereumTransaction({
        seed,
        timestamp,
        from,
        to: token.contract,
        nonce,
        gasLimit: 90_000,
        gasUsed: 62_159,
        gasPriceWei: GWEI,
        data: encodeCall('0xa9059cbb', DEMO_COUNTERPARTIES.ethereumRecipient, amount),
        parsedData: {
            methodId: '0xa9059cbb',
            name: 'Transfer',
            function: 'transfer(address, uint256)',
        },
        tokenTransfers: [{ token, from, to: DEMO_COUNTERPARTIES.ethereumRecipient, amount }],
    });

type DemoEvmAccount = {
    symbol: NetworkSymbol;
    index: number;
    address: string;
    tokens: DemoToken[];
    /** Oldest first. None of them fails or is pending, so every one counts towards the balance. */
    transactions: BlockbookTransaction[];
};

const isSentBy = ({ vin }: BlockbookTransaction, address: string) =>
    !!vin[0]?.addresses?.includes(address);

const getWeiBalance = ({ address, transactions }: DemoEvmAccount) =>
    transactions.reduce((sum, transaction) => {
        const isRecipient = !!transaction.vout[0]?.addresses.includes(address);
        const isSender = isSentBy(transaction, address);

        return (
            sum +
            (isRecipient ? BigInt(transaction.value) : 0n) -
            (isSender ? BigInt(transaction.value) + BigInt(transaction.fees) : 0n)
        );
    }, 0n);

const getTokenBalance = ({ address, transactions }: DemoEvmAccount, { contract }: DemoToken) =>
    transactions
        .flatMap(({ tokenTransfers = [] }) => tokenTransfers)
        .filter(transfer => transfer.contract === contract)
        .reduce(
            (sum, { from, to, value = '0' }) =>
                sum +
                (to === address ? BigInt(value) : 0n) -
                (from === address ? BigInt(value) : 0n),
            0n,
        );

const createDemoEvmAccount = (demoAccount: DemoEvmAccount): DemoWalletAccount => {
    const { symbol, index, address, tokens, transactions } = demoAccount;
    const balance = getWeiBalance(demoAccount).toString();

    const accountInfo: AccountInfo = {
        descriptor: address,
        balance,
        availableBalance: balance,
        empty: false,
        tokens: tokens.map(token => ({
            standard: 'ERC20',
            ...token,
            balance: getTokenBalance(demoAccount, token).toString(),
        })),
        history: {
            total: transactions.length,
            tokens: transactions.filter(({ tokenTransfers }) => !!tokenTransfers?.length).length,
            unconfirmed: 0,
            transactions: transactions.map(transaction =>
                transformTransaction(transaction, address),
            ),
        },
        misc: {
            nonce: transactions
                .filter(transaction => isSentBy(transaction, address))
                .length.toString(),
        },
        page: { index: 1, size: 25, total: 1 },
    };

    return createDemoWalletAccount({
        symbol,
        index,
        // Every EVM network derives its accounts on Ethereum's path.
        path: `m/44'/60'/0'/0/${index}`,
        accountType: 'normal',
        accountInfo,
    });
};

// Block heights and hashes follow Ethereum's clock on Base too: they only have to be stable and
// below the real chain tip.
const BASE_FIRST_ACCOUNT: DemoEvmAccount = {
    symbol: asNetworkSymbol('base'),
    index: 0,
    address: DEMO_ETHEREUM_ADDRESS,
    tokens: [USDC_ON_BASE],
    transactions: [
        createReceivedEther({
            seed: 'base-received-1',
            timestamp: getDemoTimestamp({ day: 6, hour: 11, minute: 30 }),
            to: DEMO_ETHEREUM_ADDRESS,
            nonce: 77,
            wei: ETHER / 5n,
        }),
        createReceivedToken({
            seed: 'base-received-usdc',
            timestamp: getDemoTimestamp({ day: 9, hour: 15, minute: 10 }),
            to: DEMO_ETHEREUM_ADDRESS,
            nonce: 78,
            token: USDC_ON_BASE,
            amount: 750_000_000n,
        }),
        createSentToken({
            seed: 'base-sent-usdc',
            timestamp: getDemoTimestamp({ day: 20, hour: 9, minute: 45 }),
            from: DEMO_ETHEREUM_ADDRESS,
            nonce: 0,
            token: USDC_ON_BASE,
            amount: 120_000_000n,
        }),
    ],
};

const ETHEREUM_SECOND_ACCOUNT: DemoEvmAccount = {
    symbol: asNetworkSymbol('eth'),
    index: 1,
    address: DEMO_ETHEREUM_SECOND_ADDRESS,
    tokens: [DEMO_TOKENS.usdc],
    transactions: [
        createReceivedEther({
            seed: 'eth-2-received-1',
            timestamp: getDemoTimestamp({ day: 4, hour: 14, minute: 20 }),
            to: DEMO_ETHEREUM_SECOND_ADDRESS,
            nonce: 501,
            wei: (36n * ETHER) / 100n,
        }),
        createReceivedToken({
            seed: 'eth-2-received-usdc',
            timestamp: getDemoTimestamp({ day: 8, hour: 10, minute: 5 }),
            to: DEMO_ETHEREUM_SECOND_ADDRESS,
            nonce: 502,
            token: DEMO_TOKENS.usdc,
            amount: 8_200_000_000n,
        }),
        createSentToken({
            seed: 'eth-2-sent-usdc',
            timestamp: getDemoTimestamp({ day: 19, hour: 16, minute: 50 }),
            from: DEMO_ETHEREUM_SECOND_ADDRESS,
            nonce: 0,
            token: DEMO_TOKENS.usdc,
            amount: 250_000_000n,
        }),
    ],
};

export const createDemoEvmExtraAccounts = (): DemoWalletAccount[] =>
    [BASE_FIRST_ACCOUNT, ETHEREUM_SECOND_ACCOUNT].map(createDemoEvmAccount);

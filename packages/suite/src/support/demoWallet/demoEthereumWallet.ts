import { EVERSTAKE_ETHEREUM_POOL_ADDRESSES } from '@suite-common/wallet-constants';
import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import { transformTransaction } from '@trezor/blockchain-link-utils/src/blockbook';
import { type AccountInfo } from '@trezor/connect';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type DemoWalletAccount, createDemoWalletAccount } from './createDemoWalletAccount';
import {
    DEMO_CONTRACTS,
    DEMO_COUNTERPARTIES,
    DEMO_ETHEREUM_ADDRESS,
    DEMO_ETHEREUM_ADDRESS_IN_CALLDATA,
} from './demoWalletAddresses';
import { createDemoHash, getDemoBlockHeight, getDemoTimestamp } from './demoWalletFixtureUtils';

const ETHEREUM = asNetworkSymbol('eth');

const TIP_HEIGHT = getDemoBlockHeight('eth', getDemoTimestamp({ day: 31, hour: 23, minute: 59 }));

export const GWEI = 1_000_000_000n;
export const ETHER = 1_000_000_000n * GWEI;
const ZERO_ADDRESS = '0x0000000000000000000000000000000000000000';
// SwapRouter02 reads this recipient as "whoever sent the transaction".
const UNISWAP_MESSAGE_SENDER = '0x0000000000000000000000000000000000000001';
const UINT256_MAX = 2n ** 256n - 1n;

const { pool: EVERSTAKE_POOL, withdrawTreasury: EVERSTAKE_WITHDRAW_TREASURY } =
    EVERSTAKE_ETHEREUM_POOL_ADDRESSES.eth;

// The address a contract deployment creates depends on its sender, which is not a real address
// here, so this one is as made up as the transaction hashes.
const DEPLOYED_CONTRACT = `0x${createDemoHash('F14-contract').slice(0, 40)}`;

export const DEMO_TOKENS = {
    usdc: { contract: DEMO_CONTRACTS.usdc, name: 'USD Coin', symbol: 'USDC', decimals: 6 },
    usdt: { contract: DEMO_CONTRACTS.usdt, name: 'Tether USD', symbol: 'USDT', decimals: 6 },
    weth: { contract: DEMO_CONTRACTS.weth, name: 'Wrapped Ether', symbol: 'WETH', decimals: 18 },
    wstEth: {
        contract: DEMO_CONTRACTS.wstEth,
        name: 'Wrapped liquid staked Ether 2.0',
        symbol: 'wstETH',
        decimals: 18,
    },
} as const;

// Wider than the tokens above, so the accounts of other EVM networks can bring their own.
export type DemoToken = {
    contract: string;
    name: string;
    symbol: string;
    decimals: number;
};

const toWord = (value: string | bigint) =>
    (typeof value === 'bigint'
        ? value.toString(16)
        : value.replace('0x', '').toLowerCase()
    ).padStart(64, '0');

export const encodeCall = (selector: string, ...words: (string | bigint)[]) =>
    `${selector}${words.map(toWord).join('')}`;

type GetUniswapSwapCalldataParams = {
    amountIn: bigint;
    minimumAmountOut: bigint;
    deadline: number;
};

// multicall(deadline, [exactInputSingle(WETH -> USDC)]), the call SwapRouter02 gets for a swap
// that pays in ether.
const getUniswapSwapCalldata = ({
    amountIn,
    minimumAmountOut,
    deadline,
}: GetUniswapSwapCalldataParams) => {
    const exactInputSingle = encodeCall(
        '04e45aaf',
        DEMO_CONTRACTS.weth,
        DEMO_CONTRACTS.usdc,
        500n,
        UNISWAP_MESSAGE_SENDER,
        amountIn,
        minimumAmountOut,
        0n,
    );
    const byteLength = exactInputSingle.length / 2;

    return [
        encodeCall('0x5ae401dc', BigInt(deadline), 64n, 1n, 32n, BigInt(byteLength)),
        exactInputSingle.padEnd(Math.ceil(byteLength / 32) * 64, '0'),
    ].join('');
};

type DemoTokenTransfer = {
    token: DemoToken;
    from: string;
    to: string;
    amount: bigint;
};

type DemoInternalTransfer = {
    from: string;
    to: string;
    wei: bigint;
};

type CreateEthereumTransactionParams = {
    seed: string;
    /** Unix time of the block, or of the first sighting in the mempool when pending. */
    timestamp: number;
    from: string;
    to: string;
    nonce: number;
    wei?: bigint;
    gasLimit: number;
    gasUsed: number;
    gasPriceWei: bigint;
    /** Set when the fee is known and no whole gas price multiplies into it. */
    feeWei?: bigint;
    data?: string;
    parsedData?: NonNullable<BlockbookTransaction['ethereumSpecific']>['parsedData'];
    tokenTransfers?: DemoTokenTransfer[];
    internalTransfers?: DemoInternalTransfer[];
    createdContract?: string;
    hasFailed?: boolean;
    isPending?: boolean;
};

export const createEthereumTransaction = ({
    seed,
    timestamp,
    from,
    to,
    nonce,
    wei = 0n,
    gasLimit,
    gasUsed,
    gasPriceWei,
    feeWei = BigInt(gasUsed) * gasPriceWei,
    data = '0x',
    parsedData,
    tokenTransfers = [],
    internalTransfers = [],
    createdContract,
    hasFailed = false,
    isPending = false,
}: CreateEthereumTransactionParams): BlockbookTransaction => {
    const blockHeight = getDemoBlockHeight('eth', timestamp);
    const getStatus = () => {
        if (isPending) return -1;

        return hasFailed ? 0 : 1;
    };

    return {
        txid: `0x${createDemoHash(seed)}`,
        vin: [{ n: 0, addresses: [from], isAddress: true }],
        vout: [{ value: wei.toString(), n: 0, addresses: [to], isAddress: true }],
        blockHash: isPending ? undefined : `0x${createDemoHash(`eth-block-${blockHeight}`)}`,
        blockHeight: isPending ? -1 : blockHeight,
        confirmations: isPending ? 0 : TIP_HEIGHT - blockHeight + 1,
        blockTime: timestamp,
        value: wei.toString(),
        fees: isPending ? (BigInt(gasLimit) * gasPriceWei).toString() : feeWei.toString(),
        // Blockbook marks every transaction still in the mempool as replaceable.
        rbf: isPending ? true : undefined,
        tokenTransfers: tokenTransfers.map(({ token, from: sender, to: recipient, amount }) => ({
            type: 'ERC20',
            standard: 'ERC20',
            from: sender,
            to: recipient,
            contract: token.contract,
            name: token.name,
            symbol: token.symbol,
            decimals: token.decimals,
            value: amount.toString(),
        })),
        ethereumSpecific: {
            status: getStatus(),
            error: hasFailed ? 'Reverted' : undefined,
            nonce,
            gasLimit,
            gasUsed: isPending ? undefined : gasUsed,
            gasPrice: gasPriceWei.toString(),
            maxFeePerGas: gasPriceWei.toString(),
            maxPriorityFeePerGas: (GWEI / 100n).toString(),
            createdContract,
            data,
            parsedData,
            internalTransfers: internalTransfers.map(transfer => ({
                type: 0,
                from: transfer.from,
                to: transfer.to,
                value: transfer.wei.toString(),
            })),
        },
    };
};

type CreateReceivedTokenTransactionParams = {
    seed: string;
    timestamp: number;
    from: string;
    token: DemoToken;
    amount: bigint;
    nonce: number;
};

/** Someone else's `transfer` of a token to the account. */
const createReceivedTokenTransaction = ({
    seed,
    timestamp,
    from,
    token,
    amount,
    nonce,
}: CreateReceivedTokenTransactionParams) =>
    createEthereumTransaction({
        seed,
        timestamp,
        from,
        to: token.contract,
        nonce,
        gasLimit: 90_000,
        gasUsed: 62_159,
        gasPriceWei: GWEI,
        data: encodeCall('0xa9059cbb', DEMO_ETHEREUM_ADDRESS_IN_CALLDATA, amount),
        parsedData: {
            methodId: '0xa9059cbb',
            name: 'Transfer',
            function: 'transfer(address, uint256)',
        },
        tokenTransfers: [{ token, from, to: DEMO_ETHEREUM_ADDRESS, amount }],
    });

const ETHEREUM_TRANSACTIONS: BlockbookTransaction[] = [
    createEthereumTransaction({
        seed: 'eth-received-1',
        timestamp: getDemoTimestamp({ day: 1, hour: 10, minute: 12 }),
        from: DEMO_COUNTERPARTIES.ethereumOther,
        to: DEMO_ETHEREUM_ADDRESS,
        nonce: 412,
        wei: (5n * ETHER) / 2n,
        gasLimit: 21_000,
        gasUsed: 21_000,
        gasPriceWei: GWEI,
    }),
    createReceivedTokenTransaction({
        seed: 'eth-received-usdc',
        timestamp: getDemoTimestamp({ day: 2, hour: 12, minute: 40 }),
        from: DEMO_COUNTERPARTIES.ethereumOther,
        token: DEMO_TOKENS.usdc,
        amount: 2_000_000_000n,
        nonce: 413,
    }),
    createReceivedTokenTransaction({
        seed: 'eth-received-weth',
        timestamp: getDemoTimestamp({ day: 3, hour: 16, minute: 45 }),
        from: DEMO_COUNTERPARTIES.ethereumOther,
        token: DEMO_TOKENS.weth,
        amount: (3n * ETHER) / 2n,
        nonce: 414,
    }),
    // F10: ether in, USDC out of the pool the router picked.
    createEthereumTransaction({
        seed: 'F10',
        timestamp: getDemoTimestamp({ day: 4, hour: 9, minute: 5 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEMO_CONTRACTS.uniswapRouter,
        nonce: 0,
        wei: ETHER / 2n,
        gasLimit: 210_000,
        gasUsed: 152_340,
        gasPriceWei: (12n * GWEI) / 10n,
        data: getUniswapSwapCalldata({
            amountIn: ETHER / 2n,
            minimumAmountOut: 1_631_800_000n,
            deadline: getDemoTimestamp({ day: 4, hour: 9, minute: 25 }),
        }),
        parsedData: {
            methodId: '0x5ae401dc',
            name: 'Multicall',
            function: 'multicall(uint256, bytes[])',
        },
        tokenTransfers: [
            {
                token: DEMO_TOKENS.usdc,
                from: DEMO_CONTRACTS.uniswapUsdcWethPool,
                to: DEMO_ETHEREUM_ADDRESS,
                amount: 1_640_000_000n,
            },
            {
                token: DEMO_TOKENS.weth,
                from: DEMO_CONTRACTS.uniswapRouter,
                to: DEMO_CONTRACTS.uniswapUsdcWethPool,
                amount: ETHER / 2n,
            },
        ],
    }),
    // F13: an unlimited allowance, which moves nothing.
    createEthereumTransaction({
        seed: 'F13',
        timestamp: getDemoTimestamp({ day: 4, hour: 15, minute: 31 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEMO_CONTRACTS.usdc,
        nonce: 1,
        gasLimit: 72_000,
        gasUsed: 55_570,
        gasPriceWei: (11n * GWEI) / 10n,
        data: encodeCall('0x095ea7b3', DEMO_CONTRACTS.oneInchRouter, UINT256_MAX),
        parsedData: {
            methodId: '0x095ea7b3',
            name: 'Approve',
            function: 'approve(address, uint256)',
        },
    }),
    createReceivedTokenTransaction({
        seed: 'eth-received-usdt',
        timestamp: getDemoTimestamp({ day: 5, hour: 9, minute: 30 }),
        from: DEMO_COUNTERPARTIES.ethereumOther,
        token: DEMO_TOKENS.usdt,
        amount: 500_000_000n,
        nonce: 415,
    }),
    // F12
    createEthereumTransaction({
        seed: 'F12',
        timestamp: getDemoTimestamp({ day: 7, hour: 11, minute: 48 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEMO_CONTRACTS.usdc,
        nonce: 2,
        gasLimit: 65_000,
        gasUsed: 45_149,
        gasPriceWei: GWEI,
        data: encodeCall('0xa9059cbb', DEMO_COUNTERPARTIES.ethereumRecipient, 250_000_000n),
        parsedData: {
            methodId: '0xa9059cbb',
            name: 'Transfer',
            function: 'transfer(address, uint256)',
        },
        tokenTransfers: [
            {
                token: DEMO_TOKENS.usdc,
                from: DEMO_ETHEREUM_ADDRESS,
                to: DEMO_COUNTERPARTIES.ethereumRecipient,
                amount: 250_000_000n,
            },
        ],
    }),
    // F16: address poisoning, a transfer of nothing from an address that resembles the recipient
    // of F12. The phishing detector has to flag it on its own.
    createReceivedTokenTransaction({
        seed: 'F16',
        timestamp: getDemoTimestamp({ day: 8, hour: 8, minute: 22 }),
        from: DEMO_COUNTERPARTIES.ethereumLookAlike,
        token: DEMO_TOKENS.usdt,
        amount: 0n,
        nonce: 3,
    }),
    // F6: the pool passes the stake straight on to the treasury, which is what staking instantly
    // looks like.
    createEthereumTransaction({
        seed: 'F6',
        timestamp: getDemoTimestamp({ day: 10, hour: 14, minute: 8 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: EVERSTAKE_POOL,
        nonce: 3,
        wei: ETHER / 100n,
        gasLimit: 180_000,
        gasUsed: 121_878,
        gasPriceWei: GWEI / 10n,
        data: encodeCall('0x3a29dbae', 1n),
        parsedData: {
            methodId: '0x3a29dbae',
            name: 'Stake',
            function: 'stake(uint64)',
            params: [{ type: 'uint64', values: ['1'] }],
        },
        internalTransfers: [
            { from: EVERSTAKE_POOL, to: EVERSTAKE_WITHDRAW_TREASURY, wei: ETHER / 100n },
        ],
    }),
    // F7: ether to Lido's referral staker, wstETH back.
    createEthereumTransaction({
        seed: 'F7',
        timestamp: getDemoTimestamp({ day: 10, hour: 14, minute: 21 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEMO_CONTRACTS.lidoReferralStaker,
        nonce: 4,
        wei: ETHER / 10_000n,
        gasLimit: 150_000,
        gasUsed: 99_849,
        gasPriceWei: GWEI / 10n,
        data: encodeCall('0x946fe3e8', ZERO_ADDRESS),
        parsedData: {
            methodId: '0x946fe3e8',
            name: 'Stake ETH',
            function: 'stakeETH(address)',
            params: [{ type: 'address', values: [ZERO_ADDRESS] }],
        },
        tokenTransfers: [
            {
                token: DEMO_TOKENS.wstEth,
                from: DEMO_CONTRACTS.lidoReferralStaker,
                to: DEMO_ETHEREUM_ADDRESS,
                amount: 80_662_800_000_000n,
            },
        ],
    }),
    createEthereumTransaction({
        seed: 'eth-sent-1',
        timestamp: getDemoTimestamp({ day: 13, hour: 10, minute: 30 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEMO_COUNTERPARTIES.ethereumOther,
        nonce: 5,
        wei: ETHER / 4n,
        gasLimit: 21_000,
        gasUsed: 21_000,
        gasPriceWei: (9n * GWEI) / 10n,
    }),
    // F11: Blockbook reports the WETH burnt by `withdraw` as a transfer back to the contract.
    createEthereumTransaction({
        seed: 'F11',
        timestamp: getDemoTimestamp({ day: 15, hour: 13, minute: 0 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEMO_CONTRACTS.weth,
        nonce: 6,
        gasLimit: 45_000,
        gasUsed: 30_822,
        gasPriceWei: GWEI,
        data: encodeCall('0x2e1a7d4d', ETHER),
        parsedData: {
            methodId: '0x2e1a7d4d',
            name: 'Withdraw',
            function: 'withdraw(uint256)',
            params: [{ type: 'uint256', values: [ETHER.toString()] }],
        },
        tokenTransfers: [
            {
                token: DEMO_TOKENS.weth,
                from: DEMO_ETHEREUM_ADDRESS,
                to: DEMO_CONTRACTS.weth,
                amount: ETHER,
            },
        ],
        internalTransfers: [{ from: DEMO_CONTRACTS.weth, to: DEMO_ETHEREUM_ADDRESS, wei: ETHER }],
    }),
    // F14: the init code of an empty contract.
    createEthereumTransaction({
        seed: 'F14',
        timestamp: getDemoTimestamp({ day: 17, hour: 9, minute: 40 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEPLOYED_CONTRACT,
        nonce: 7,
        gasLimit: 1_200_000,
        gasUsed: 1_050_000,
        gasPriceWei: 2n * GWEI,
        data: `0x6080604052348015600e575f5ffd5b50603e80601a5f395ff3fe60806040525f5ffdfea2646970667358221220${createDemoHash('F14-metadata')}64736f6c634300081c0033`,
        createdContract: DEPLOYED_CONTRACT,
    }),
    // F15: a swap that reverted. The ether stayed, the fee was paid.
    createEthereumTransaction({
        seed: 'F15',
        timestamp: getDemoTimestamp({ day: 20, hour: 16, minute: 55 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEMO_CONTRACTS.uniswapRouter,
        nonce: 8,
        wei: ETHER / 10n,
        gasLimit: 200_000,
        gasUsed: 200_000,
        gasPriceWei: 2n * GWEI,
        data: getUniswapSwapCalldata({
            amountIn: ETHER / 10n,
            minimumAmountOut: 331_000_000n,
            deadline: getDemoTimestamp({ day: 20, hour: 17, minute: 15 }),
        }),
        parsedData: {
            methodId: '0x5ae401dc',
            name: 'Multicall',
            function: 'multicall(uint256, bytes[])',
        },
        hasFailed: true,
    }),
    // F8: nothing comes back until the claim.
    createEthereumTransaction({
        seed: 'F8',
        timestamp: getDemoTimestamp({ day: 22, hour: 12, minute: 15 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: EVERSTAKE_POOL,
        nonce: 9,
        gasLimit: 140_000,
        gasUsed: 96_512,
        gasPriceWei: (8n * GWEI) / 10n,
        data: encodeCall('0x76ec871c', ETHER / 2n, 0n, 1n),
        parsedData: {
            methodId: '0x76ec871c',
            name: 'Unstake',
            function: 'unstake(uint256, uint16, uint64)',
            params: [
                { type: 'uint256', values: [(ETHER / 2n).toString()] },
                { type: 'uint16', values: ['0'] },
                { type: 'uint64', values: ['1'] },
            ],
        },
    }),
    // F9
    createEthereumTransaction({
        seed: 'F9',
        timestamp: getDemoTimestamp({ day: 27, hour: 10, minute: 2 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: EVERSTAKE_POOL,
        nonce: 10,
        gasLimit: 90_000,
        gasUsed: 62_330,
        gasPriceWei: (7n * GWEI) / 10n,
        data: '0x33986ffa',
        parsedData: {
            methodId: '0x33986ffa',
            name: 'Claim Withdraw Request',
            function: 'claimWithdrawRequest()',
        },
        internalTransfers: [
            { from: EVERSTAKE_WITHDRAW_TREASURY, to: DEMO_ETHEREUM_ADDRESS, wei: ETHER / 2n },
        ],
    }),
    // S6: ether sent to the account itself. Unlike F24 it moves a value, so it is no cancellation.
    createEthereumTransaction({
        seed: 'S6',
        timestamp: getDemoTimestamp({ day: 24, hour: 11, minute: 20 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEMO_ETHEREUM_ADDRESS,
        nonce: 11,
        wei: ETHER / 20n,
        gasLimit: 21_000,
        gasUsed: 21_000,
        gasPriceWei: GWEI,
    }),
    // F24: what cancelling a pending send leaves behind, nothing sent to the account itself.
    createEthereumTransaction({
        seed: 'F24',
        timestamp: getDemoTimestamp({ day: 29, hour: 15, minute: 44 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEMO_ETHEREUM_ADDRESS,
        nonce: 12,
        gasLimit: 21_000,
        gasUsed: 21_000,
        gasPriceWei: 1_428_571_428n,
        feeWei: 30_000n * GWEI,
    }),
    // F22
    createEthereumTransaction({
        seed: 'F22',
        timestamp: getDemoTimestamp({ day: 31, hour: 10, minute: 5 }),
        from: DEMO_ETHEREUM_ADDRESS,
        to: DEMO_COUNTERPARTIES.ethereumOther,
        nonce: 13,
        wei: ETHER / 10n,
        gasLimit: 21_000,
        gasUsed: 21_000,
        gasPriceWei: (15n * GWEI) / 10n,
        isPending: true,
    }),
];

const isConfirmed = ({ blockHeight }: BlockbookTransaction) => blockHeight > 0;

const isSentByAccount = ({ vin }: BlockbookTransaction) =>
    !!vin[0]?.addresses?.includes(DEMO_ETHEREUM_ADDRESS);

// What a transaction adds to the ether of the account: the value only moves when the transaction
// succeeded, the fee is paid either way.
const getWeiChange = (transaction: BlockbookTransaction) => {
    const { vout, value, fees, ethereumSpecific } = transaction;
    const hasSucceeded = ethereumSpecific?.status !== 0;
    const isSender = isSentByAccount(transaction);
    const isRecipient = !!vout[0]?.addresses.includes(DEMO_ETHEREUM_ADDRESS);
    const internalChange = (ethereumSpecific?.internalTransfers ?? []).reduce(
        (sum, { from, to, value: internalValue }) =>
            sum +
            (to === DEMO_ETHEREUM_ADDRESS ? BigInt(internalValue) : 0n) -
            (from === DEMO_ETHEREUM_ADDRESS ? BigInt(internalValue) : 0n),
        0n,
    );

    return (
        (hasSucceeded && isRecipient ? BigInt(value) : 0n) -
        (hasSucceeded && isSender ? BigInt(value) : 0n) -
        (isSender ? BigInt(fees) : 0n) +
        (hasSucceeded ? internalChange : 0n)
    );
};

const getTokenBalance = ({ contract }: DemoToken) =>
    ETHEREUM_TRANSACTIONS.flatMap(({ tokenTransfers = [] }) => tokenTransfers)
        .filter(transfer => transfer.contract === contract)
        .reduce(
            (sum, { from, to, value = '0' }) =>
                sum +
                (to === DEMO_ETHEREUM_ADDRESS ? BigInt(value) : 0n) -
                (from === DEMO_ETHEREUM_ADDRESS ? BigInt(value) : 0n),
            0n,
        );

const sumWeiChanges = (transactions: readonly BlockbookTransaction[]) =>
    transactions.reduce((sum, transaction) => sum + getWeiChange(transaction), 0n);

export const createDemoEthereumAccounts = (): DemoWalletAccount[] => {
    const confirmedTransactions = ETHEREUM_TRANSACTIONS.filter(isConfirmed);

    const accountInfo: AccountInfo = {
        descriptor: DEMO_ETHEREUM_ADDRESS,
        balance: sumWeiChanges(confirmedTransactions).toString(),
        availableBalance: sumWeiChanges(ETHEREUM_TRANSACTIONS).toString(),
        empty: false,
        tokens: Object.values(DEMO_TOKENS).map(token => ({
            standard: 'ERC20',
            ...token,
            balance: getTokenBalance(token).toString(),
        })),
        history: {
            total: confirmedTransactions.length,
            tokens: ETHEREUM_TRANSACTIONS.filter(({ tokenTransfers }) => !!tokenTransfers?.length)
                .length,
            unconfirmed: ETHEREUM_TRANSACTIONS.length - confirmedTransactions.length,
            transactions: ETHEREUM_TRANSACTIONS.map(transaction =>
                transformTransaction(transaction, DEMO_ETHEREUM_ADDRESS),
            ),
        },
        misc: {
            nonce: confirmedTransactions.filter(isSentByAccount).length.toString(),
        },
        page: { index: 1, size: 25, total: 1 },
    };

    return [
        createDemoWalletAccount({
            symbol: ETHEREUM,
            index: 0,
            path: "m/44'/60'/0'/0/0",
            accountType: 'normal',
            accountInfo,
        }),
    ];
};

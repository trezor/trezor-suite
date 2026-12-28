import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import { transformTransaction } from '@trezor/blockchain-link-utils/src/blockbook';
import { type AccountAddress, type AccountInfo } from '@trezor/connect';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';

import { type DemoWallet } from './createDemoWallet';
import { type DemoWalletAccount, createDemoWalletAccount } from './createDemoWalletAccount';
import {
    type DemoToken,
    ETHER,
    GWEI,
    createEthereumTransaction,
    encodeCall,
} from './demoEthereumWallet';
import { DEMO_COUNTERPARTIES } from './demoWalletAddresses';
import { demoWalletDevice } from './demoWalletDevice';
import { createDemoHash, getDemoBlockHeight, getDemoTimestamp } from './demoWalletFixtureUtils';

// A wallet far larger than anyone's, for seeing how the app holds up: every account number has an
// account on every network below, every EVM account holds the same long list of tokens, and each
// account number moves some of everything to the next one. Nothing in it is real: the addresses
// and contracts hold characters their encodings do not have, as in the demo wallet.

export type LargeDemoWalletSize = {
    /** How many account numbers the wallet has. */
    accountCount: number;
    tokensPerEvmAccount: number;
    /** Payments from someone else that each account received. */
    receivedPerAccount: number;
    /** Receive addresses of each Bitcoin-like account; a long-used account has thousands. */
    receiveAddressCount: number;
};

export const LARGE_DEMO_WALLET_SIZE: LargeDemoWalletSize = {
    accountCount: 20,
    tokensPerEvmAccount: 15,
    receivedPerAccount: 12,
    receiveAddressCount: 20,
};

const EVM_NETWORKS = ['eth', 'pol', 'bsc', 'arb', 'base', 'op', 'avax'].map(asNetworkSymbol);

type UtxoNetwork = {
    symbol: NetworkSymbol;
    accountType: DemoWalletAccount['account']['accountType'];
    getPath: (index: number) => DemoWalletAccount['account']['path'];
    addressPrefix: string;
    addressLength: number;
    descriptorPrefix: string;
};

// The filler of an address is a character its encoding lacks: `o` in bech32, `0` in base58.
const UTXO_NETWORKS: readonly UtxoNetwork[] = [
    {
        symbol: asNetworkSymbol('btc'),
        accountType: 'normal',
        getPath: index => `m/84'/0'/${index}'`,
        addressPrefix: 'bc1qdemolarge',
        addressLength: 42,
        descriptorPrefix: 'zpub6DEMO0LARGE0BITCOIN',
    },
    {
        symbol: asNetworkSymbol('btc'),
        accountType: 'taproot',
        getPath: index => `m/86'/0'/${index}'`,
        addressPrefix: 'bc1pdemolarge',
        addressLength: 62,
        descriptorPrefix: 'xpub6DEMO0LARGE0TAPROOT',
    },
    {
        symbol: asNetworkSymbol('ltc'),
        accountType: 'normal',
        getPath: index => `m/84'/2'/${index}'`,
        addressPrefix: 'ltc1qdemolarge',
        addressLength: 43,
        descriptorPrefix: 'zpub6DEMO0LARGE0LITECOIN',
    },
    {
        symbol: asNetworkSymbol('doge'),
        accountType: 'normal',
        getPath: index => `m/44'/3'/${index}'`,
        addressPrefix: 'DDEMO0LARGE0',
        addressLength: 34,
        descriptorPrefix: 'dgub6DEMO0LARGE0DOGECOIN',
    },
];

const CHANGE_ADDRESS_COUNT = 5;
const UTXO_FEE = 1_400;
const UTXO_RECEIVED = 2_500_000;
const UTXO_MOVED = 400_000;
// Calldata is hex, so the recipient in it is a stand-in, as in the demo wallet.
const RECIPIENT_IN_CALLDATA = '0xde30000000000000000000000000000000000002';
const TRANSFER_CALL = {
    methodId: '0xa9059cbb',
    name: 'Transfer',
    function: 'transfer(address, uint256)',
};

const TOKEN_WORDS = ['ALFA', 'BRAVO', 'CEDAR', 'DELTA', 'EMBER', 'FJORD', 'GROVE', 'HALO'];

const pad = (value: number, length: number) => String(value).padStart(length, '0');

// Spread over July 2026, the month the demo history happens in.
const getTimestamp = (order: number) =>
    getDemoTimestamp({ day: 1 + (order % 28), hour: order % 24, minute: (order * 7) % 60 });

const getEvmAddress = (index: number) =>
    `${'0xDEMO0LARGE0ACCOUNT'.padEnd(39, '0')}${pad(index, 3)}`;

const getTokens = (networkOrder: number, count: number): DemoToken[] =>
    Array.from({ length: count }, (_, order) => {
        // Every network has a dollar token, the way real wallets do.
        const isDollar = order === 0;
        const word = TOKEN_WORDS[order % TOKEN_WORDS.length] ?? 'ALFA';

        return {
            contract: `${'0xdem0t0ken'.padEnd(37, '0')}${pad(networkOrder, 2)}${pad(order, 3)}`,
            name: isDollar ? 'USD Coin' : `${word} demo token ${order}`,
            symbol: isDollar ? 'USDC' : `${word}${order}`,
            decimals: isDollar ? 6 : 18,
        };
    });

type CreateEvmAccountParams = {
    symbol: NetworkSymbol;
    networkOrder: number;
    index: number;
    size: LargeDemoWalletSize;
};

type CreateEvmMoveParams = {
    symbol: NetworkSymbol;
    from: number;
    tokens: readonly DemoToken[];
};

// What one account number moved to the next: some of the coin and some of the dollar token.
const createEvmMoves = ({ symbol, from, tokens }: CreateEvmMoveParams): BlockbookTransaction[] => {
    const sender = getEvmAddress(from);
    const recipient = getEvmAddress(from + 1);
    const [dollar] = tokens;

    return [
        createEthereumTransaction({
            seed: `large-${symbol}-${from}-move-coin`,
            timestamp: getTimestamp(from + 3),
            from: sender,
            to: recipient,
            nonce: 0,
            wei: ETHER / 100n,
            gasLimit: 21_000,
            gasUsed: 21_000,
            gasPriceWei: GWEI,
        }),
        ...(dollar === undefined
            ? []
            : [
                  createEthereumTransaction({
                      seed: `large-${symbol}-${from}-move-token`,
                      timestamp: getTimestamp(from + 5),
                      from: sender,
                      to: dollar.contract,
                      nonce: 1,
                      gasLimit: 90_000,
                      gasUsed: 62_159,
                      gasPriceWei: GWEI,
                      data: encodeCall('0xa9059cbb', RECIPIENT_IN_CALLDATA, 25_000_000n),
                      parsedData: TRANSFER_CALL,
                      tokenTransfers: [
                          { token: dollar, from: sender, to: recipient, amount: 25_000_000n },
                      ],
                  }),
              ]),
    ];
};

const createEvmAccount = ({
    symbol,
    networkOrder,
    index,
    size,
}: CreateEvmAccountParams): DemoWalletAccount => {
    const address = getEvmAddress(index);
    const tokens = getTokens(networkOrder, size.tokensPerEvmAccount);
    const received = Array.from({ length: size.receivedPerAccount }, (_, order) => {
        const token = order % 2 === 1 ? tokens[order % tokens.length] : undefined;
        const base = {
            seed: `large-${symbol}-${index}-received-${order}`,
            timestamp: getTimestamp(index + order * 3),
            from: DEMO_COUNTERPARTIES.ethereumOther,
            nonce: order,
            gasPriceWei: GWEI,
        };

        return token === undefined
            ? createEthereumTransaction({
                  ...base,
                  to: address,
                  wei: ETHER / 20n,
                  gasLimit: 21_000,
                  gasUsed: 21_000,
              })
            : createEthereumTransaction({
                  ...base,
                  to: token.contract,
                  gasLimit: 90_000,
                  gasUsed: 62_159,
                  data: encodeCall('0xa9059cbb', RECIPIENT_IN_CALLDATA, 1_000_000n),
                  parsedData: TRANSFER_CALL,
                  tokenTransfers: [
                      {
                          token,
                          from: DEMO_COUNTERPARTIES.ethereumOther,
                          to: address,
                          amount: 1_000_000n,
                      },
                  ],
              });
    });
    const transactions = [
        ...received,
        ...(index + 1 < size.accountCount ? createEvmMoves({ symbol, from: index, tokens }) : []),
        ...(index > 0 ? createEvmMoves({ symbol, from: index - 1, tokens }) : []),
    ];
    // The balances only have to differ from account to account; nothing adds them up again.
    const balance = ((ETHER / 10n) * BigInt(index + 1 + networkOrder)).toString();

    const accountInfo: AccountInfo = {
        descriptor: address,
        balance,
        availableBalance: balance,
        empty: false,
        tokens: tokens.map((token, order) => ({
            standard: 'ERC20',
            ...token,
            balance: (10n ** BigInt(token.decimals) * BigInt((index + 1) * (order + 2))).toString(),
        })),
        history: {
            total: transactions.length,
            tokens: transactions.filter(({ tokenTransfers }) => !!tokenTransfers?.length).length,
            unconfirmed: 0,
            transactions: transactions.map(transaction =>
                transformTransaction(transaction, address),
            ),
        },
        misc: { nonce: '2' },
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

type GetUtxoAddressParams = {
    network: UtxoNetwork;
    index: number;
    chain: 'receive' | 'change';
    order: number;
};

const getUtxoAddress = ({ network, index, chain, order }: GetUtxoAddressParams) =>
    `${network.addressPrefix}${pad(index, 3)}${chain === 'receive' ? 'r' : 'c'}${pad(order, 4)}`.padEnd(
        network.addressLength,
        network.addressPrefix.startsWith('D') ? '0' : 'o',
    );

const UTXO_OTHER_ADDRESS = 'bc1qdemolargecounterparty'.padEnd(42, 'o');

type UtxoPayment = {
    address: string;
    satoshis: number;
};

type CreateUtxoTransactionParams = {
    seed: string;
    timestamp: number;
    input: UtxoPayment;
    outputs: UtxoPayment[];
};

const createUtxoTransaction = ({
    seed,
    timestamp,
    input,
    outputs,
}: CreateUtxoTransactionParams): BlockbookTransaction => {
    const blockHeight = getDemoBlockHeight('btc', timestamp);
    const sent = outputs.reduce((sum, { satoshis }) => sum + satoshis, 0);

    return {
        txid: createDemoHash(seed),
        version: 2,
        vin: [
            {
                txid: createDemoHash(`${seed}-funding`),
                vout: 0,
                sequence: 0xffffffff,
                n: 0,
                addresses: [input.address],
                isAddress: true,
                value: input.satoshis.toString(),
            },
        ],
        vout: outputs.map(({ address, satoshis }, n) => ({
            value: satoshis.toString(),
            n,
            addresses: [address],
            isAddress: true,
        })),
        blockHash: createDemoHash(`large-block-${blockHeight}`),
        blockHeight,
        confirmations: 6,
        blockTime: timestamp,
        size: 222,
        vsize: 141,
        value: sent.toString(),
        valueIn: input.satoshis.toString(),
        fees: (input.satoshis - sent).toString(),
    };
};

type CreateUtxoMoveParams = {
    network: UtxoNetwork;
    networkOrder: number;
    from: number;
};

// One account number pays the next from its first receive address, with change back to itself.
const createUtxoMove = ({ network, networkOrder, from }: CreateUtxoMoveParams) =>
    createUtxoTransaction({
        seed: `large-utxo-${networkOrder}-${from}-move`,
        timestamp: getTimestamp(from + 9),
        input: {
            address: getUtxoAddress({ network, index: from, chain: 'receive', order: 0 }),
            satoshis: UTXO_RECEIVED,
        },
        outputs: [
            {
                address: getUtxoAddress({ network, index: from + 1, chain: 'receive', order: 1 }),
                satoshis: UTXO_MOVED,
            },
            {
                address: getUtxoAddress({ network, index: from, chain: 'change', order: 0 }),
                satoshis: UTXO_RECEIVED - UTXO_MOVED - UTXO_FEE,
            },
        ],
    });

type CreateUtxoAccountParams = {
    network: UtxoNetwork;
    networkOrder: number;
    index: number;
    size: LargeDemoWalletSize;
};

const createUtxoAccount = ({
    network,
    networkOrder,
    index,
    size,
}: CreateUtxoAccountParams): DemoWalletAccount => {
    const receivedCount = Math.min(size.receivedPerAccount, size.receiveAddressCount - 2);
    const received = Array.from({ length: receivedCount }, (_, order) =>
        createUtxoTransaction({
            seed: `large-utxo-${networkOrder}-${index}-received-${order}`,
            timestamp: getTimestamp(index + order * 2),
            input: { address: UTXO_OTHER_ADDRESS, satoshis: UTXO_RECEIVED + UTXO_FEE },
            outputs: [
                // The first two receive addresses belong to the moves.
                {
                    address: getUtxoAddress({ network, index, chain: 'receive', order: order + 2 }),
                    satoshis: UTXO_RECEIVED,
                },
            ],
        }),
    );
    const isSender = index + 1 < size.accountCount;
    const isRecipient = index > 0;
    const transactions = [
        ...received,
        ...(isSender ? [createUtxoMove({ network, networkOrder, from: index })] : []),
        ...(isRecipient ? [createUtxoMove({ network, networkOrder, from: index - 1 })] : []),
    ];
    const usedReceiveCount = receivedCount + 2;
    const toAccountAddress = (chain: 'receive' | 'change', order: number): AccountAddress => ({
        address: getUtxoAddress({ network, index, chain, order }),
        path: `${network.getPath(index)}/${chain === 'receive' ? 0 : 1}/${order}`,
        transfers: chain === 'receive' && order < usedReceiveCount ? 1 : 0,
        balance: '0',
        sent: '0',
        received: '0',
    });
    const receive = Array.from({ length: size.receiveAddressCount }, (_, order) =>
        toAccountAddress('receive', order),
    );
    const addresses = {
        used: receive.filter(({ transfers }) => transfers > 0),
        unused: receive.filter(({ transfers }) => transfers === 0),
        change: Array.from({ length: CHANGE_ADDRESS_COUNT }, (_, order) =>
            toAccountAddress('change', order),
        ),
    };
    const balance = (
        receivedCount * UTXO_RECEIVED +
        (isRecipient ? UTXO_MOVED : 0) -
        (isSender ? UTXO_MOVED + UTXO_FEE : 0)
    ).toString();

    const accountInfo: AccountInfo = {
        descriptor: `${network.descriptorPrefix}${pad(index, 3)}`.padEnd(111, '0'),
        balance,
        availableBalance: balance,
        empty: false,
        addresses,
        utxo: [],
        history: {
            total: transactions.length,
            unconfirmed: 0,
            transactions: transactions.map(transaction =>
                transformTransaction(transaction, addresses),
            ),
        },
        page: { index: 1, size: 25, total: 1 },
    };

    return createDemoWalletAccount({
        symbol: network.symbol,
        index,
        path: network.getPath(index),
        accountType: network.accountType,
        accountInfo,
    });
};

/** The contracts of the wallet's tokens by network, which no token list knows. */
export const getLargeDemoWalletTokenContracts = (
    size: LargeDemoWalletSize = LARGE_DEMO_WALLET_SIZE,
): Map<NetworkSymbol, string[]> =>
    new Map(
        EVM_NETWORKS.map((symbol, networkOrder) => [
            symbol,
            getTokens(networkOrder, size.tokensPerEvmAccount).map(({ contract }) => contract),
        ]),
    );

export const createLargeDemoWallet = (
    size: LargeDemoWalletSize = LARGE_DEMO_WALLET_SIZE,
): DemoWallet => ({
    device: demoWalletDevice,
    accounts: Array.from({ length: size.accountCount }, (_, index) => [
        ...UTXO_NETWORKS.map((network, networkOrder) =>
            createUtxoAccount({ network, networkOrder, index, size }),
        ),
        ...EVM_NETWORKS.map((symbol, networkOrder) =>
            createEvmAccount({ symbol, networkOrder, index, size }),
        ),
    ]).flat(),
    outputLabels: [],
});

import { type SuiteSyncOutput, createSuiteSyncOutputId } from '@suite-common/suite-sync-storage';
import { createSimpleTargetId } from '@suite-common/wallet-core';
import { type BlockbookTransaction } from '@trezor/blockchain-link-types';
import { transformTransaction } from '@trezor/blockchain-link-utils/src/blockbook';
import { type AccountAddress, type AccountInfo, type AccountUtxo } from '@trezor/connect';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { type DemoWalletAccount, createDemoWalletAccount } from './createDemoWalletAccount';
import {
    DEMO_BITCOIN_LEGACY_XPUB,
    DEMO_BITCOIN_XPUBS,
    DEMO_COUNTERPARTIES,
    getDemoBitcoinAddress,
    getDemoBitcoinLegacyAddress,
} from './demoWalletAddresses';
import { createDemoHash, getDemoBlockHeight, getDemoTimestamp } from './demoWalletFixtureUtils';

const BITCOIN = asNetworkSymbol('btc');

// Suite signals replace-by-fee on every transaction it sends.
const REPLACEABLE_SEQUENCE = 0xfffffffd;
const FINAL_SEQUENCE = 0xffffffff;

const TIP_HEIGHT = getDemoBlockHeight('btc', getDemoTimestamp({ day: 31, hour: 23, minute: 59 }));

type DemoBitcoinInput = {
    address: string;
    satoshis: number;
    /** The transaction and output this input spends; a seed of its own when it is someone else's. */
    spends: { seed: string; outputIndex: number };
};

type DemoBitcoinOutput = {
    address: string;
    satoshis: number;
};

type CreateBitcoinTransactionParams = {
    seed: string;
    /** Unix time of the block, or of the first sighting in the mempool when pending. */
    timestamp: number;
    isPending?: boolean;
    isReplaceable?: boolean;
    inputs: DemoBitcoinInput[];
    outputs: DemoBitcoinOutput[];
};

const sumSatoshis = (items: readonly { satoshis: number }[]) =>
    items.reduce((sum, { satoshis }) => sum + satoshis, 0);

/** A Blockbook transaction of native SegWit inputs and outputs. */
const createBitcoinTransaction = ({
    seed,
    timestamp,
    isPending = false,
    isReplaceable = false,
    inputs,
    outputs,
}: CreateBitcoinTransactionParams): BlockbookTransaction => {
    const blockHeight = getDemoBlockHeight('btc', timestamp);
    const virtualSize = Math.ceil(10.5 + 68 * inputs.length + 31 * outputs.length);

    return {
        txid: createDemoHash(seed),
        version: 2,
        vin: inputs.map(({ address, satoshis, spends }, n) => ({
            txid: createDemoHash(spends.seed),
            vout: spends.outputIndex,
            sequence: isReplaceable ? REPLACEABLE_SEQUENCE : FINAL_SEQUENCE,
            n,
            addresses: [address],
            isAddress: true,
            value: satoshis.toString(),
        })),
        vout: outputs.map(({ address, satoshis }, n) => ({
            value: satoshis.toString(),
            n,
            addresses: [address],
            isAddress: true,
        })),
        blockHash: isPending ? undefined : createDemoHash(`btc-block-${blockHeight}`),
        blockHeight: isPending ? -1 : blockHeight,
        confirmations: isPending ? 0 : TIP_HEIGHT - blockHeight + 1,
        blockTime: timestamp,
        size: virtualSize + 81 * inputs.length,
        vsize: virtualSize,
        value: sumSatoshis(outputs).toString(),
        valueIn: sumSatoshis(inputs).toString(),
        fees: (sumSatoshis(inputs) - sumSatoshis(outputs)).toString(),
    };
};

type CreateReceivedBitcoinTransactionParams = {
    seed: string;
    timestamp: number;
    from: string;
    to: string;
    satoshis: number;
};

/** A payment from someone else's single input, with their change as the second output. */
const createReceivedBitcoinTransaction = ({
    seed,
    timestamp,
    from,
    to,
    satoshis,
}: CreateReceivedBitcoinTransactionParams) =>
    createBitcoinTransaction({
        seed,
        timestamp,
        inputs: [
            {
                address: from,
                satoshis: satoshis + 1_502_000,
                spends: { seed: `${seed}-funding`, outputIndex: 0 },
            },
        ],
        outputs: [
            { address: to, satoshis },
            { address: from, satoshis: 1_500_000 },
        ],
    });

// The own addresses the "own outputs and change" spec (trezor/trezor-suite#6153) names, by
// account, chain and index. They are bech32 strings with a made-up checksum.
const SPEC_OWN_ADDRESSES: Record<string, string> = {
    '1/receive/3': 'bc1qrk4w7l2m3p8s0zjh6u9fd5x2ne7cq4ty8gva3k',
    '1/receive/4': 'bc1qp3d8xw0k5m2fz7ln4u6sj9qh3ec2rt8vy5ga7d',
    '1/receive/10': 'bc1qcz7xq4kvz2rq3u0r9hd8kq6m0lsw8f5tj2a9ne',
    '1/change/1': 'bc1q8m2c5h7x0w3k9fz4lq6dn2s8vr5ea7tj3gyk0u',
    '1/change/2': 'bc1qa6v9s2kd4x7m0hz3wn5lq8fj2ce6rt9py4gu1e',
    '2/receive/0': 'bc1qj5w0r3k8m2z6x9fl4qh7sd1nc5ve8ty3gpa2ku',
};

type AccountNumber = 1 | 2 | 3;
type AddressChain = 'receive' | 'change';

const getOwnAddress = (accountNumber: AccountNumber, chain: AddressChain, index: number) =>
    SPEC_OWN_ADDRESSES[`${accountNumber}/${chain}/${index}`] ??
    getDemoBitcoinAddress({ accountNumber, chain, index });

const firstReceive = (index: number) => getOwnAddress(1, 'receive', index);
const firstChange = (index: number) => getOwnAddress(1, 'change', index);
const secondReceive = (index: number) => getOwnAddress(2, 'receive', index);
const secondChange = (index: number) => getOwnAddress(2, 'change', index);

const COINJOIN_PEER_COUNT = 9;

const getCoinjoinPeerAddress = (index: number) =>
    `bc1qdemocoinjoinpeer${String(index).padStart(2, '0')}`.padEnd(42, 'x');

const legacyReceive = (index: number) => getDemoBitcoinLegacyAddress({ chain: 'receive', index });
const legacyChange = (index: number) => getDemoBitcoinLegacyAddress({ chain: 'change', index });

const SELF_SEND_SEED = 'S2';
const COLD_RESERVE_OUTPUT_INDEX = 1;

// The transactions of both accounts, oldest first. Every own input spends an output of an
// earlier one, so the unspent outputs and the balances follow from the list.
const BITCOIN_TRANSACTIONS: BlockbookTransaction[] = [
    createReceivedBitcoinTransaction({
        seed: 'btc-received-1',
        timestamp: getDemoTimestamp({ day: 1, hour: 8, minute: 20 }),
        from: DEMO_COUNTERPARTIES.bitcoinOther,
        to: firstReceive(0),
        satoshis: 50_000_000,
    }),
    createReceivedBitcoinTransaction({
        seed: 'btc-received-2',
        timestamp: getDemoTimestamp({ day: 2, hour: 9, minute: 14 }),
        from: DEMO_COUNTERPARTIES.bitcoinOther,
        to: firstReceive(1),
        satoshis: 30_000_000,
    }),
    // F1
    createReceivedBitcoinTransaction({
        seed: 'F1',
        timestamp: getDemoTimestamp({ day: 3, hour: 14, minute: 2 }),
        from: DEMO_COUNTERPARTIES.bitcoinSender,
        to: firstReceive(2),
        satoshis: 1_250_000,
    }),
    // S2: two outputs on the receive chain of the account, the second labelled, and change.
    createBitcoinTransaction({
        seed: SELF_SEND_SEED,
        timestamp: getDemoTimestamp({ day: 4, hour: 10, minute: 30 }),
        isReplaceable: true,
        inputs: [
            {
                address: firstReceive(0),
                satoshis: 50_000_000,
                spends: { seed: 'btc-received-1', outputIndex: 0 },
            },
        ],
        outputs: [
            { address: firstReceive(3), satoshis: 10_000_000 },
            { address: firstReceive(4), satoshis: 5_000_000 },
            { address: firstChange(0), satoshis: 34_998_000 },
        ],
    }),
    createReceivedBitcoinTransaction({
        seed: 'btc-received-3',
        timestamp: getDemoTimestamp({ day: 5, hour: 18, minute: 40 }),
        from: DEMO_COUNTERPARTIES.bitcoinOther,
        to: firstReceive(5),
        satoshis: 15_000_000,
    }),
    // F2, which is also S4: a send whose change the list hides.
    createBitcoinTransaction({
        seed: 'F2',
        timestamp: getDemoTimestamp({ day: 6, hour: 11, minute: 30 }),
        isReplaceable: true,
        inputs: [
            {
                address: firstReceive(3),
                satoshis: 10_000_000,
                spends: { seed: SELF_SEND_SEED, outputIndex: 0 },
            },
        ],
        outputs: [
            { address: DEMO_COUNTERPARTIES.bitcoinRecipient, satoshis: 5_000_000 },
            { address: firstChange(3), satoshis: 4_998_000 },
        ],
    }),
    // S3: both outputs are on the change chain, the one case where the list shows change.
    createBitcoinTransaction({
        seed: 'S3',
        timestamp: getDemoTimestamp({ day: 7, hour: 15, minute: 10 }),
        isReplaceable: true,
        inputs: [
            {
                address: firstReceive(1),
                satoshis: 30_000_000,
                spends: { seed: 'btc-received-2', outputIndex: 0 },
            },
        ],
        outputs: [
            { address: firstChange(1), satoshis: 20_000_000 },
            { address: firstChange(2), satoshis: 9_998_000 },
        ],
    }),
    createReceivedBitcoinTransaction({
        seed: 'btc-received-4',
        timestamp: getDemoTimestamp({ day: 9, hour: 8, minute: 45 }),
        from: DEMO_COUNTERPARTIES.bitcoinOther,
        to: firstReceive(6),
        satoshis: 3_000_000,
    }),
    // F25, which is also S5: a send in Bitcoin #1 and a receive in Bitcoin #2.
    createBitcoinTransaction({
        seed: 'F25',
        timestamp: getDemoTimestamp({ day: 9, hour: 16, minute: 20 }),
        isReplaceable: true,
        inputs: [
            {
                address: firstReceive(5),
                satoshis: 15_000_000,
                spends: { seed: 'btc-received-3', outputIndex: 0 },
            },
        ],
        outputs: [
            { address: secondReceive(0), satoshis: 10_000_000 },
            { address: firstChange(4), satoshis: 4_998_000 },
        ],
    }),
    createReceivedBitcoinTransaction({
        seed: 'btc-received-5',
        timestamp: getDemoTimestamp({ day: 12, hour: 12, minute: 5 }),
        from: DEMO_COUNTERPARTIES.bitcoinOther,
        to: firstReceive(7),
        satoshis: 2_004_000,
    }),
    // F4: 3 of the 12 inputs and 2 of the 15 outputs are the account's, 0.0003 BTC more comes back.
    createBitcoinTransaction({
        seed: 'F4',
        timestamp: getDemoTimestamp({ day: 14, hour: 10, minute: 5 }),
        inputs: [
            {
                address: firstChange(0),
                satoshis: 34_998_000,
                spends: { seed: SELF_SEND_SEED, outputIndex: 2 },
            },
            ...Array.from({ length: COINJOIN_PEER_COUNT }, (_, index) => ({
                address: getCoinjoinPeerAddress(index),
                satoshis: 3_200_000,
                spends: { seed: `F4-peer-${index}`, outputIndex: 0 },
            })),
            {
                address: firstChange(1),
                satoshis: 20_000_000,
                spends: { seed: 'S3', outputIndex: 0 },
            },
            {
                address: firstReceive(2),
                satoshis: 1_250_000,
                spends: { seed: 'F1', outputIndex: 0 },
            },
        ],
        outputs: [
            ...Array.from({ length: COINJOIN_PEER_COUNT }, (_, index) => ({
                address: getCoinjoinPeerAddress(COINJOIN_PEER_COUNT + index),
                satoshis: 3_190_000,
            })),
            { address: firstReceive(8), satoshis: 10_004_000 },
            { address: firstChange(5), satoshis: 46_274_000 },
            ...Array.from({ length: 4 }, (_, index) => ({
                address: getCoinjoinPeerAddress(2 * COINJOIN_PEER_COUNT + index),
                satoshis: 10_000,
            })),
        ],
    }),
    // F3: two of the account's outputs become one of 0.2 BTC.
    createBitcoinTransaction({
        seed: 'F3',
        timestamp: getDemoTimestamp({ day: 18, hour: 13, minute: 12 }),
        isReplaceable: true,
        inputs: [
            {
                address: firstChange(2),
                satoshis: 9_998_000,
                spends: { seed: 'S3', outputIndex: 1 },
            },
            {
                address: firstReceive(8),
                satoshis: 10_004_000,
                spends: { seed: 'F4', outputIndex: COINJOIN_PEER_COUNT },
            },
        ],
        outputs: [{ address: firstReceive(9), satoshis: 20_000_000 }],
    }),
    createBitcoinTransaction({
        seed: 'btc-sent-1',
        timestamp: getDemoTimestamp({ day: 20, hour: 17, minute: 26 }),
        isReplaceable: true,
        inputs: [
            {
                address: secondReceive(0),
                satoshis: 10_000_000,
                spends: { seed: 'F25', outputIndex: 0 },
            },
        ],
        outputs: [
            { address: DEMO_COUNTERPARTIES.bitcoinOther, satoshis: 2_500_000 },
            { address: secondChange(0), satoshis: 7_498_500 },
        ],
    }),
    // S1: five outputs of 0.2 BTC in total become one on the receive chain.
    createBitcoinTransaction({
        seed: 'S1',
        timestamp: getDemoTimestamp({ day: 24, hour: 9, minute: 50 }),
        isReplaceable: true,
        inputs: [
            {
                address: firstReceive(4),
                satoshis: 5_000_000,
                spends: { seed: SELF_SEND_SEED, outputIndex: COLD_RESERVE_OUTPUT_INDEX },
            },
            {
                address: firstChange(3),
                satoshis: 4_998_000,
                spends: { seed: 'F2', outputIndex: 1 },
            },
            {
                address: firstChange(4),
                satoshis: 4_998_000,
                spends: { seed: 'F25', outputIndex: 1 },
            },
            {
                address: firstReceive(6),
                satoshis: 3_000_000,
                spends: { seed: 'btc-received-4', outputIndex: 0 },
            },
            {
                address: firstReceive(7),
                satoshis: 2_004_000,
                spends: { seed: 'btc-received-5', outputIndex: 0 },
            },
        ],
        outputs: [{ address: firstReceive(10), satoshis: 19_998_000 }],
    }),
    // The Legacy account of the first account number: old coins that arrived twice, part of them
    // spent since. Its inputs and outputs are sized as native SegWit ones, which only makes the fee
    // rate of the one send read lower than a real Legacy spend would.
    createReceivedBitcoinTransaction({
        seed: 'btc-legacy-received-1',
        timestamp: getDemoTimestamp({ day: 5, hour: 9, minute: 15 }),
        from: DEMO_COUNTERPARTIES.bitcoinOther,
        to: legacyReceive(0),
        satoshis: 12_000_000,
    }),
    createReceivedBitcoinTransaction({
        seed: 'btc-legacy-received-2',
        timestamp: getDemoTimestamp({ day: 14, hour: 18, minute: 30 }),
        from: DEMO_COUNTERPARTIES.bitcoinSender,
        to: legacyReceive(1),
        satoshis: 4_500_000,
    }),
    createBitcoinTransaction({
        seed: 'btc-legacy-sent-1',
        timestamp: getDemoTimestamp({ day: 22, hour: 13, minute: 5 }),
        isReplaceable: true,
        inputs: [
            {
                address: legacyReceive(0),
                satoshis: 12_000_000,
                spends: { seed: 'btc-legacy-received-1', outputIndex: 0 },
            },
        ],
        outputs: [
            { address: DEMO_COUNTERPARTIES.bitcoinRecipient, satoshis: 3_000_000 },
            { address: legacyChange(0), satoshis: 8_997_800 },
        ],
    }),
    // F5: still in the mempool, and replaceable.
    createBitcoinTransaction({
        seed: 'F5',
        timestamp: getDemoTimestamp({ day: 31, hour: 9, minute: 40 }),
        isPending: true,
        isReplaceable: true,
        inputs: [
            {
                address: firstChange(5),
                satoshis: 46_274_000,
                spends: { seed: 'F4', outputIndex: COINJOIN_PEER_COUNT + 1 },
            },
        ],
        outputs: [
            { address: DEMO_COUNTERPARTIES.bitcoinOther, satoshis: 1_000_000 },
            { address: firstChange(6), satoshis: 45_272_600 },
        ],
    }),
];

/**
 * The label the user gave the second output of S2, as Suite Sync keeps output labels. Labelling
 * is not synced for the demo wallet; this is only what the in-memory copy of the labels holds.
 */
export const DEMO_BITCOIN_OUTPUT_LABELS: SuiteSyncOutput[] = [
    {
        id: createSuiteSyncOutputId(
            createDemoHash(SELF_SEND_SEED),
            createSimpleTargetId({ n: COLD_RESERVE_OUTPUT_INDEX }),
        ),
        txId: createDemoHash(SELF_SEND_SEED),
        txTargetId: createSimpleTargetId({ n: COLD_RESERVE_OUTPUT_INDEX }),
        label: 'Cold reserve',
        accountDescriptor: asAccountDescriptor(DEMO_BITCOIN_XPUBS[1]),
        networkSymbol: BITCOIN,
    },
];

type DemoBitcoinAddress = {
    address: string;
    path: string;
};

type GetAddressChainParams = {
    accountNumber: AccountNumber;
    chain: AddressChain;
    count: number;
};

const getAddressChain = ({
    accountNumber,
    chain,
    count,
}: GetAddressChainParams): DemoBitcoinAddress[] =>
    Array.from({ length: count }, (_, index) => ({
        address: getOwnAddress(accountNumber, chain, index),
        path: `m/84'/0'/${accountNumber - 1}'/${chain === 'receive' ? 0 : 1}/${index}`,
    }));

const isPendingTransaction = ({ blockHeight }: BlockbookTransaction) => blockHeight <= 0;

type GetAddressTotalParams = {
    address: string;
    transactions: readonly BlockbookTransaction[];
    side: 'vin' | 'vout';
};

const getAddressTotal = ({ address, transactions, side }: GetAddressTotalParams) =>
    transactions
        .flatMap(transaction => transaction[side])
        .filter(({ addresses }) => addresses?.includes(address))
        .reduce((sum, { value }) => sum + Number(value ?? 0), 0);

const getAccountAddress = (
    { address, path }: DemoBitcoinAddress,
    transactions: readonly BlockbookTransaction[],
): AccountAddress => {
    const received = getAddressTotal({ address, transactions, side: 'vout' });
    const sent = getAddressTotal({ address, transactions, side: 'vin' });

    return {
        address,
        path,
        transfers: transactions.filter(({ vin, vout }) =>
            [...vin, ...vout].some(({ addresses }) => addresses?.includes(address)),
        ).length,
        balance: (received - sent).toString(),
        sent: sent.toString(),
        received: received.toString(),
    };
};

type GetUnspentOutputsParams = {
    addresses: readonly DemoBitcoinAddress[];
    transactions: readonly BlockbookTransaction[];
};

const getUnspentOutputs = ({ addresses, transactions }: GetUnspentOutputsParams): AccountUtxo[] => {
    const spentOutputs = new Set(
        transactions.flatMap(({ vin }) => vin.map(input => `${input.txid}:${input.vout}`)),
    );

    return transactions.flatMap(transaction =>
        transaction.vout.flatMap(output => {
            const owner = addresses.find(({ address }) => output.addresses.includes(address));

            if (!owner || spentOutputs.has(`${transaction.txid}:${output.n}`)) {
                return [];
            }

            return [
                {
                    txid: transaction.txid,
                    vout: output.n,
                    amount: output.value ?? '0',
                    blockHeight: isPendingTransaction(transaction) ? 0 : transaction.blockHeight,
                    address: owner.address,
                    path: owner.path,
                    confirmations: transaction.confirmations,
                },
            ];
        }),
    );
};

type DemoBitcoinAccountIdentity = Pick<
    DemoWalletAccount['account'],
    'index' | 'path' | 'accountType'
> & {
    descriptor: string;
    receive: DemoBitcoinAddress[];
    change: DemoBitcoinAddress[];
};

const buildDemoBitcoinAccount = ({
    descriptor,
    receive,
    change,
    ...identity
}: DemoBitcoinAccountIdentity): DemoWalletAccount => {
    const ownAddresses = new Set([...receive, ...change].map(({ address }) => address));
    const transactions = BITCOIN_TRANSACTIONS.filter(({ vin, vout }) =>
        [...vin, ...vout].some(({ addresses }) =>
            addresses?.some(address => ownAddresses.has(address)),
        ),
    );
    const confirmedTransactions = transactions.filter(
        transaction => !isPendingTransaction(transaction),
    );
    const receiveAddresses = receive.map(address => getAccountAddress(address, transactions));
    // The chain an address is on is what tells change from an output the user meant to make.
    const addresses = {
        used: receiveAddresses.filter(({ transfers }) => transfers > 0),
        unused: receiveAddresses.filter(({ transfers }) => transfers === 0),
        change: change.map(address => getAccountAddress(address, transactions)),
    };
    const getBalance = (counted: readonly BlockbookTransaction[]) =>
        [...receive, ...change].reduce(
            (sum, { address }) =>
                sum +
                getAddressTotal({ address, transactions: counted, side: 'vout' }) -
                getAddressTotal({ address, transactions: counted, side: 'vin' }),
            0,
        );

    const accountInfo: AccountInfo = {
        descriptor,
        balance: getBalance(confirmedTransactions).toString(),
        availableBalance: getBalance(transactions).toString(),
        // An account nothing ever happened on is what discovery calls empty.
        empty: transactions.length === 0,
        addresses,
        utxo: getUnspentOutputs({ addresses: [...receive, ...change], transactions }),
        history: {
            total: confirmedTransactions.length,
            unconfirmed: transactions.length - confirmedTransactions.length,
            transactions: transactions.map(transaction =>
                transformTransaction(transaction, addresses),
            ),
        },
        page: { index: 1, size: 25, total: 1 },
    };

    return createDemoWalletAccount({ symbol: BITCOIN, ...identity, accountInfo });
};

type CreateDemoBitcoinAccountParams = {
    accountNumber: AccountNumber;
    receiveCount: number;
    changeCount: number;
};

const createDemoBitcoinAccount = ({
    accountNumber,
    receiveCount,
    changeCount,
}: CreateDemoBitcoinAccountParams): DemoWalletAccount => {
    const index = accountNumber - 1;

    return buildDemoBitcoinAccount({
        index,
        path: `m/84'/0'/${index}'`,
        accountType: 'normal',
        descriptor: DEMO_BITCOIN_XPUBS[accountNumber],
        receive: getAddressChain({ accountNumber, chain: 'receive', count: receiveCount }),
        change: getAddressChain({ accountNumber, chain: 'change', count: changeCount }),
    });
};

const getLegacyAddressChain = (chain: AddressChain, count: number): DemoBitcoinAddress[] =>
    Array.from({ length: count }, (_, index) => ({
        address: getDemoBitcoinLegacyAddress({ chain, index }),
        path: `m/44'/0'/0'/${chain === 'receive' ? 0 : 1}/${index}`,
    }));

export const createDemoBitcoinAccounts = (): DemoWalletAccount[] => [
    createDemoBitcoinAccount({ accountNumber: 1, receiveCount: 14, changeCount: 8 }),
    createDemoBitcoinAccount({ accountNumber: 2, receiveCount: 3, changeCount: 2 }),
    // The third account number holds nothing yet: an account ready to receive.
    createDemoBitcoinAccount({ accountNumber: 3, receiveCount: 3, changeCount: 1 }),
    // A second address type under the first account number, which Suite adds up with the first.
    buildDemoBitcoinAccount({
        index: 0,
        path: "m/44'/0'/0'",
        accountType: 'legacy',
        descriptor: DEMO_BITCOIN_LEGACY_XPUB,
        receive: getLegacyAddressChain('receive', 4),
        change: getLegacyAddressChain('change', 2),
    }),
];

import { type TokenDefinitions, isPhishingTransaction } from '@suite-common/token-definitions';
import {
    type TransactionDisplayAmountLine,
    type TransactionDisplayAsset,
    type TransactionDisplayKind,
    getTransactionDisplay,
} from '@suite-common/wallet-core';
import { findAccountsByAddress, isTransactionBumpable } from '@suite-common/wallet-utils';
import { type WalletAccountTransaction } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';

import { createDemoWallet } from './createDemoWallet';
import { createDemoWalletHistoricRates } from './createDemoWalletHistoricRates';
import { DEMO_CONTRACTS } from './demoWalletAddresses';
import { DEMO_WALLET_STATIC_SESSION_ID } from './demoWalletDevice';
import { createDemoBase58, createDemoHash } from './demoWalletFixtureUtils';

const { accounts, outputLabels } = createDemoWallet();
const historicRates = createDemoWalletHistoricRates(accounts);

// The tokens of the demo accounts, as the token definitions of their networks list them: EVM
// contracts in lower case, a Solana mint as it is written.
const tokenDefinitions: TokenDefinitions = {
    coin: {
        error: false,
        isLoading: false,
        data: [
            ...[
                DEMO_CONTRACTS.usdc,
                DEMO_CONTRACTS.usdt,
                DEMO_CONTRACTS.weth,
                DEMO_CONTRACTS.wstEth,
                DEMO_CONTRACTS.usdcOnBase,
            ].map(contract => contract.toLowerCase()),
            DEMO_CONTRACTS.usdcOnSolana,
        ],
        hide: [],
        show: [],
    },
};

type FindAccountParams = {
    symbol: string;
    index?: number;
};

const findAccount = ({ symbol, index = 0 }: FindAccountParams) => {
    const demoAccount = accounts.find(
        ({ account }) => account.symbol === symbol && account.index === index,
    );

    if (!demoAccount) {
        throw new Error(`The demo wallet has no ${symbol} account #${index + 1}.`);
    }

    return demoAccount;
};

// Each network writes the hash of a transaction its own way.
const getTransactionIds = (seed: string) => [
    createDemoHash(seed),
    `0x${createDemoHash(seed)}`,
    createDemoHash(seed).toUpperCase(),
    createDemoBase58(seed, 88),
];

type FindTransactionParams = FindAccountParams & {
    id: string;
};

const findTransaction = ({ id, ...accountParams }: FindTransactionParams) => {
    const { account, transactions } = findAccount(accountParams);
    const transaction = transactions.find(({ txid }) => getTransactionIds(id).includes(txid));

    if (!transaction) {
        throw new Error(`Fixture ${id} is missing from the ${account.symbol} account.`);
    }

    return { account, transaction };
};

const isSuspicious = (transaction: WalletAccountTransaction) =>
    isPhishingTransaction({
        transaction,
        tokenDefinitions,
        historicRates,
        txsMarkedAsNotScam: [],
    }).isPhishing;

type SpecFixture = FindTransactionParams & {
    kind: TransactionDisplayKind;
    protocol?: string;
    /** Undefined when the row shows no amount. */
    firstAmountLine?: Partial<TransactionDisplayAmountLine>;
    isPending?: boolean;
    isSuspicious?: boolean;
};

const ETHER: TransactionDisplayAsset = { networkSymbol: asNetworkSymbol('eth') };
const USDC: TransactionDisplayAsset = {
    ...ETHER,
    contractAddress: DEMO_CONTRACTS.usdc,
    symbol: 'USDC',
};
const WSTETH: TransactionDisplayAsset = {
    ...ETHER,
    contractAddress: DEMO_CONTRACTS.wstEth,
    symbol: 'wstETH',
};

// The fixture table of the product spec. F23, a staking reward, is not part of the demo wallet.
const SPEC_FIXTURES: SpecFixture[] = [
    {
        id: 'F1',
        symbol: 'btc',
        kind: 'received',
        firstAmountLine: { amount: '0.0125', sign: 'positive' },
    },
    {
        id: 'F2',
        symbol: 'btc',
        kind: 'sent',
        firstAmountLine: { amount: '0.05', sign: 'negative' },
    },
    {
        id: 'F3',
        symbol: 'btc',
        kind: 'sentToSelf',
        firstAmountLine: { amount: '0.2', sign: 'neutral' },
    },
    {
        id: 'F4',
        symbol: 'btc',
        kind: 'coinjoin',
        firstAmountLine: { amount: '0.0003', sign: 'positive' },
    },
    {
        id: 'F5',
        symbol: 'btc',
        kind: 'sent',
        firstAmountLine: { amount: '0.01', sign: 'negative' },
        isPending: true,
    },
    {
        id: 'F6',
        symbol: 'eth',
        kind: 'stake',
        protocol: 'Everstake',
        firstAmountLine: { amount: '0.01', sign: 'negative' },
    },
    {
        id: 'F7',
        symbol: 'eth',
        kind: 'stake',
        protocol: 'Lido',
        firstAmountLine: { amount: '0.0000806628', sign: 'positive', asset: WSTETH },
    },
    {
        id: 'F8',
        symbol: 'eth',
        kind: 'unstake',
        protocol: 'Everstake',
        firstAmountLine: { amount: '0.5', sign: 'neutral' },
    },
    {
        id: 'F9',
        symbol: 'eth',
        kind: 'claim',
        protocol: 'Everstake',
        firstAmountLine: { amount: '0.5', sign: 'positive' },
    },
    {
        id: 'F10',
        symbol: 'eth',
        kind: 'swap',
        protocol: 'Uniswap V3 Router',
        firstAmountLine: { amount: '1640', sign: 'positive', asset: USDC },
    },
    {
        id: 'F11',
        symbol: 'eth',
        kind: 'unwrap',
        firstAmountLine: { amount: '1', sign: 'positive', asset: ETHER },
    },
    {
        id: 'F12',
        symbol: 'eth',
        kind: 'sent',
        firstAmountLine: { amount: '250', sign: 'negative', asset: USDC },
    },
    {
        id: 'F13',
        symbol: 'eth',
        kind: 'approve',
        protocol: '1inch Aggregation Router V6',
        firstAmountLine: { isUnlimited: true, sign: 'neutral', asset: USDC },
    },
    { id: 'F14', symbol: 'eth', kind: 'contractDeployment' },
    {
        id: 'F15',
        symbol: 'eth',
        kind: 'failed',
        protocol: 'Uniswap V3 Router',
        firstAmountLine: { amount: '0.1', sign: 'neutral', isStruckThrough: true },
    },
    {
        id: 'F16',
        symbol: 'eth',
        kind: 'received',
        firstAmountLine: { amount: '0', sign: 'positive' },
        isSuspicious: true,
    },
    {
        id: 'F17',
        symbol: 'sol',
        kind: 'stake',
        firstAmountLine: { amount: '10', sign: 'negative' },
    },
    {
        id: 'F18',
        symbol: 'sol',
        kind: 'claim',
        firstAmountLine: { amount: '10', sign: 'positive' },
    },
    { id: 'F19', symbol: 'ada', kind: 'vote' },
    {
        id: 'F20',
        symbol: 'trx',
        kind: 'stake',
        firstAmountLine: { amount: '100', sign: 'negative' },
    },
    { id: 'F21', symbol: 'xrp', kind: 'unknown' },
    {
        id: 'F22',
        symbol: 'eth',
        kind: 'sent',
        firstAmountLine: { amount: '0.1', sign: 'negative' },
        isPending: true,
    },
    { id: 'F24', symbol: 'eth', kind: 'cancelled' },
    {
        id: 'F25',
        symbol: 'btc',
        kind: 'sent',
        firstAmountLine: { amount: '0.1', sign: 'negative' },
    },
    {
        id: 'F25',
        symbol: 'btc',
        index: 1,
        kind: 'received',
        firstAmountLine: { amount: '0.1', sign: 'positive' },
    },
    {
        id: 'F26',
        symbol: 'ada',
        kind: 'stake',
        // The delegated balance is not part of the transaction, only the deposit is.
        firstAmountLine: { amount: '2', sign: 'negative' },
    },
];

// The fixture table of the "own outputs and change" spec (trezor/trezor-suite#6153). S4 and S5
// are the transactions of F2 and F25.
const OWN_OUTPUT_FIXTURES: SpecFixture[] = [
    {
        id: 'S1',
        symbol: 'btc',
        kind: 'sentToSelf',
        firstAmountLine: { amount: '0.19998', sign: 'neutral' },
    },
    {
        id: 'S2',
        symbol: 'btc',
        kind: 'sentToSelf',
        firstAmountLine: { amount: '0.15', sign: 'neutral' },
    },
    {
        id: 'S3',
        symbol: 'btc',
        kind: 'sentToSelf',
        firstAmountLine: { amount: '0.29998', sign: 'neutral' },
    },
    {
        id: 'F2',
        symbol: 'btc',
        kind: 'sent',
        firstAmountLine: { amount: '0.05', sign: 'negative' },
    },
    {
        id: 'F25',
        symbol: 'btc',
        kind: 'sent',
        firstAmountLine: { amount: '0.1', sign: 'negative' },
    },
    {
        id: 'S6',
        symbol: 'eth',
        // A value sent to the account itself; only a transfer of nothing is a cancellation.
        kind: 'sentToSelf',
        firstAmountLine: { amount: '0.05', sign: 'neutral' },
    },
];

describe(createDemoWallet.name, () => {
    it.each([...SPEC_FIXTURES, ...OWN_OUTPUT_FIXTURES])(
        'holds fixture $id of the spec as a $kind transaction of $symbol',
        ({
            kind,
            protocol,
            firstAmountLine,
            isPending = false,
            isSuspicious: expected = false,
            ...params
        }) => {
            const { account, transaction } = findTransaction(params);

            const display = getTransactionDisplay({
                transaction,
                isSuspicious: isSuspicious(transaction),
                accountTokens: account.tokens,
            });

            expect(display.kind).toBe(kind);
            expect(display.protocol).toBe(protocol);
            expect(display.isPending).toBe(isPending);
            expect(display.isSuspicious).toBe(expected);
            expect(display.amountLines.slice(0, 1)).toMatchObject(
                firstAmountLine ? [firstAmountLine] : [],
            );
        },
    );

    it('gives every sent and received transaction an amount to show', () => {
        const withoutAmount = accounts.flatMap(({ account, transactions }) =>
            transactions.filter(transaction => {
                const { kind, amountLines } = getTransactionDisplay({
                    transaction,
                    accountTokens: account.tokens,
                });

                return ['sent', 'received'].includes(kind) && amountLines.length === 0;
            }),
        );

        expect(withoutAmount).toEqual([]);
    });

    it('lets only the zero-value transfer of the look-alike address look suspicious', () => {
        const suspicious = accounts.flatMap(({ transactions }) =>
            transactions.filter(isSuspicious),
        );

        expect(suspicious).toEqual([findTransaction({ id: 'F16', symbol: 'eth' }).transaction]);
    });

    it('shows the Lido stake as what was received first, then what was paid', () => {
        const { account, transaction } = findTransaction({ id: 'F7', symbol: 'eth' });

        expect(getTransactionDisplay({ transaction, accountTokens: account.tokens })).toMatchObject(
            {
                method: 'Stake ETH',
                badgeAsset: WSTETH,
                amountLines: [
                    { amount: '0.0000806628', sign: 'positive' },
                    { amount: '0.0001', sign: 'negative' },
                ],
            },
        );
    });

    it('marks the Everstake stake as staked instantly', () => {
        const { transaction } = findTransaction({ id: 'F6', symbol: 'eth' });

        expect(getTransactionDisplay({ transaction }).instantStakeType).toBe('stake');
    });

    it('keeps the fees the spec gives', () => {
        const getFee = (params: FindTransactionParams) => findTransaction(params).transaction.fee;

        expect(getFee({ id: 'F2', symbol: 'btc' })).toBe('2000');
        expect(getFee({ id: 'F3', symbol: 'btc' })).toBe('2000');
        expect(getFee({ id: 'F6', symbol: 'eth' })).toBe('12187800000000');
        expect(getFee({ id: 'F7', symbol: 'eth' })).toBe('9984900000000');
        expect(getFee({ id: 'F14', symbol: 'eth' })).toBe('2100000000000000');
        expect(getFee({ id: 'F15', symbol: 'eth' })).toBe('400000000000000');
        expect(getFee({ id: 'F24', symbol: 'eth' })).toBe('30000000000000');
    });

    it('lets the pending Bitcoin transaction be sped up, as it signals replace-by-fee', () => {
        const { transaction } = findTransaction({ id: 'F5', symbol: 'btc' });

        expect(transaction.rbf).toBe(true);
        expect(transaction.rbfParams).toMatchObject({ type: 'bitcoin', feeRate: '9.93' });
        expect(isTransactionBumpable(transaction, ['rbf'])).toBe(true);
    });

    it('sends the transfer between the Bitcoin accounts to an address of the second one', () => {
        const { transaction } = findTransaction({ id: 'F25', symbol: 'btc' });
        const [recipient] = transaction.targets[0]?.addresses ?? [];
        const owners = findAccountsByAddress(
            transaction.symbol,
            recipient ?? '',
            accounts.map(({ account }) => account),
        );

        expect(owners).toEqual([findAccount({ symbol: 'btc', index: 1 }).account]);
    });

    describe('own outputs and change', () => {
        type GetTargetsParams = FindTransactionParams;

        const getTargets = (params: GetTargetsParams) =>
            findTransaction(params).transaction.targets.map(
                ({ n, addresses, amount, isAccountTarget }) => ({
                    n,
                    address: addresses?.[0],
                    amount,
                    isAccountTarget,
                }),
            );

        const getOutputs = (params: GetTargetsParams) =>
            findTransaction(params).transaction.details.vout.map(
                ({ addresses, value, isAccountOwned }) => ({
                    address: addresses?.[0],
                    value,
                    isAccountOwned,
                }),
            );

        const getChangeAddresses = () =>
            findAccount({ symbol: 'btc' }).account.addresses?.change.map(({ address }) => address);

        it('S1 consolidates five outputs into one on the receive chain', () => {
            const { transaction } = findTransaction({ id: 'S1', symbol: 'btc' });

            expect(transaction).toMatchObject({ type: 'self', amount: '2000', fee: '2000' });
            expect(transaction.details.vin).toHaveLength(5);
            expect(transaction.details.totalInput).toBe('20000000');
            expect(getTargets({ id: 'S1', symbol: 'btc' })).toEqual([
                {
                    n: 0,
                    address: 'bc1qcz7xq4kvz2rq3u0r9hd8kq6m0lsw8f5tj2a9ne',
                    amount: '19998000',
                    isAccountTarget: true,
                },
            ]);
            expect(getChangeAddresses()).not.toContain(
                'bc1qcz7xq4kvz2rq3u0r9hd8kq6m0lsw8f5tj2a9ne',
            );
        });

        it('S2 lists its two receive-chain outputs and keeps the change out of the targets', () => {
            expect(getTargets({ id: 'S2', symbol: 'btc' })).toEqual([
                {
                    n: 0,
                    address: 'bc1qrk4w7l2m3p8s0zjh6u9fd5x2ne7cq4ty8gva3k',
                    amount: '10000000',
                    isAccountTarget: true,
                },
                {
                    n: 1,
                    address: 'bc1qp3d8xw0k5m2fz7ln4u6sj9qh3ec2rt8vy5ga7d',
                    amount: '5000000',
                    isAccountTarget: true,
                },
            ]);
            expect(getOutputs({ id: 'S2', symbol: 'btc' })).toHaveLength(3);
            expect(getOutputs({ id: 'S2', symbol: 'btc' })[2]).toMatchObject({
                value: '34998000',
                isAccountOwned: true,
            });
            expect(getChangeAddresses()).toContain(
                getOutputs({ id: 'S2', symbol: 'btc' })[2]?.address,
            );
        });

        it('S2 has its second output labelled', () => {
            const { transaction } = findTransaction({ id: 'S2', symbol: 'btc' });

            expect(outputLabels).toEqual([
                expect.objectContaining({
                    txId: transaction.txid,
                    txTargetId: '1',
                    label: 'Cold reserve',
                    accountDescriptor: transaction.descriptor,
                    networkSymbol: 'btc',
                }),
            ]);
        });

        it('S3 lists both outputs, as all of them are on the change chain', () => {
            const targets = getTargets({ id: 'S3', symbol: 'btc' });

            expect(targets).toEqual([
                {
                    n: 0,
                    address: 'bc1q8m2c5h7x0w3k9fz4lq6dn2s8vr5ea7tj3gyk0u',
                    amount: '20000000',
                    isAccountTarget: true,
                },
                {
                    n: 1,
                    address: 'bc1qa6v9s2kd4x7m0hz3wn5lq8fj2ce6rt9py4gu1e',
                    amount: '9998000',
                    isAccountTarget: true,
                },
            ]);
            expect(getChangeAddresses()).toEqual(
                expect.arrayContaining(targets.map(({ address }) => address)),
            );
        });

        it('S4 sends to the external address and keeps its change out of the targets', () => {
            expect(getTargets({ id: 'F2', symbol: 'btc' })).toEqual([
                {
                    n: 0,
                    address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
                    amount: '5000000',
                    isAccountTarget: undefined,
                },
            ]);
            expect(getOutputs({ id: 'F2', symbol: 'btc' })).toEqual([
                {
                    address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
                    value: '5000000',
                    isAccountOwned: undefined,
                },
                { address: expect.any(String), value: '4998000', isAccountOwned: true },
            ]);
        });

        it('S5 sends to the receive address of Bitcoin #2 the spec names', () => {
            expect(getTargets({ id: 'F25', symbol: 'btc' })).toEqual([
                {
                    n: 0,
                    address: 'bc1qj5w0r3k8m2z6x9fl4qh7sd1nc5ve8ty3gpa2ku',
                    amount: '10000000',
                    isAccountTarget: undefined,
                },
            ]);
            expect(findTransaction({ id: 'F25', symbol: 'btc' }).transaction.details).toMatchObject(
                { totalInput: '15000000' },
            );
        });

        it('S6 sends ether to the address of the account itself', () => {
            const { account, transaction } = findTransaction({ id: 'S6', symbol: 'eth' });

            expect(transaction.type).toBe('self');
            expect(transaction.amount).toBe(transaction.fee);
            expect(getTargets({ id: 'S6', symbol: 'eth' })).toEqual([
                {
                    n: 0,
                    address: account.descriptor,
                    amount: '50000000000000000',
                    isAccountTarget: true,
                },
            ]);
        });
    });

    it('builds every account for the demo device, visible and with all its transactions', () => {
        accounts.forEach(({ account, transactions }) => {
            expect(account.deviceState).toBe(DEMO_WALLET_STATIC_SESSION_ID);
            expect(account.visible).toBe(true);
            // Only the account that is ready to receive has no history.
            expect(transactions.length === 0).toBe(account.empty);
            expect(new Set(transactions.map(({ txid }) => txid)).size).toBe(transactions.length);
        });
    });

    it('holds the balances the transactions add up to', () => {
        const balances = Object.fromEntries(
            accounts.map(({ account }) => [
                [
                    account.symbol,
                    `#${account.index + 1}`,
                    ...(account.accountType === 'normal' ? [] : [account.accountType]),
                ].join(' '),
                account.formattedBalance,
            ]),
        );

        expect(balances).toEqual({
            'btc #1': '0.852706',
            'btc #1 legacy': '0.134978',
            'btc #2': '0.074985',
            'btc #3': '0',
            'eth #1': '3.1368356807',
            'eth #2': '0.359937841',
            'base #1': '0.199937841',
            'sol #1': '23.49999',
            'sol #2': '4.2',
            'ada #1': '1249.984005',
            'trx #1': '350',
            'xrp #1': '104.999976',
        });
    });

    it('spreads the wallet over three account numbers, the third of them empty', () => {
        const byIndex = (index: number) =>
            accounts.filter(({ account }) => account.index === index).map(({ account }) => account);

        expect(
            byIndex(0)
                .map(({ symbol, accountType }) => `${symbol}/${accountType}`)
                .toSorted(),
        ).toEqual([
            'ada/normal',
            'base/normal',
            'btc/legacy',
            'btc/normal',
            'eth/normal',
            'sol/normal',
            'trx/normal',
            'xrp/normal',
        ]);
        expect(
            byIndex(1)
                .map(({ symbol }) => symbol)
                .toSorted(),
        ).toEqual(['btc', 'eth', 'sol']);
        expect(byIndex(2).map(({ symbol, empty }) => [symbol, empty])).toEqual([['btc', true]]);
    });

    it('holds USDC on Ethereum, Base and Solana, in the first and the second account number', () => {
        const usdcHolders = accounts
            .filter(({ account }) =>
                account.tokens?.some(({ symbol, balance }) => symbol === 'USDC' && balance !== '0'),
            )
            .map(({ account }) => `${account.symbol} #${account.index + 1}`)
            .toSorted();

        expect(usdcHolders).toEqual(['base #1', 'eth #1', 'eth #2', 'sol #1', 'sol #2']);
    });
});

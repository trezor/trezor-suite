import { testMocks } from '@suite-common/test-utils';
import { mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type FlowFiatLookup,
    type MonthlyFlowEntry,
    calculateMonthlyFlow,
    getMonthStart,
    isMonthLoaded,
    toMonthlyFlowEntry,
} from './monthlyFlowUtils';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');

const NOW = new Date(2026, 5, 15, 12);
const MONTH_START = getMonthStart(NOW);
const THIS_MONTH = new Date(2026, 5, 3).getTime() / 1000;
const LAST_MONTH = new Date(2026, 4, 28).getTime() / 1000;

const RATES: Record<string, number> = { btc: 100_000, eth: 4_000 };

const getFiatValue: FlowFiatLookup = ({ networkSymbol, contractAddress, amount }) => {
    const rate = contractAddress === undefined ? RATES[networkSymbol] : undefined;

    return rate === undefined ? undefined : new BigNumber(amount).times(rate);
};

const mockEntry = (entry: Partial<MonthlyFlowEntry>): MonthlyFlowEntry => ({
    kind: 'sent',
    blockTime: THIS_MONTH,
    isOwnAccountMove: false,
    received: [],
    sent: [],
    fee: undefined,
    ...entry,
});

const flowOf = (entries: MonthlyFlowEntry[]) => {
    const flow = calculateMonthlyFlow({ entries, monthStart: MONTH_START, getFiatValue });

    return { ...flow, fiatIn: flow.fiatIn.toNumber(), fiatOut: flow.fiatOut.toNumber() };
};

describe(getMonthStart.name, () => {
    it('is the first moment of the calendar month', () => {
        expect(new Date(MONTH_START)).toEqual(new Date(2026, 5, 1, 0, 0, 0, 0));
    });
});

describe(calculateMonthlyFlow.name, () => {
    it('adds up what came in and what went out, with fees as money that went out', () => {
        expect(
            flowOf([
                mockEntry({ kind: 'received', received: [{ networkSymbol: BTC, amount: '0.01' }] }),
                mockEntry({
                    sent: [{ networkSymbol: ETH, amount: '0.5' }],
                    fee: { networkSymbol: ETH, amount: '0.001' },
                }),
            ]),
        ).toEqual({
            fiatIn: 1_000,
            fiatOut: 2_004,
            transactionCount: 2,
            hasUnpricedAmounts: false,
        });
    });

    it('leaves out transactions from before the month began', () => {
        expect(
            flowOf([
                mockEntry({ blockTime: LAST_MONTH, sent: [{ networkSymbol: BTC, amount: '1' }] }),
            ]),
        ).toMatchObject({ fiatOut: 0, transactionCount: 0 });
    });

    it('counts a pending transaction as this month', () => {
        expect(
            flowOf([
                mockEntry({ blockTime: undefined, sent: [{ networkSymbol: BTC, amount: '0.1' }] }),
            ]),
        ).toMatchObject({ fiatOut: 10_000, transactionCount: 1 });
    });

    it('leaves out a move between the own accounts, fee included', () => {
        expect(
            flowOf([
                mockEntry({
                    isOwnAccountMove: true,
                    sent: [{ networkSymbol: BTC, amount: '1' }],
                    fee: { networkSymbol: BTC, amount: '0.0001' },
                }),
                mockEntry({
                    kind: 'received',
                    isOwnAccountMove: true,
                    received: [{ networkSymbol: BTC, amount: '1' }],
                }),
            ]),
        ).toEqual({ fiatIn: 0, fiatOut: 0, transactionCount: 0, hasUnpricedAmounts: false });
    });

    it.each(['failed', 'cancelled'] as const)('leaves out a %s transaction', kind => {
        expect(
            flowOf([
                mockEntry({
                    kind,
                    sent: [{ networkSymbol: ETH, amount: '1' }],
                    fee: { networkSymbol: ETH, amount: '0.01' },
                }),
            ]),
        ).toMatchObject({ fiatOut: 0, transactionCount: 0 });
    });

    it('counts only the fee of a swap, which keeps its value inside the account', () => {
        expect(
            flowOf([
                mockEntry({
                    kind: 'swap',
                    received: [{ networkSymbol: BTC, amount: '0.04' }],
                    sent: [{ networkSymbol: ETH, amount: '1' }],
                    fee: { networkSymbol: ETH, amount: '0.002' },
                }),
            ]),
        ).toMatchObject({ fiatIn: 0, fiatOut: 8, transactionCount: 1 });
    });

    it('says so when an amount has no rate, and keeps it out of the figures', () => {
        expect(
            flowOf([
                mockEntry({
                    kind: 'received',
                    received: [
                        { networkSymbol: ETH, contractAddress: '0xtoken', amount: '500' },
                        { networkSymbol: ETH, amount: '1' },
                    ],
                }),
            ]),
        ).toEqual({ fiatIn: 4_000, fiatOut: 0, transactionCount: 1, hasUnpricedAmounts: true });
    });
});

describe(isMonthLoaded.name, () => {
    it('is loaded when the accounts have nothing older left to load', () => {
        expect(isMonthLoaded({ blockTimes: [], isComplete: true, monthStart: MONTH_START })).toBe(
            true,
        );
    });

    it('is loaded when a loaded transaction is older than the month', () => {
        expect(
            isMonthLoaded({
                blockTimes: [undefined, THIS_MONTH, LAST_MONTH],
                isComplete: false,
                monthStart: MONTH_START,
            }),
        ).toBe(true);
    });

    it('is not loaded while every loaded transaction is of this month', () => {
        expect(
            isMonthLoaded({
                blockTimes: [undefined, THIS_MONTH],
                isComplete: false,
                monthStart: MONTH_START,
            }),
        ).toBe(false);
    });
});

describe(toMonthlyFlowEntry.name, () => {
    const account = mockWalletAccount({
        symbol: BTC,
        descriptor: asAccountDescriptor('xpubmain'),
    });
    const savings = mockWalletAccount({
        symbol: BTC,
        index: 1,
        descriptor: asAccountDescriptor('xpubsavings'),
        addresses: {
            change: [],
            used: [],
            unused: [
                {
                    address: 'bc1-savings',
                    path: "m/84'/0'/1'/0/0",
                    transfers: 0,
                    balance: '0',
                    sent: '0',
                    received: '0',
                },
            ],
        },
    });

    it('reads what a sent transaction moved and the fee its sender paid', () => {
        const transaction = testMocks.getWalletTransaction({
            symbol: BTC,
            type: 'sent',
            amount: '50000000',
            fee: '1000',
            targets: [{ n: 0, addresses: ['bc1-stranger'], isAddress: true, amount: '50000000' }],
        });

        expect(toMonthlyFlowEntry({ transaction, account, accounts: [account, savings] })).toEqual({
            kind: 'sent',
            blockTime: transaction.blockTime,
            isOwnAccountMove: false,
            received: [],
            sent: [{ networkSymbol: BTC, amount: '0.5' }],
            fee: { networkSymbol: BTC, amount: '0.00001' },
        });
    });

    it('recognises a send to another of the own accounts as a move', () => {
        const transaction = testMocks.getWalletTransaction({
            symbol: BTC,
            type: 'sent',
            amount: '50000000',
            targets: [{ n: 0, addresses: ['bc1-savings'], isAddress: true, amount: '50000000' }],
        });

        expect(
            toMonthlyFlowEntry({ transaction, account, accounts: [account, savings] }),
        ).toMatchObject({ isOwnAccountMove: true });
    });
});

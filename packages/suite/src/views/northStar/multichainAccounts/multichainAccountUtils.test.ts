import { type MultichainAccountPreferences } from '@suite/settings';
import { type TokenAddress, toTokenAddress } from '@suite-common/tokens';
import { type Account } from '@suite-common/wallet-types';
import { mockAccountToken, mockWalletAccount } from '@suite-common/wallet-types/mocks';
import { asAccountDescriptor } from '@trezor/network-module-suite-common-types';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type AccountHolding,
    type RateLookup,
    buildMultichainAssets,
    calculateMultichainTotals,
    getMultichainAccountId,
    groupMultichainAccounts,
    sortMultichainAssetsByNetwork,
    sortMultichainAssetsByValue,
} from './multichainAccountUtils';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const SOL = asNetworkSymbol('sol');

const DEVICE_STATE = 'state@device:0';
const NETWORK_ORDER: NetworkSymbol[] = [BTC, ETH, SOL];
const USDC = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
const NO_RATE_TOKEN = toTokenAddress('0x0000000000000000000000000000000000000001');

const RATES: Record<string, number> = { btc: 100_000, eth: 4_000, [`eth/${USDC}`]: 1 };
const WEEK_AGO_RATES: Record<string, number> = { btc: 80_000, eth: 5_000, [`eth/${USDC}`]: 1 };

const lookUp =
    (rates: Record<string, number>): RateLookup =>
    (networkSymbol, contractAddress) =>
        rates[
            contractAddress === undefined ? networkSymbol : `${networkSymbol}/${contractAddress}`
        ];

type MockAccountParams = {
    symbol: NetworkSymbol;
    index?: number;
    accountType?: Account['accountType'];
    descriptor: string;
    empty?: boolean;
    visible?: boolean;
};

const mockAccount = ({ symbol, index = 0, accountType = 'normal', ...rest }: MockAccountParams) =>
    mockWalletAccount({
        symbol,
        index,
        accountType,
        deviceState: DEVICE_STATE,
        ...rest,
        descriptor: asAccountDescriptor(rest.descriptor),
    });

const mockHolding = (
    account: Account,
    cryptoBalance: string,
    contractAddress?: TokenAddress,
): AccountHolding => ({
    accountKey: account.key,
    networkSymbol: account.symbol,
    contractAddress,
    cryptoBalance,
    tokenInfo:
        contractAddress === undefined
            ? undefined
            : mockAccountToken({ contract: contractAddress, symbol: 'usdc', name: 'USD Coin' }),
});

type GroupParams = {
    accounts: Account[];
    holdings: AccountHolding[];
    preferences?: Record<string, MultichainAccountPreferences>;
};

const group = ({ accounts, holdings, preferences }: GroupParams) =>
    groupMultichainAccounts({
        deviceState: DEVICE_STATE,
        accounts,
        holdings,
        preferences,
        networkOrder: NETWORK_ORDER,
        getRate: lookUp(RATES),
        getWeekAgoRate: lookUp(WEEK_AGO_RATES),
    });

const taproot = mockAccount({ symbol: BTC, accountType: 'taproot', descriptor: 'btcTaproot0' });
const legacy = mockAccount({ symbol: BTC, accountType: 'legacy', descriptor: 'btcLegacy0' });
const ethereum = mockAccount({ symbol: ETH, descriptor: '0xeth0' });
const secondBitcoin = mockAccount({ symbol: BTC, index: 1, descriptor: 'btcNormal1' });
const secondEthereum = mockAccount({ symbol: ETH, index: 1, descriptor: '0xeth1' });

const accounts = [taproot, legacy, ethereum, secondBitcoin, secondEthereum];
const holdings = [
    mockHolding(taproot, '0.5'),
    mockHolding(legacy, '0.25'),
    mockHolding(ethereum, '2'),
    mockHolding(ethereum, '300', USDC),
    mockHolding(secondBitcoin, '1'),
    mockHolding(secondEthereum, '0'),
    mockHolding(secondEthereum, '50', USDC),
];

describe(groupMultichainAccounts.name, () => {
    it('groups network accounts by account number', () => {
        const [main, second, ...rest] = group({ accounts, holdings });

        expect(rest).toEqual([]);
        expect(main).toMatchObject({
            id: getMultichainAccountId(DEVICE_STATE, 0),
            index: 0,
            number: 1,
            name: 'Main',
            isArchived: false,
        });
        expect(main?.accountKeys).toEqual([taproot.key, legacy.key, ethereum.key]);
        expect(second).toMatchObject({ index: 1, number: 2, name: 'Account 2' });
        expect(second?.accountKeys).toEqual([secondBitcoin.key, secondEthereum.key]);
    });

    it('shows the address types of one network as one row with their sum', () => {
        const [main] = group({ accounts, holdings });
        const bitcoinRows = main?.assets.filter(asset => asset.networkSymbol === BTC);

        expect(bitcoinRows).toHaveLength(1);
        expect(bitcoinRows?.[0]).toMatchObject({
            amount: '0.75',
            // The address type that holds the most comes first.
            accountKeys: [taproot.key, legacy.key],
        });
        expect(bitcoinRows?.[0]?.fiatValue?.toNumber()).toBe(75_000);
    });

    it('leaves out coinjoin accounts and accounts imported without a device', () => {
        const coinjoin = mockAccount({
            symbol: BTC,
            accountType: 'coinjoin',
            descriptor: 'btcCoinjoin0',
        });
        const imported = mockAccount({
            symbol: BTC,
            accountType: 'imported',
            descriptor: 'btcImported0',
        });
        const [main] = group({
            accounts: [taproot, coinjoin, imported],
            holdings: [
                mockHolding(taproot, '0.5'),
                mockHolding(coinjoin, '3'),
                mockHolding(imported, '4'),
            ],
        });

        expect(main?.allAccountKeys).toEqual([taproot.key]);
        expect(main?.assets.map(asset => asset.amount)).toEqual(['0.5']);
    });

    it('leaves out accounts that are not visible', () => {
        const hidden = mockAccount({
            symbol: BTC,
            index: 2,
            descriptor: 'btcNormal2',
            visible: false,
        });

        expect(group({ accounts: [taproot, hidden], holdings: [] })).toHaveLength(1);
    });

    it('lists the user-chosen name, icon and colour, and flags an archived account', () => {
        const id = getMultichainAccountId(DEVICE_STATE, 1);
        const [, second] = group({
            accounts,
            holdings,
            preferences: {
                [id]: {
                    deviceState: DEVICE_STATE,
                    index: 1,
                    name: 'Savings',
                    icon: 'piggyBank',
                    colour: '#123456',
                    isArchived: true,
                },
            },
        });

        expect(second).toMatchObject({
            name: 'Savings',
            icon: 'piggyBank',
            colour: '#123456',
            isArchived: true,
        });
    });

    it('falls back to the default icon when the stored one is unknown', () => {
        const id = getMultichainAccountId(DEVICE_STATE, 0);
        const [main] = group({
            accounts,
            holdings,
            preferences: { [id]: { deviceState: DEVICE_STATE, index: 0, icon: 'rocket' } },
        });

        expect(main?.icon).toBe('wallet');
    });

    it('adds an account the user created although it holds no network yet', () => {
        const id = getMultichainAccountId(DEVICE_STATE, 2);
        const otherWalletId = getMultichainAccountId('other@device:0', 5);
        const grouped = group({
            accounts,
            holdings,
            preferences: {
                [id]: { deviceState: DEVICE_STATE, index: 2, isCreatedByUser: true },
                [otherWalletId]: { deviceState: 'other@device:0', index: 5, isCreatedByUser: true },
            },
        });

        expect(grouped.map(({ index }) => index)).toEqual([0, 1, 2]);
        expect(grouped[2]).toMatchObject({ name: 'Account 3', accountKeys: [], assets: [] });
        expect(grouped[2]?.totals.fiatValue.toNumber()).toBe(0);
    });

    it('keeps a hidden network and a switched-off address type out of the assets and totals', () => {
        const id = getMultichainAccountId(DEVICE_STATE, 0);
        const [main] = group({
            accounts,
            holdings,
            preferences: {
                [id]: {
                    deviceState: DEVICE_STATE,
                    index: 0,
                    hiddenNetworkSymbols: [ETH],
                    disabledAccountTypes: ['legacy'],
                },
            },
        });

        expect(main?.assets.map(asset => [asset.networkSymbol, asset.amount])).toEqual([
            [BTC, '0.5'],
        ]);
        expect(main?.hiddenNetworkSymbols).toEqual([ETH]);
        expect(main?.allAccountKeys).toEqual([taproot.key, legacy.key, ethereum.key]);
        expect(main?.totals.fiatValue.toNumber()).toBe(50_000);
    });

    it('adds the group totals up to the total over every listed asset', () => {
        const grouped = group({ accounts, holdings });
        const sumOfGroupTotals = grouped.reduce(
            (total, { totals }) => total.plus(totals.fiatValue),
            new BigNumber(0),
        );
        const walletTotals = calculateMultichainTotals(grouped.flatMap(({ assets }) => assets));

        // Main: 0.75 BTC + 2 ETH + 300 USDC. Second: 1 BTC + 50 USDC.
        expect(sumOfGroupTotals.toNumber()).toBe(75_000 + 8_000 + 300 + 100_000 + 50);
        expect(walletTotals.fiatValue.eq(sumOfGroupTotals)).toBe(true);
    });
});

describe(buildMultichainAssets.name, () => {
    const build = (
        buildAccounts: Account[],
        buildHoldings: AccountHolding[],
        addedNetworkSymbols: string[] = [],
    ) =>
        buildMultichainAssets({
            multichainAccountId: getMultichainAccountId(DEVICE_STATE, 0),
            accounts: buildAccounts,
            holdings: buildHoldings,
            networkOrder: NETWORK_ORDER,
            addedNetworkSymbols,
            getRate: lookUp(RATES),
            getWeekAgoRate: lookUp(WEEK_AGO_RATES),
        });

    it('orders by value, the most valuable first', () => {
        const solana = mockAccount({ symbol: SOL, descriptor: 'sol0' });
        const assets = build(
            [solana, ethereum, taproot],
            [
                mockHolding(solana, '1000'),
                mockHolding(ethereum, '9000', USDC),
                mockHolding(ethereum, '0.001'),
                mockHolding(taproot, '0.00001'),
            ],
        );

        // 9000 USDC, then 4 worth of ETH, then 1 worth of BTC, then SOL, which has no rate.
        expect(assets.map(asset => [asset.networkSymbol, asset.contractAddress])).toEqual([
            [ETH, USDC],
            [ETH, undefined],
            [BTC, undefined],
            [SOL, undefined],
        ]);
    });

    it('keeps the same token on two networks as two rows', () => {
        const solana = mockAccount({ symbol: SOL, descriptor: 'sol0' });
        const solanaUsdc = toTokenAddress('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
        const assets = build(
            [ethereum, solana],
            [mockHolding(ethereum, '1', USDC), mockHolding(solana, '2', solanaUsdc)],
        );

        expect(assets.map(asset => asset.networkSymbol)).toEqual([ETH, SOL]);
    });

    it('leaves out a network nobody has used, unless the user added it', () => {
        const unused = mockAccount({ symbol: SOL, descriptor: 'sol0', empty: true });
        const unusedHoldings = [mockHolding(taproot, '0.5'), mockHolding(unused, '0')];

        expect(build([taproot, unused], unusedHoldings).map(asset => asset.networkSymbol)).toEqual([
            BTC,
        ]);
        expect(
            build([taproot, unused], unusedHoldings, [SOL]).map(asset => asset.networkSymbol),
        ).toEqual([BTC, SOL]);
    });

    it('ignores holdings of accounts outside the multi-chain account', () => {
        expect(
            build([taproot], [mockHolding(taproot, '1'), mockHolding(ethereum, '2')]),
        ).toHaveLength(1);
    });

    it('gives an asset without a rate its amount only', () => {
        const [, token] = build(
            [ethereum],
            [mockHolding(ethereum, '12.5', NO_RATE_TOKEN), mockHolding(ethereum, '1')],
        );

        expect(token).toMatchObject({ amount: '12.5', fiatValue: undefined });
    });
});

type OrderedAsset = Parameters<typeof sortMultichainAssetsByValue>[0][number] & { id: string };

const mockOrderedAsset = (
    id: string,
    networkSymbol: NetworkSymbol,
    fiatValue: number | undefined,
    tokenSymbol?: string,
): OrderedAsset => ({
    id,
    networkSymbol,
    contractAddress: tokenSymbol === undefined ? undefined : toTokenAddress(`0x${id}`),
    tokenSymbol,
    fiatValue: fiatValue === undefined ? undefined : new BigNumber(fiatValue),
});

const ORDERED_ASSETS = [
    mockOrderedAsset('sol', SOL, 500),
    mockOrderedAsset('eth-zzz', ETH, undefined, 'zzz'),
    mockOrderedAsset('eth-usdc', ETH, 9_000, 'usdc'),
    mockOrderedAsset('eth', ETH, 4),
    mockOrderedAsset('btc', BTC, 4),
    mockOrderedAsset('eth-aaa', ETH, undefined, 'aaa'),
    mockOrderedAsset('unknown', asNetworkSymbol('ltc'), undefined),
];

describe(sortMultichainAssetsByValue.name, () => {
    const sorted = sortMultichainAssetsByValue(ORDERED_ASSETS, NETWORK_ORDER).map(({ id }) => id);

    it('puts the most valuable asset first', () => {
        expect(sorted.slice(0, 2)).toEqual(['eth-usdc', 'sol']);
    });

    it('breaks a tie in value by network order, the same way every time', () => {
        expect(sorted.slice(2, 4)).toEqual(['btc', 'eth']);
        expect(
            sortMultichainAssetsByValue(ORDERED_ASSETS.toReversed(), NETWORK_ORDER).map(
                ({ id }) => id,
            ),
        ).toEqual(sorted);
    });

    it('puts assets without a rate last, in network order with tokens by symbol', () => {
        expect(sorted.slice(4)).toEqual(['eth-aaa', 'eth-zzz', 'unknown']);
    });

    it('leaves the list it was given untouched', () => {
        expect(ORDERED_ASSETS[0]?.id).toBe('sol');
    });
});

describe(sortMultichainAssetsByNetwork.name, () => {
    it('orders by network, with the coin ahead of its tokens, not by value', () => {
        expect(
            sortMultichainAssetsByNetwork(ORDERED_ASSETS, NETWORK_ORDER).map(({ id }) => id),
        ).toEqual(['btc', 'eth', 'eth-aaa', 'eth-usdc', 'eth-zzz', 'sol', 'unknown']);
    });
});

describe(calculateMultichainTotals.name, () => {
    const value = (amount: number) => new BigNumber(amount);

    it('compares today holdings at today and at last week prices', () => {
        const totals = calculateMultichainTotals([
            { fiatValue: value(75_000), weekAgoFiatValue: value(60_000) },
            { fiatValue: value(8_000), weekAgoFiatValue: value(10_000) },
        ]);

        expect(totals.fiatValue.toNumber()).toBe(83_000);
        expect(totals.weekChange?.toNumber()).toBe(13_000);
        expect(totals.weekChangePercent?.toNumber()).toBeCloseTo(13_000 / 70_000);
    });

    it('keeps an asset without a rate out of the total', () => {
        const totals = calculateMultichainTotals([
            { fiatValue: value(100), weekAgoFiatValue: value(50) },
            { fiatValue: undefined, weekAgoFiatValue: undefined },
        ]);

        expect(totals.fiatValue.toNumber()).toBe(100);
        expect(totals.weekChange?.toNumber()).toBe(50);
    });

    it('leaves an asset priced in only one of the two weeks out of the change', () => {
        const totals = calculateMultichainTotals([
            { fiatValue: value(100), weekAgoFiatValue: value(80) },
            { fiatValue: value(500), weekAgoFiatValue: undefined },
        ]);

        expect(totals.fiatValue.toNumber()).toBe(600);
        expect(totals.weekChange?.toNumber()).toBe(20);
        expect(totals.weekChangePercent?.toNumber()).toBe(0.25);
    });

    it('has no change when nothing could be priced a week ago', () => {
        expect(
            calculateMultichainTotals([{ fiatValue: value(100), weekAgoFiatValue: undefined }]),
        ).toMatchObject({ weekChange: undefined, weekChangePercent: undefined });
        expect(calculateMultichainTotals([]).fiatValue.toNumber()).toBe(0);
    });
});

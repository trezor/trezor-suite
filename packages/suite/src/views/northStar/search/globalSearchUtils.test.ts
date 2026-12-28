import { toTokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol, asNetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

import {
    type OwnAddress,
    type SearchAccount,
    type SearchAction,
    type SearchPage,
} from './globalSearchTypes';
import {
    type GetAssetNaming,
    aggregateSearchAssets,
    buildSearchGroups,
    isAddressLikeQuery,
    moveSearchSelection,
    rankSearchAssets,
} from './globalSearchUtils';
import {
    type MultichainAccount,
    type MultichainAccountId,
    type MultichainAsset,
    type MultichainAssetKey,
} from '../multichainAccounts/multichainAccountTypes';
import { calculateMultichainTotals } from '../multichainAccounts/multichainAccountUtils';

const BTC = asNetworkSymbol('btc');
const ETH = asNetworkSymbol('eth');
const SOL = asNetworkSymbol('sol');
const BASE = asNetworkSymbol('base');

const MAIN = 'state@device:0/0' as MultichainAccountId;
const SAVINGS = 'state@device:0/1' as MultichainAccountId;

const USDC_ON_ETHEREUM = toTokenAddress('0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48');
const USDC_ON_BASE = toTokenAddress('0x833589fcd6edb6e08f4c7c32d4f71b54bda02913');
const LIDO = toTokenAddress('0x5a98fcbea516cf06857215779fd812ca3bef1b32');

const NETWORK_NAMES: Partial<Record<NetworkSymbol, string>> = {
    [BTC]: 'Bitcoin',
    [ETH]: 'Ethereum',
    [BASE]: 'Base',
    [SOL]: 'Solana',
};

const getAssetNaming: GetAssetNaming = (networkSymbol, token) => {
    const networkName = NETWORK_NAMES[networkSymbol] ?? networkSymbol;

    return token === undefined
        ? { name: networkName, symbol: networkSymbol.toUpperCase(), networkName }
        : { name: token.name ?? '', symbol: (token.symbol ?? '').toUpperCase(), networkName };
};

type MockAssetParams = {
    multichainAccountId: MultichainAccountId;
    networkSymbol: NetworkSymbol;
    fiatValue: number | undefined;
    token?: { contractAddress: ReturnType<typeof toTokenAddress>; symbol: string; name: string };
};

const mockAsset = ({
    multichainAccountId,
    networkSymbol,
    fiatValue,
    token,
}: MockAssetParams): MultichainAsset => ({
    key: `${multichainAccountId}/${networkSymbol}/${token?.contractAddress ?? ''}` as MultichainAssetKey,
    multichainAccountId,
    networkSymbol,
    contractAddress: token?.contractAddress,
    tokenSymbol: token?.symbol,
    tokenName: token?.name,
    tokenDecimals: token === undefined ? undefined : 6,
    amount: '1',
    accountKeys: [],
    fiatValue: fiatValue === undefined ? undefined : new BigNumber(fiatValue),
    weekAgoFiatValue: undefined,
});

type MockMultichainAccountParams = {
    id: MultichainAccountId;
    index: number;
    name: string;
    assets: MultichainAsset[];
};

const mockMultichainAccount = ({
    id,
    index,
    name,
    assets,
}: MockMultichainAccountParams): MultichainAccount => ({
    id,
    index,
    number: index + 1,
    name,
    icon: 'wallet',
    colour: '#0F6148',
    isArchived: false,
    allAccountKeys: [],
    accountKeys: [],
    networkSymbols: [...new Set(assets.map(asset => asset.networkSymbol))],
    hiddenNetworkSymbols: [],
    disabledAccountTypes: [],
    assets,
    totals: calculateMultichainTotals(assets),
});

const usdc = { symbol: 'usdc', name: 'USD Coin' };

const multichainAccounts = [
    mockMultichainAccount({
        id: MAIN,
        index: 0,
        name: 'Main',
        assets: [
            mockAsset({ multichainAccountId: MAIN, networkSymbol: BTC, fiatValue: 50_000 }),
            mockAsset({ multichainAccountId: MAIN, networkSymbol: ETH, fiatValue: 8_000 }),
            mockAsset({
                multichainAccountId: MAIN,
                networkSymbol: ETH,
                fiatValue: 300,
                token: { contractAddress: USDC_ON_ETHEREUM, ...usdc },
            }),
            mockAsset({
                multichainAccountId: MAIN,
                networkSymbol: BASE,
                fiatValue: 900,
                token: { contractAddress: USDC_ON_BASE, ...usdc },
            }),
            mockAsset({
                multichainAccountId: MAIN,
                networkSymbol: ETH,
                fiatValue: 40,
                token: { contractAddress: LIDO, symbol: 'ldo', name: 'Lido DAO' },
            }),
        ],
    }),
    mockMultichainAccount({
        id: SAVINGS,
        index: 1,
        name: 'Savings',
        assets: [
            mockAsset({ multichainAccountId: SAVINGS, networkSymbol: BTC, fiatValue: 20_000 }),
            mockAsset({
                multichainAccountId: SAVINGS,
                networkSymbol: ETH,
                fiatValue: 200,
                token: { contractAddress: USDC_ON_ETHEREUM, ...usdc },
            }),
        ],
    }),
];

const assets = aggregateSearchAssets({ multichainAccounts, getAssetNaming });

const ownAddresses: OwnAddress[] = [
    { address: 'bc1qmainreceiveaddress0000', multichainAccountId: MAIN, networkSymbol: BTC },
    { address: 'bc1qsavingsreceive11111111', multichainAccountId: SAVINGS, networkSymbol: BTC },
    {
        address: '0xAbCd000000000000000000000000000000001234',
        multichainAccountId: MAIN,
        networkSymbol: ETH,
    },
];

const rank = (query: string) => rankSearchAssets({ assets, ownAddresses, query });

describe(aggregateSearchAssets.name, () => {
    it('gives one entry per asset and network, summed over the accounts that hold it', () => {
        const bitcoin = assets.find(asset => asset.id === 'btc/');

        expect(assets).toHaveLength(5);
        expect(bitcoin?.fiatValue?.toNumber()).toBe(70_000);
        expect(bitcoin?.holders.map(holder => holder.accountName)).toEqual(['Main', 'Savings']);
    });
});

describe(rankSearchAssets.name, () => {
    it('lists USDC on each network separately, with the right number of accounts', () => {
        const results = rank('usd');

        expect(
            results.map(({ asset }) => [asset.networkName, asset.holders.length, asset.symbol]),
        ).toEqual([
            ['Base', 1, 'USDC'],
            ['Ethereum', 2, 'USDC'],
        ]);
    });

    it('puts a name or symbol that starts with the text ahead of one that contains it', () => {
        // USDC starts with the text. Ether only contains it, although it is worth more, and Lido
        // is found last, by the name of its network.
        expect(rank('u').map(({ asset }) => asset.symbol)).toEqual(['USDC', 'USDC', 'ETH', 'LDO']);
    });

    it('orders by value within one step', () => {
        expect(rank('usdc').map(({ asset }) => asset.fiatValue?.toNumber())).toEqual([900, 500]);
    });

    it('matches the network name after names and symbols', () => {
        // Ether starts with the text, the tokens on Ethereum only live on a network that does.
        expect(rank('ethe').map(({ asset }) => asset.id)).toEqual([
            'eth/',
            `eth/${USDC_ON_ETHEREUM}`,
            `eth/${LIDO}`,
        ]);
    });

    it('matches a contract address from four characters, and not from three', () => {
        expect(rank('0x83').map(({ asset }) => asset.id)).toEqual([`base/${USDC_ON_BASE}`]);
        expect(rank('0x8')).toEqual([]);
    });

    it('finds the coin of the account a pasted receive address belongs to', () => {
        const [result, ...rest] = rank('bc1qsavingsreceive11111111');

        expect(rest).toEqual([]);
        expect(result?.asset.id).toBe('btc/');
        expect(result?.holder).toEqual({ multichainAccountId: SAVINGS, accountName: 'Savings' });
    });

    it('matches an address whatever its letter case', () => {
        expect(rank('0xabcd0000')[0]?.holder?.multichainAccountId).toBe(MAIN);
    });

    it('returns at most six assets', () => {
        const manyTokens = Array.from({ length: 9 }, (_, order) =>
            mockAsset({
                multichainAccountId: MAIN,
                networkSymbol: ETH,
                fiatValue: order,
                token: {
                    contractAddress: toTokenAddress(`0x${String(order).repeat(40)}`),
                    symbol: `tkn${order}`,
                    name: `Token ${order}`,
                },
            }),
        );
        const manyAssets = aggregateSearchAssets({
            multichainAccounts: [
                mockMultichainAccount({ id: MAIN, index: 0, name: 'Main', assets: manyTokens }),
            ],
            getAssetNaming,
        });

        expect(
            rankSearchAssets({ assets: manyAssets, ownAddresses: [], query: 'tkn' }),
        ).toHaveLength(6);
    });
});

describe(buildSearchGroups.name, () => {
    const accounts: SearchAccount[] = multichainAccounts.map(account => ({
        multichainAccountId: account.id,
        name: account.name,
        icon: account.icon,
        colour: account.colour,
        fiatValue: account.totals.fiatValue,
    }));
    const pages: SearchPage[] = [
        { routeName: 'suite-index', title: 'Home' },
        { routeName: 'history-index', title: 'History' },
        { routeName: 'settings-index', title: 'Settings' },
        { routeName: 'settings-device', title: 'Device', subtitle: 'Settings · Device' },
    ];
    const actions: SearchAction[] = [
        { action: 'receive', title: 'Receive', subtitle: 'Show an address to get paid' },
        { action: 'new-account', title: 'New account' },
    ];

    const build = (query: string, recentSearches: string[] = []) =>
        buildSearchGroups({
            query,
            assets,
            accounts,
            pages,
            actions,
            ownAddresses,
            recentSearches,
        });

    it('shows recent searches, the five largest assets and the main pages for an empty field', () => {
        const groups = build('', ['usdc', 'main']);

        expect(groups.map(({ id }) => id)).toEqual(['recent', 'assets', 'pages']);
        expect(groups[1]?.results).toHaveLength(5);
        expect(groups[1]?.results[0]).toMatchObject({ kind: 'asset', id: 'asset/btc/' });
        expect(groups[2]?.results.map(result => result.id)).toEqual([
            'page/suite-index',
            'page/history-index',
            'page/settings-index',
        ]);
    });

    it('leaves out empty groups', () => {
        expect(build('').map(({ id }) => id)).toEqual(['assets', 'pages']);
        expect(build('zzzz')).toEqual([]);
    });

    it('orders the groups: assets, accounts, pages and settings, actions', () => {
        // "s" is in Solana-free data: USD Coin, Savings, Settings, History, "Show an address…".
        expect(build('s').map(({ id }) => id)).toEqual(['assets', 'accounts', 'pages', 'actions']);
    });

    it('finds an account by its name and a setting by where it lives', () => {
        expect(build('sav')[0]).toMatchObject({
            id: 'accounts',
            results: [{ kind: 'account', multichainAccountId: SAVINGS }],
        });
        expect(build('settings')[0]?.results.map(result => result.id)).toEqual([
            'page/settings-index',
            'page/settings-device',
        ]);
    });

    it('offers an action by its name', () => {
        expect(build('new acc')).toEqual([
            {
                id: 'actions',
                results: [
                    {
                        kind: 'action',
                        id: 'action/new-account',
                        action: 'new-account',
                        title: 'New account',
                    },
                ],
            },
        ]);
    });
});

describe(isAddressLikeQuery.name, () => {
    it.each([
        '0xa0b8',
        'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
        'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
    ])('treats %s as an address', query => {
        expect(isAddressLikeQuery(query)).toBe(true);
    });

    it.each(['usdc', 'main account', 'bitcoin', ''])('treats "%s" as words', query => {
        expect(isAddressLikeQuery(query)).toBe(false);
    });
});

describe(moveSearchSelection.name, () => {
    it('stops at both ends of the list', () => {
        expect(moveSearchSelection(0, -1, 3)).toBe(0);
        expect(moveSearchSelection(2, 1, 3)).toBe(2);
        expect(moveSearchSelection(1, 1, 3)).toBe(2);
        expect(moveSearchSelection(4, 1, 0)).toBe(0);
    });
});

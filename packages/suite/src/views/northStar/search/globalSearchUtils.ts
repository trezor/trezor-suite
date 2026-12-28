import { type NetworkSymbol } from '@trezor/network-module-types';
import { exhaustive } from '@trezor/type-utils';
import { BigNumber } from '@trezor/utils';

import {
    type OwnAddress,
    type SearchAccount,
    type SearchAction,
    type SearchAsset,
    type SearchGroup,
    type SearchPage,
    type SearchResult,
} from './globalSearchTypes';
import { getOwnAddressIndex } from './ownAddressIndex';
import { type SearchCommand } from './searchCommandTypes';
import { type MultichainAccount } from '../multichainAccounts/multichainAccountTypes';

const ZERO = new BigNumber(0);

export const MAX_ASSET_RESULTS = 6;
export const MAX_ACCOUNT_RESULTS = 4;
export const MAX_PAGE_RESULTS = 6;
export const MAX_TOP_ASSETS = 5;
export const MIN_ADDRESS_QUERY_LENGTH = 4;

const MIN_ADDRESS_LIKE_LENGTH = 20;
const ADDRESS_PREFIXES = ['0x', 'bc1', 'ltc1', 'addr1', 'xpub', 'ypub', 'zpub'];

/**
 * Whether a query reads as an address or a public key rather than as words. Such a query is
 * never kept among the recent searches.
 */
export const isAddressLikeQuery = (query: string) => {
    const text = query.trim();

    if (text === '' || /\s/.test(text)) {
        return false;
    }

    const lowerCased = text.toLowerCase();

    return (
        ADDRESS_PREFIXES.some(prefix => lowerCased.startsWith(prefix)) ||
        (text.length >= MIN_ADDRESS_LIKE_LENGTH && /^[a-z0-9:]+$/i.test(text))
    );
};

type AssetNaming = {
    name: string;
    symbol: string;
    networkName: string;
};

export type GetAssetNaming = (
    networkSymbol: NetworkSymbol,
    token: { name: string | undefined; symbol: string | undefined } | undefined,
) => AssetNaming;

type AggregateSearchAssetsParams = {
    multichainAccounts: readonly MultichainAccount[];
    getAssetNaming: GetAssetNaming;
};

/** One entry per asset and network, with the sum over all accounts that hold it. */
export const aggregateSearchAssets = ({
    multichainAccounts,
    getAssetNaming,
}: AggregateSearchAssetsParams): SearchAsset[] => {
    const assetsById = new Map<string, SearchAsset>();

    multichainAccounts.forEach(account => {
        account.assets.forEach(asset => {
            const id = `${asset.networkSymbol}/${asset.contractAddress ?? ''}`;
            const holder = { multichainAccountId: account.id, accountName: account.name };
            const known = assetsById.get(id);

            if (known === undefined) {
                assetsById.set(id, {
                    id,
                    networkSymbol: asset.networkSymbol,
                    contractAddress: asset.contractAddress,
                    ...getAssetNaming(
                        asset.networkSymbol,
                        asset.contractAddress === undefined
                            ? undefined
                            : { name: asset.tokenName, symbol: asset.tokenSymbol },
                    ),
                    fiatValue: asset.fiatValue,
                    holders: [holder],
                });

                return;
            }

            known.holders.push(holder);

            if (asset.fiatValue !== undefined) {
                known.fiatValue = (known.fiatValue ?? ZERO).plus(asset.fiatValue);
            }
        });
    });

    return [...assetsById.values()];
};

const byValue = (left: BigNumber | undefined, right: BigNumber | undefined) =>
    (right ?? ZERO).comparedTo(left ?? ZERO) ?? 0;

export const getTopSearchAssets = (assets: readonly SearchAsset[]) =>
    assets
        .toSorted((left, right) => byValue(left.fiatValue, right.fiatValue))
        .slice(0, MAX_TOP_ASSETS);

// The steps of a match, best first. Within a step the more valuable asset comes first.
const MATCH_STEPS = {
    startsWith: 0,
    contains: 1,
    networkName: 2,
    address: 3,
} as const;

type RankedAsset = {
    result: Extract<SearchResult, { kind: 'asset' }>;
    step: number;
    fiatValue: BigNumber | undefined;
};

type AssetSearchTexts = {
    name: string;
    symbol: string;
    networkName: string;
    contractAddress: string | undefined;
};

// What an asset is matched by, lower-cased once per asset instead of on every keystroke.
const assetSearchTexts = new WeakMap<SearchAsset, AssetSearchTexts>();

const getAssetSearchTexts = (asset: SearchAsset): AssetSearchTexts => {
    const known = assetSearchTexts.get(asset);

    if (known !== undefined) {
        return known;
    }

    const texts = {
        name: asset.name.toLowerCase(),
        symbol: asset.symbol.toLowerCase(),
        networkName: asset.networkName.toLowerCase(),
        contractAddress: asset.contractAddress?.toLowerCase(),
    };

    assetSearchTexts.set(asset, texts);

    return texts;
};

const getTextMatchStep = (asset: SearchAsset, text: string): number | undefined => {
    const { name, symbol, networkName, contractAddress } = getAssetSearchTexts(asset);

    if (name.startsWith(text) || symbol.startsWith(text)) {
        return MATCH_STEPS.startsWith;
    }

    if (name.includes(text) || symbol.includes(text)) {
        return MATCH_STEPS.contains;
    }

    if (networkName.includes(text)) {
        return MATCH_STEPS.networkName;
    }

    const isContractMatch =
        text.length >= MIN_ADDRESS_QUERY_LENGTH && contractAddress?.includes(text) === true;

    return isContractMatch ? MATCH_STEPS.address : undefined;
};

type RankSearchAssetsParams = {
    assets: readonly SearchAsset[];
    ownAddresses: readonly OwnAddress[];
    query: string;
};

/**
 * Assets that match a query, best match first: the name or symbol starts with the text, then
 * contains it, then the network name does, then a contract address or one of the wallet's own
 * addresses. An own address leads to the coin of the account it belongs to.
 */
export const rankSearchAssets = ({
    assets,
    ownAddresses,
    query,
}: RankSearchAssetsParams): Extract<SearchResult, { kind: 'asset' }>[] => {
    const text = query.trim().toLowerCase();

    if (text === '') {
        return [];
    }

    const ranked: RankedAsset[] = [];
    const matchedIds = new Set<string>();

    assets.forEach(asset => {
        const step = getTextMatchStep(asset, text);

        if (step !== undefined) {
            matchedIds.add(asset.id);
            ranked.push({
                result: { kind: 'asset', id: `asset/${asset.id}`, asset },
                step,
                fiatValue: asset.fiatValue,
            });
        }
    });

    if (text.length >= MIN_ADDRESS_QUERY_LENGTH) {
        const seen = new Set<string>();
        // An address leads to the coin of its network: the first such asset, looked up once.
        const coinByNetwork = new Map<NetworkSymbol, SearchAsset>();

        assets.forEach(asset => {
            if (asset.contractAddress === undefined && !coinByNetwork.has(asset.networkSymbol)) {
                coinByNetwork.set(asset.networkSymbol, asset);
            }
        });

        getOwnAddressIndex(ownAddresses).groups.forEach(
            ({ multichainAccountId, networkSymbol, lowerCasedAddresses }) => {
                const asset = coinByNetwork.get(networkSymbol);
                const id = `asset/${asset?.id}/${multichainAccountId}`;

                // One result per account and network, so the first address that matches is enough.
                if (
                    asset === undefined ||
                    seen.has(id) ||
                    !lowerCasedAddresses.some(address => address.includes(text))
                ) {
                    return;
                }

                const holder = asset.holders.find(
                    candidate => candidate.multichainAccountId === multichainAccountId,
                );

                if (holder === undefined) {
                    return;
                }

                seen.add(id);
                ranked.push({
                    result: { kind: 'asset', id, asset, holder },
                    step: MATCH_STEPS.address,
                    fiatValue: asset.fiatValue,
                });
            },
        );
    }

    return ranked
        .toSorted(
            (left, right) => left.step - right.step || byValue(left.fiatValue, right.fiatValue),
        )
        .slice(0, MAX_ASSET_RESULTS)
        .map(({ result }) => result);
};

type RankByNameParams<Item> = {
    items: readonly Item[];
    query: string;
    getTexts: (item: Item) => readonly string[];
    getValue?: (item: Item) => BigNumber | undefined;
};

type RankedItem<Item> = {
    item: Item;
    step: number;
};

/** Items whose name starts with the text come ahead of those that only contain it. */
const rankByName = <Item>({ items, query, getTexts, getValue }: RankByNameParams<Item>) => {
    const text = query.trim().toLowerCase();

    if (text === '') {
        return [];
    }

    return items
        .flatMap((item): RankedItem<Item>[] => {
            const texts = getTexts(item).map(candidate => candidate.toLowerCase());

            if (texts.some(candidate => candidate.startsWith(text))) {
                return [{ item, step: MATCH_STEPS.startsWith }];
            }

            return texts.some(candidate => candidate.includes(text))
                ? [{ item, step: MATCH_STEPS.contains }]
                : [];
        })
        .toSorted(
            (left, right) =>
                left.step - right.step || byValue(getValue?.(left.item), getValue?.(right.item)),
        )
        .map(({ item }) => item);
};

type BuildSearchGroupsParams = {
    query: string;
    assets: readonly SearchAsset[];
    accounts: readonly SearchAccount[];
    pages: readonly SearchPage[];
    actions: readonly SearchAction[];
    ownAddresses: readonly OwnAddress[];
    recentSearches: readonly string[];
    /** What the query asks Suite to do, when it reads as a command or as an address. */
    commands?: readonly SearchCommand[];
    /** Example commands for the empty field. */
    hints?: readonly string[];
};

const toPageResult = (page: SearchPage): SearchResult => ({
    kind: 'page',
    id:
        page.anchor === undefined
            ? `page/${page.routeName}`
            : `page/${page.routeName}/${page.anchor}`,
    ...page,
});

const getCommandId = (command: SearchCommand) => {
    switch (command.type) {
        case 'send-to-address':
            return `send-to-address/${command.networkSymbol}`;
        case 'receive':
            return [
                'receive',
                command.asset?.networkSymbol,
                command.asset?.contractAddress,
                command.account?.multichainAccountId,
            ].join('/');
        case 'send':
        case 'move':
            return [command.type, command.asset.networkSymbol, command.asset.contractAddress].join(
                '/',
            );
        default:
            return exhaustive(command);
    }
};

const toCommandResult = (command: SearchCommand): SearchResult => ({
    kind: 'command',
    id: `command/${getCommandId(command)}`,
    command,
});

/**
 * What the search shows. With an empty field: recent searches, the largest assets, the main
 * pages and a few example commands. While typing: assets, accounts, pages and settings, then actions. Empty groups are left
 * out.
 */
export const buildSearchGroups = ({
    query,
    assets,
    accounts,
    pages,
    actions,
    ownAddresses,
    recentSearches,
    commands = [],
    hints = [],
}: BuildSearchGroupsParams): SearchGroup[] => {
    const groups: SearchGroup[] =
        query.trim() === ''
            ? [
                  {
                      id: 'recent',
                      results: recentSearches.map(recent => ({
                          kind: 'recent',
                          id: `recent/${recent}`,
                          query: recent,
                      })),
                  },
                  {
                      id: 'assets',
                      results: getTopSearchAssets(assets).map(asset => ({
                          kind: 'asset',
                          id: `asset/${asset.id}`,
                          asset,
                      })),
                  },
                  {
                      id: 'pages',
                      // Settings tabs carry a subtitle; the main pages do not.
                      results: pages.filter(page => page.subtitle === undefined).map(toPageResult),
                  },
                  {
                      id: 'hints',
                      results: hints.map(hint => ({
                          kind: 'hint',
                          id: `hint/${hint}`,
                          query: hint,
                      })),
                  },
              ]
            : [
                  { id: 'assets', results: rankSearchAssets({ assets, ownAddresses, query }) },
                  {
                      id: 'accounts',
                      results: rankByName({
                          items: accounts,
                          query,
                          getTexts: account => [account.name],
                          getValue: account => account.fiatValue,
                      })
                          .slice(0, MAX_ACCOUNT_RESULTS)
                          .map(account => ({
                              kind: 'account',
                              id: `account/${account.multichainAccountId}`,
                              ...account,
                          })),
                  },
                  {
                      id: 'pages',
                      results: rankByName({
                          items: pages,
                          query,
                          getTexts: page => [page.title, page.subtitle ?? ''],
                      })
                          .slice(0, MAX_PAGE_RESULTS)
                          .map(toPageResult),
                  },
                  {
                      id: 'actions',
                      // A command is what the user typed, so it comes ahead of the fixed actions.
                      results: [
                          ...commands.map(toCommandResult),
                          ...rankByName({
                              items: actions,
                              query,
                              getTexts: action => [action.title, action.subtitle ?? ''],
                          }).map((action): SearchResult => ({
                              kind: 'action',
                              id: `action/${action.action}`,
                              ...action,
                          })),
                      ],
                  },
              ];

    return groups.filter(({ results }) => results.length > 0);
};

/** Moves the selection by one result, stopping at either end of the list. */
export const moveSearchSelection = (current: number, step: 1 | -1, resultCount: number) =>
    resultCount === 0 ? 0 : Math.min(Math.max(0, current + step), resultCount - 1);

import { type MultichainAccountPreferences } from '@suite/settings';
import { type TokenAddress } from '@suite-common/tokens';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { type TokenInfo } from '@trezor/blockchain-link-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber, isArrayMember } from '@trezor/utils';

import {
    MULTICHAIN_ACCOUNT_COLOURS,
    MULTICHAIN_ACCOUNT_ICONS,
    type MultichainAccount,
    type MultichainAccountIcon,
    type MultichainAccountId,
    type MultichainAsset,
    type MultichainAssetKey,
    type MultichainTotals,
} from './multichainAccountTypes';

const ZERO = new BigNumber(0);

const KEY_SEPARATOR = '/';

export const getMultichainAccountId = (deviceState: string, index: number) =>
    `${deviceState}${KEY_SEPARATOR}${index}` as MultichainAccountId;

type GetMultichainAssetKeyParams = {
    multichainAccountId: MultichainAccountId;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
};

export const getMultichainAssetKey = ({
    multichainAccountId,
    networkSymbol,
    contractAddress,
}: GetMultichainAssetKeyParams) =>
    [multichainAccountId, networkSymbol, contractAddress ?? ''].join(
        KEY_SEPARATOR,
    ) as MultichainAssetKey;

/** Coinjoin accounts and accounts imported without a device never join a multi-chain account. */
export const isMultichainEligible = (account: Account) =>
    account.visible &&
    account.accountType !== 'coinjoin' &&
    account.accountType !== 'imported' &&
    account.backendType !== 'coinjoin' &&
    account.imported !== true;

export const getDefaultMultichainAccountName = (index: number) =>
    index === 0 ? 'Main' : `Account ${index + 1}`;

export const getDefaultMultichainAccountIcon = (index: number): MultichainAccountIcon =>
    MULTICHAIN_ACCOUNT_ICONS[index % MULTICHAIN_ACCOUNT_ICONS.length] ?? 'wallet';

export const getDefaultMultichainAccountColour = (index: number): string =>
    MULTICHAIN_ACCOUNT_COLOURS[index % MULTICHAIN_ACCOUNT_COLOURS.length] ?? '#0F6148';

export type AccountHolding = {
    accountKey: AccountKey;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
    cryptoBalance: string;
    tokenInfo: TokenInfo | undefined;
};

export type RateLookup = (
    networkSymbol: NetworkSymbol,
    contractAddress: TokenAddress | undefined,
) => number | undefined;

type BuildMultichainAssetsParams = {
    multichainAccountId: MultichainAccountId;
    accounts: readonly Account[];
    /** Holdings of those accounts that Suite's token rules let through. */
    holdings: readonly AccountHolding[];
    networkOrder: readonly NetworkSymbol[];
    addedNetworkSymbols: readonly string[];
    getRate: RateLookup;
    getWeekAgoRate: RateLookup;
};

const toFiat = (amount: BigNumber, rate: number | undefined) =>
    rate === undefined || rate === 0 ? undefined : amount.times(rate);

type AssetOrderFields = Pick<
    MultichainAsset,
    'networkSymbol' | 'contractAddress' | 'tokenSymbol' | 'fiatValue'
>;

const compareByNetwork = (networkOrder: readonly NetworkSymbol[]) => {
    // Looked up once per sort: the comparator runs for every pair of a long asset list.
    const rankByNetwork = new Map(networkOrder.map((networkSymbol, rank) => [networkSymbol, rank]));
    const getNetworkRank = (networkSymbol: NetworkSymbol) =>
        rankByNetwork.get(networkSymbol) ?? networkOrder.length;

    return (left: AssetOrderFields, right: AssetOrderFields) => {
        const byNetwork = getNetworkRank(left.networkSymbol) - getNetworkRank(right.networkSymbol);

        if (byNetwork !== 0) {
            return byNetwork;
        }

        const isLeftCoin = left.contractAddress === undefined;
        const isRightCoin = right.contractAddress === undefined;

        if (isLeftCoin !== isRightCoin) {
            return isLeftCoin ? -1 : 1;
        }

        return (left.tokenSymbol ?? '').localeCompare(right.tokenSymbol ?? '');
    };
};

/** Suite's network order, with the coin ahead of its tokens and the tokens by symbol. */
export const sortMultichainAssetsByNetwork = <T extends AssetOrderFields>(
    assets: readonly T[],
    networkOrder: readonly NetworkSymbol[],
): T[] => assets.toSorted(compareByNetwork(networkOrder));

/**
 * The most valuable asset first. An asset Suite cannot price has no place in that order, so those
 * follow in network order; so do assets of equal value.
 */
export const sortMultichainAssetsByValue = <T extends AssetOrderFields>(
    assets: readonly T[],
    networkOrder: readonly NetworkSymbol[],
): T[] => {
    const byNetwork = compareByNetwork(networkOrder);

    return assets.toSorted((left, right) => {
        if (left.fiatValue === undefined || right.fiatValue === undefined) {
            if (left.fiatValue !== undefined) return -1;
            if (right.fiatValue !== undefined) return 1;

            return byNetwork(left, right);
        }

        return right.fiatValue.comparedTo(left.fiatValue) || byNetwork(left, right);
    });
};

/**
 * One row per asset per network, the most valuable first. Account types of one network (Taproot,
 * Legacy…) are added up into a single row.
 */
export const buildMultichainAssets = ({
    multichainAccountId,
    accounts,
    holdings,
    networkOrder,
    addedNetworkSymbols,
    getRate,
    getWeekAgoRate,
}: BuildMultichainAssetsParams): MultichainAsset[] => {
    const accountsByKey = new Map(accounts.map(account => [account.key, account]));
    const usedNetworkSymbols = new Set(
        accounts.filter(account => !account.empty).map(account => account.symbol),
    );
    const rows = new Map<MultichainAssetKey, AccountHolding[]>();

    holdings.forEach(holding => {
        const account = accountsByKey.get(holding.accountKey);

        if (account === undefined) {
            return;
        }

        // A network nobody has used yet is noise, unless the user asked for it.
        const isNetworkListed =
            usedNetworkSymbols.has(holding.networkSymbol) ||
            addedNetworkSymbols.includes(holding.networkSymbol);

        if (!isNetworkListed) {
            return;
        }

        const key = getMultichainAssetKey({
            multichainAccountId,
            networkSymbol: holding.networkSymbol,
            contractAddress: holding.contractAddress,
        });
        const held = rows.get(key);

        if (held === undefined) {
            rows.set(key, [holding]);
        } else {
            held.push(holding);
        }
    });

    const assets = [...rows].flatMap(([key, held]): MultichainAsset[] => {
        const [first] = held;

        if (first === undefined) {
            return [];
        }

        const { networkSymbol, contractAddress, tokenInfo } = first;
        const amount = held.reduce(
            (total, { cryptoBalance }) => total.plus(new BigNumber(cryptoBalance || '0')),
            ZERO,
        );
        const byBalance = held.toSorted(
            (left, right) =>
                new BigNumber(right.cryptoBalance || '0').comparedTo(
                    new BigNumber(left.cryptoBalance || '0'),
                ) ?? 0,
        );

        return [
            {
                key,
                multichainAccountId,
                networkSymbol,
                contractAddress,
                tokenSymbol: tokenInfo?.symbol,
                tokenName: tokenInfo?.name,
                tokenDecimals: tokenInfo?.decimals,
                amount: amount.toFixed(),
                accountKeys: byBalance.map(({ accountKey }) => accountKey),
                fiatValue: toFiat(amount, getRate(networkSymbol, contractAddress)),
                weekAgoFiatValue: toFiat(amount, getWeekAgoRate(networkSymbol, contractAddress)),
            },
        ];
    });

    return sortMultichainAssetsByValue(assets, networkOrder);
};

type PricedAsset = Pick<MultichainAsset, 'fiatValue' | 'weekAgoFiatValue'>;

/**
 * The 7-day change compares today's holdings at today's and at last week's prices, so deposits
 * and withdrawals never read as a gain or a loss.
 */
export const calculateMultichainTotals = (assets: readonly PricedAsset[]): MultichainTotals => {
    const fiatValue = assets.reduce((total, asset) => total.plus(asset.fiatValue ?? ZERO), ZERO);

    // An asset priced in only one of the two weeks would show a change it never made.
    const comparable = assets.filter(
        asset => asset.fiatValue !== undefined && asset.weekAgoFiatValue !== undefined,
    );
    const weekAgoFiatValue = comparable.reduce(
        (total, asset) => total.plus(asset.weekAgoFiatValue ?? ZERO),
        ZERO,
    );

    if (weekAgoFiatValue.isZero()) {
        return { fiatValue, weekChange: undefined, weekChangePercent: undefined };
    }

    const weekChange = comparable
        .reduce((total, asset) => total.plus(asset.fiatValue ?? ZERO), ZERO)
        .minus(weekAgoFiatValue);

    return { fiatValue, weekChange, weekChangePercent: weekChange.div(weekAgoFiatValue) };
};

type GroupMultichainAccountsParams = {
    deviceState: string | undefined;
    accounts: readonly Account[];
    holdings: readonly AccountHolding[];
    preferences: Record<string, MultichainAccountPreferences> | undefined;
    networkOrder: readonly NetworkSymbol[];
    getRate: RateLookup;
    getWeekAgoRate: RateLookup;
};

const toIcon = (icon: string | undefined, index: number): MultichainAccountIcon =>
    icon !== undefined && isArrayMember(icon, MULTICHAIN_ACCOUNT_ICONS)
        ? icon
        : getDefaultMultichainAccountIcon(index);

/**
 * Groups the wallet's network accounts by account number: everything at index 0 is the first
 * multi-chain account, index 1 the second, and so on. Archived accounts are returned too, flagged.
 */
export const groupMultichainAccounts = ({
    deviceState,
    accounts,
    holdings,
    preferences,
    networkOrder,
    getRate,
    getWeekAgoRate,
}: GroupMultichainAccountsParams): MultichainAccount[] => {
    const accountsByIndex = new Map<number, Account[]>();

    accounts.filter(isMultichainEligible).forEach(account => {
        const group = accountsByIndex.get(account.index);

        if (group === undefined) {
            accountsByIndex.set(account.index, [account]);
        } else {
            group.push(account);
        }
    });

    // An account the user created holds no network yet, so only its preferences know about it.
    Object.values(preferences ?? {}).forEach(preference => {
        const isOfThisWallet = preference.deviceState === deviceState;

        if (
            isOfThisWallet &&
            preference.isCreatedByUser &&
            !accountsByIndex.has(preference.index)
        ) {
            accountsByIndex.set(preference.index, []);
        }
    });

    // Each holding is handed to the one account number it belongs to, in a single pass. Without
    // this every account number would walk the holdings of the whole wallet.
    const indexByAccountKey = new Map(
        [...accountsByIndex].flatMap(([index, group]) =>
            group.map(account => [account.key, index] as const),
        ),
    );
    const holdingsByIndex = new Map<number, AccountHolding[]>();

    holdings.forEach(holding => {
        const index = indexByAccountKey.get(holding.accountKey);

        if (index === undefined) {
            return;
        }

        const held = holdingsByIndex.get(index);

        if (held === undefined) {
            holdingsByIndex.set(index, [holding]);
        } else {
            held.push(holding);
        }
    });

    return [...accountsByIndex]
        .toSorted(([left], [right]) => left - right)
        .map(([index, allAccounts]): MultichainAccount => {
            const id = getMultichainAccountId(deviceState ?? '', index);
            const preference = preferences?.[id];
            const hiddenNetworkSymbols = preference?.hiddenNetworkSymbols ?? [];
            const disabledAccountTypes = preference?.disabledAccountTypes ?? [];
            const countedAccounts = allAccounts.filter(
                account =>
                    !hiddenNetworkSymbols.includes(account.symbol) &&
                    !(
                        account.networkType === 'bitcoin' &&
                        disabledAccountTypes.includes(account.accountType)
                    ),
            );
            const assets = buildMultichainAssets({
                multichainAccountId: id,
                accounts: countedAccounts,
                holdings: holdingsByIndex.get(index) ?? [],
                networkOrder,
                addedNetworkSymbols: preference?.addedNetworkSymbols ?? [],
                getRate,
                getWeekAgoRate,
            });
            const allNetworkSymbols = [...new Set(allAccounts.map(account => account.symbol))];

            return {
                id,
                index,
                number: index + 1,
                name: preference?.name ?? getDefaultMultichainAccountName(index),
                icon: toIcon(preference?.icon, index),
                colour: preference?.colour ?? getDefaultMultichainAccountColour(index),
                isArchived: preference?.isArchived === true,
                allAccountKeys: allAccounts.map(account => account.key),
                accountKeys: countedAccounts.map(account => account.key),
                networkSymbols: [...new Set(assets.map(asset => asset.networkSymbol))],
                hiddenNetworkSymbols: allNetworkSymbols.filter(networkSymbol =>
                    hiddenNetworkSymbols.includes(networkSymbol),
                ),
                disabledAccountTypes,
                assets,
                totals: calculateMultichainTotals(assets),
            };
        });
};

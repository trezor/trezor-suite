import { type TokenAddress } from '@suite-common/tokens';
import { type AccountKey } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { type Branded } from '@trezor/type-utils';
import { type BigNumber } from '@trezor/utils';

export type MultichainAccountId = string & Branded<'MultichainAccountId'>;

export type MultichainAssetKey = string & Branded<'MultichainAssetKey'>;

/** One asset on one network inside one multi-chain account, summed over its account types. */
export type MultichainAsset = {
    key: MultichainAssetKey;
    multichainAccountId: MultichainAccountId;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
    tokenSymbol: string | undefined;
    tokenName: string | undefined;
    tokenDecimals: number | undefined;
    amount: string;
    /** Network accounts that hold this asset, largest balance first. */
    accountKeys: AccountKey[];
    /** Undefined when Suite has no rate: such an asset stays out of every total. */
    fiatValue: BigNumber | undefined;
    weekAgoFiatValue: BigNumber | undefined;
};

/** How an account page lists its assets. */
export type MultichainAssetSort = 'value' | 'network';

export type MultichainTotals = {
    fiatValue: BigNumber;
    /** Undefined when nothing could be priced a week ago. */
    weekChange: BigNumber | undefined;
    weekChangePercent: BigNumber | undefined;
};

export type MultichainAccount = {
    id: MultichainAccountId;
    index: number;
    /** What the user sees: index + 1. */
    number: number;
    name: string;
    icon: MultichainAccountIcon;
    colour: string;
    isArchived: boolean;
    /** Every visible network account of this index, hidden networks and types included. */
    allAccountKeys: AccountKey[];
    /** Network accounts that count towards the asset list and the totals. */
    accountKeys: AccountKey[];
    networkSymbols: NetworkSymbol[];
    hiddenNetworkSymbols: NetworkSymbol[];
    disabledAccountTypes: string[];
    assets: MultichainAsset[];
    totals: MultichainTotals;
};

export const MULTICHAIN_ACCOUNT_ICONS = [
    'wallet',
    'piggyBank',
    'chartLine',
    'briefcase',
    'house',
    'gift',
    'star',
    'lock',
] as const;

export type MultichainAccountIcon = (typeof MULTICHAIN_ACCOUNT_ICONS)[number];

// Tiles carry a white icon, so every colour has to hold enough contrast against white in both
// themes. The theme has no such categorical set, hence the fixed list.
export const MULTICHAIN_ACCOUNT_COLOURS = [
    '#0F6148',
    '#2A6FDB',
    '#8247E5',
    '#C2410C',
    '#B4236A',
    '#0E7490',
    '#4D7C0F',
    '#52525B',
] as const;

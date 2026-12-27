import { type TokenAddress } from '@suite-common/tokens';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { BigNumber } from '@trezor/utils';

const ZERO = new BigNumber(0);

/** Anything smaller is too thin to tell apart in the bar, so it goes into "Other". */
export const MIN_SEGMENT_SHARE = 0.03;
/** The bar has five colours, and the legend five lines. */
export const MAX_SEGMENTS = 5;
export const CONCENTRATION_SHARE = 0.7;
export const STABLECOIN_SHARE = 0.5;
const MAX_OBSERVATIONS = 2;
const MIN_PRICED_ASSETS = 2;

// A symbol heuristic, not a list of contracts: a token that merely calls itself USDC counts too.
// Suite's token rules have already left unrecognised tokens out of the account's assets.
const STABLECOIN_SYMBOLS: readonly string[] = ['USDC', 'USDT', 'DAI'];

export type AllocationAsset = {
    key: string;
    networkSymbol: NetworkSymbol;
    contractAddress: TokenAddress | undefined;
    /** As the user reads it, such as BTC or USDC. */
    symbol: string;
    /** Undefined when Suite has no rate for the asset. */
    fiatValue: BigNumber | undefined;
};

export type AllocationSegment =
    | {
          kind: 'asset';
          key: string;
          networkSymbol: NetworkSymbol;
          contractAddress: TokenAddress | undefined;
          /** Between 0 and 1. */
          share: number;
          /** A token always names its network; a coin does when its symbol is on two networks. */
          isNetworkShown: boolean;
      }
    | { kind: 'other'; key: 'other'; share: number };

export type AllocationObservation =
    | {
          kind: 'concentration';
          networkSymbol: NetworkSymbol;
          contractAddress: TokenAddress | undefined;
          percent: number;
      }
    | { kind: 'stablecoins'; percent: number }
    | { kind: 'unpriced'; count: number };

export type AccountAllocation = {
    segments: AllocationSegment[];
    observations: AllocationObservation[];
};

const toPercent = (share: number) => Math.round(share * 100);

/**
 * How an account's value is spread over its assets, largest first, with what is too small to
 * show merged into "Other". Observations only describe the numbers; they never advise. Returns
 * nothing for an account with fewer than two priced assets, where there is no spread to show.
 */
export const getAccountAllocation = (
    assets: readonly AllocationAsset[],
): AccountAllocation | undefined => {
    const priced = assets.flatMap(asset =>
        !asset.fiatValue?.gt(0) ? [] : [{ asset, fiatValue: asset.fiatValue }],
    );
    const total = priced.reduce((sum, { fiatValue }) => sum.plus(fiatValue), ZERO);

    if (priced.length < MIN_PRICED_ASSETS || total.isZero()) {
        return undefined;
    }

    const shares = priced
        .map(({ asset, fiatValue }) => ({ asset, share: fiatValue.div(total).toNumber() }))
        .toSorted((left, right) => right.share - left.share);

    const large = shares.filter(({ share }) => share >= MIN_SEGMENT_SHARE);
    // When something is left over, the last colour belongs to "Other".
    const isOtherNeeded = large.length < shares.length || large.length > MAX_SEGMENTS;
    const named = large.slice(0, isOtherNeeded ? MAX_SEGMENTS - 1 : MAX_SEGMENTS);
    const namedShare = named.reduce((sum, { share }) => sum + share, 0);

    const symbolNetworks = new Map<string, Set<NetworkSymbol>>();

    assets.forEach(({ symbol, networkSymbol }) => {
        const networks = symbolNetworks.get(symbol) ?? new Set<NetworkSymbol>();

        networks.add(networkSymbol);
        symbolNetworks.set(symbol, networks);
    });

    const segments: AllocationSegment[] = named.map(({ asset, share }) => ({
        kind: 'asset',
        key: asset.key,
        networkSymbol: asset.networkSymbol,
        contractAddress: asset.contractAddress,
        share,
        isNetworkShown:
            asset.contractAddress !== undefined ||
            (symbolNetworks.get(asset.symbol)?.size ?? 0) > 1,
    }));

    if (named.length < shares.length) {
        segments.push({ kind: 'other', key: 'other', share: Math.max(0, 1 - namedShare) });
    }

    const [largest] = shares;
    const stablecoinShare = shares
        .filter(({ asset }) => STABLECOIN_SYMBOLS.includes(asset.symbol.toUpperCase()))
        .reduce((sum, { share }) => sum + share, 0);
    const unpricedCount = assets.filter(asset => asset.fiatValue === undefined).length;

    const observations: AllocationObservation[] = [];

    if (largest !== undefined && largest.share >= CONCENTRATION_SHARE) {
        observations.push({
            kind: 'concentration',
            networkSymbol: largest.asset.networkSymbol,
            contractAddress: largest.asset.contractAddress,
            percent: toPercent(largest.share),
        });
    }

    if (stablecoinShare >= STABLECOIN_SHARE) {
        observations.push({ kind: 'stablecoins', percent: toPercent(stablecoinShare) });
    }

    if (unpricedCount > 0) {
        observations.push({ kind: 'unpriced', count: unpricedCount });
    }

    return { segments, observations: observations.slice(0, MAX_OBSERVATIONS) };
};

export const formatAllocationPercent = (share: number) => {
    const percent = toPercent(share);

    // A sliver that rounds to nothing still exists, so it is not printed as 0%.
    return percent === 0 && share > 0 ? '<1%' : `${percent}%`;
};

/* eslint-disable no-console */
import { blockfrostUtils } from '@trezor/blockchain-link-utils';
import { type Result, err, ok } from '@trezor/type-utils';

import { coinGeckoApi, getCoinGeckoHeaders } from './api';
import type { StellarAddressError } from './sorobanContracts';
import { createStellarAddressResolver, getStellarHomeDomain } from './stellar';
import { AdvancedTokenStructure, TokenStructureType } from '../../src/tokenDefinitionsTypes';
import { type CoinData, coinListSchema } from '../schemas';

const fetchCoinList = coinGeckoApi('/coins/list', {
    method: 'GET',
    schema: coinListSchema,
    params: { include_platform: true },
});

/**
 * Why a coin has no contract address on a platform.
 *
 * Everything but `LOOKUP_FAILED` is an answer, and the token is left out of the definitions on
 * purpose. `LOOKUP_FAILED` means the build never found out, which has to fail the run: a token
 * dropped because an API was rate limited is indistinguishable, in the published file, from a
 * token that does not exist.
 */
type ContractAddressError = { type: 'NOT_ON_PLATFORM' } | StellarAddressError;

/** Resolves one address CoinGecko lists on a platform to its definitions key. */
type AddressResolver = (address: string) => Result<string, ContractAddressError>;

const keyAsListed: AddressResolver = address => ok(address);

// Assets minted under one Cardano policy share its id, which is what the definitions key them by.
const keyCardanoAsset: AddressResolver = address =>
    ok(blockfrostUtils.parseAsset(address).policyId);

const createAddressResolver = (
    addresses: string[],
    assetPlatformId: string,
): Promise<AddressResolver> | AddressResolver => {
    switch (assetPlatformId) {
        case 'cardano':
            return keyCardanoAsset;
        case 'stellar':
            return createStellarAddressResolver(addresses);
        default:
            return keyAsListed;
    }
};

/**
 * Prepare keying every coin of one platform by its contract address. Whatever the platform cannot
 * key one coin at a time, such as Stellar's contracts, is resolved here, up front.
 */
export const createContractAddressResolver = async (
    allCoins: CoinData[],
    assetPlatformId: string,
) => {
    const addresses = allCoins
        .map(({ platforms }) => platforms[assetPlatformId])
        .filter((address): address is string => !!address);
    const resolveAddress = await createAddressResolver(addresses, assetPlatformId);

    return (platforms: CoinData['platforms']): Result<string, ContractAddressError> => {
        const address = platforms[assetPlatformId];

        return address ? resolveAddress(address) : err({ type: 'NOT_ON_PLATFORM' });
    };
};

export const fetchAllCoins = async (): Promise<CoinData[]> => {
    const coins = await fetchCoinList({ headers: getCoinGeckoHeaders() });

    console.log('Number of coin records fetched (ALL):', coins.length);

    return coins;
};

/**
 * A token left out because a lookup failed, rather than because the answer said to leave it out.
 * Collected instead of thrown, so one run reports every asset it could not resolve at once.
 */
export type FailedLookup = {
    coinId: string;
    reason: string;
};

/**
 * An enrichment that could not be checked, as opposed to one that is verifiably absent. It only
 * leaves a field out of an otherwise complete record, so it is reported rather than fatal.
 */
export type UncheckedEnrichment = {
    contractAddress: string;
    reason: string;
};

export type BuildCoinDataForPlatformResult = {
    /**
     * A Set for the simple structure rather than SimpleTokenStructure (string[]), so the caller
     * can merge extra addresses with `has`/`add` instead of a linear scan over tens of thousands
     * of contracts. Convert with `Array.from` before writing the definition files.
     */
    data: AdvancedTokenStructure | Set<string>;
    failedLookups: FailedLookup[];
    uncheckedEnrichments: UncheckedEnrichment[];
};

export const buildCoinDataForPlatform = async (
    allCoins: CoinData[],
    assetPlatformId: string,
    structure: TokenStructureType,
): Promise<BuildCoinDataForPlatformResult> => {
    const failedLookups: FailedLookup[] = [];
    const uncheckedEnrichments: UncheckedEnrichment[] = [];

    const getCoinContractAddress = await createContractAddressResolver(allCoins, assetPlatformId);

    const resolveContractAddress = ({ id, platforms }: CoinData) => {
        const result = getCoinContractAddress(platforms);

        if (!result.success) {
            if (result.error.type === 'LOOKUP_FAILED') {
                failedLookups.push({ coinId: id, reason: result.error.reason });
            }

            return undefined;
        }

        return result.payload;
    };

    if (structure === TokenStructureType.ADVANCED) {
        const result: AdvancedTokenStructure = {};

        for (const coin of allCoins) {
            const contractAddress = resolveContractAddress(coin);
            if (!contractAddress) continue;

            result[contractAddress] = { symbol: coin.symbol, name: coin.name };

            if (assetPlatformId === 'stellar') {
                const homeDomain = await getStellarHomeDomain(contractAddress);
                if (homeDomain.success) {
                    result[contractAddress].home_domain = homeDomain.payload;
                } else if (homeDomain.error.type === 'NOT_VERIFIABLE') {
                    uncheckedEnrichments.push({
                        contractAddress,
                        reason: homeDomain.error.reason,
                    });
                }
            }
        }

        return { data: result, failedLookups, uncheckedEnrichments };
    }

    const contractAddresses = new Set<string>();

    for (const coin of allCoins) {
        const contractAddress = resolveContractAddress(coin);
        if (!contractAddress) continue;

        contractAddresses.add(contractAddress);
    }

    return { data: contractAddresses, failedLookups, uncheckedEnrichments };
};

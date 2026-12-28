import { isCodesignBuild } from '@trezor/env-utils';
import { hasProp } from '@trezor/utils';

import {
    TOKEN_DEFINITIONS_PREFIX_URL,
    TOKEN_DEFINITIONS_SUFFIX_URL,
} from './tokenDefinitionsConstants';
import { type RankedTokenStructure } from './tokenDefinitionsTypes';

const isRankedToken = (token: unknown): token is RankedTokenStructure[number] =>
    hasProp(token, 'assetPlatformId') &&
    typeof token.assetPlatformId === 'string' &&
    hasProp(token, 'address') &&
    typeof token.address === 'string' &&
    hasProp(token, 'symbol') &&
    typeof token.symbol === 'string' &&
    hasProp(token, 'name') &&
    typeof token.name === 'string' &&
    hasProp(token, 'marketCap') &&
    typeof token.marketCap === 'number' &&
    Number.isFinite(token.marketCap) &&
    token.marketCap >= 0;

type FetchRankedTokenDefinitionsParams = { signal?: AbortSignal };

/** Fetches the wallet-independent catalogue in its published market-cap order. */
export const fetchRankedTokenDefinitions = async ({
    signal,
}: FetchRankedTokenDefinitionsParams = {}): Promise<RankedTokenStructure> => {
    const environment = isCodesignBuild() ? 'stable' : 'develop';
    const response = await fetch(
        `${TOKEN_DEFINITIONS_PREFIX_URL}/${environment}/ranked.coin.${TOKEN_DEFINITIONS_SUFFIX_URL}`,
        { signal },
    );

    if (!response.ok) {
        throw new Error(`Failed to fetch ranked token definitions: ${response.status}`);
    }

    const data: unknown = await response.json();
    if (!Array.isArray(data) || data.length === 0 || !data.every(isRankedToken)) {
        throw new Error('Invalid ranked token definitions');
    }

    return data;
};

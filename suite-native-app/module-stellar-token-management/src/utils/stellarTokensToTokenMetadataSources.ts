import { type TokenMetadataSource } from '@suite-common/token';
import { toTokenAddress } from '@suite-common/tokens';
import { type StellarTokenInfo } from '@suite-common/wallet-types';
import { type NetworkSymbol } from '@trezor/network-module-types';

export const stellarTokensToTokenMetadataSources = (
    networkSymbol: NetworkSymbol,
    tokens: readonly StellarTokenInfo[],
): TokenMetadataSource[] => [
    {
        networkSymbol,
        tokens: tokens.map(token => ({ ...token, contract: toTokenAddress(token.contract) })),
    },
];

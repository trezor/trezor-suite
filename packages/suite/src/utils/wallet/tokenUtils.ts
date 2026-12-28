import { type TranslationId } from '@suite/intl';
import { type NetworkType } from '@suite-common/wallet-config';
import { type GetTokensOutputType, getTokens } from '@suite-common/wallet-core';
import { type enhanceTokensWithRates } from '@suite-common/wallet-utils';

export { getTokens, type GetTokensOutputType };

// TEMPORARY(POC): re-export for consumers of the old asset picker, removed together with it
export {
    type TokensWithRates,
    enhanceTokensWithRates,
    sortTokensWithRates,
} from '@suite-common/wallet-utils';
export type EnahncedTokenInfoWithFiat = ReturnType<typeof enhanceTokensWithRates>[number];

export const getTokenAddressTranslationId = (networkType: NetworkType): TranslationId => {
    switch (networkType) {
        case 'solana':
            return 'TR_TOKEN_ADDRESS';
        case 'cardano':
            return 'TR_POLICY_ID_ADDRESS';
        default:
            return 'TR_CONTRACT_ADDRESS';
    }
};

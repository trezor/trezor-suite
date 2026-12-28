import { type TranslationId } from '@suite/intl';
import { type NetworkType } from '@suite-common/wallet-config';
import { type GetTokensOutputType, getTokens } from '@suite-common/wallet-core';

export { getTokens, type GetTokensOutputType };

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

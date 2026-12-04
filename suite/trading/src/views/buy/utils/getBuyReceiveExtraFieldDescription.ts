import { type CoinExtraField, type CryptoId } from 'invity-api';

import { cryptoIdToNetwork } from '@suite-common/trading';

// TEMPORARY(copy): packages/suite/src/utils/wallet/trading/tradingUtils.ts → @suite/trading
export const getBuyReceiveExtraFieldDescription = (
    cryptoId: CryptoId | undefined,
    name: string,
): CoinExtraField | undefined => {
    const networkType = cryptoIdToNetwork(cryptoId)?.networkType;

    if (networkType === 'ripple') {
        return { name, description: name, required: false, type: 'number' };
    }

    if (networkType === 'stellar') {
        return { name, description: name, required: false, type: 'text' };
    }

    return undefined;
};

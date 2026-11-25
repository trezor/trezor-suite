import type { CryptoId } from 'invity-api';

import { type TokenAddress } from '@suite-common/tokens';
import { type TradingAssetOption } from '@suite-common/trading';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type TradingHistoryDetailCryptoAsset = {
    type: 'crypto';
    accountLabel?: string;
    amount: string;
    contractAddress?: TokenAddress;
    cryptoId: CryptoId;
    networkSymbol: NetworkSymbol;
};

type GetTradingHistoryDetailCryptoAssetParams = {
    accountLabel?: string;
    amount: string;
    createAssetOptionFromCryptoId: (cryptoId?: CryptoId) => TradingAssetOption;
    cryptoId: CryptoId;
};

export const getTradingHistoryDetailCryptoAsset = ({
    accountLabel,
    amount,
    createAssetOptionFromCryptoId,
    cryptoId,
}: GetTradingHistoryDetailCryptoAssetParams): TradingHistoryDetailCryptoAsset => {
    const cryptoAsset = createAssetOptionFromCryptoId(cryptoId);

    return {
        type: 'crypto',
        accountLabel: accountLabel ?? cryptoAsset.networkName,
        amount,
        contractAddress: cryptoAsset.isNativeToken ? undefined : cryptoAsset.contractAddress,
        cryptoId,
        networkSymbol: cryptoAsset.networkSymbol,
    };
};

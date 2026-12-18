import { type CryptoId } from 'invity-api';

import { selectIsRegionRestricted } from '@suite/regions';
import {
    selectListedWalletAssetContractAddress,
    selectListedWalletAssetNetworkSymbol,
} from '@suite-common/assets';
import {
    type TradingPrefilledFromAccount,
    getCryptoId,
    useTradingCoinInfo,
} from '@suite-common/trading';
import { type AccountKey } from '@suite-common/wallet-types';
import { Row } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { AssetDetailMenu } from '#src/views/home/AssetDetail/AssetDetailMenu/AssetDetailMenu';
import { selectRoutedAssetKey } from '#src/views/home/AssetDetail/selectRoutedAssetKey';

import { AssetSendReceive } from './GlobalSendReceive/AssetSendReceive';
import { TradeActions } from './TradeActions';
import { selectRoutedAssetTradeAccountKeys } from './selectRoutedAssetTradeAccountKeys';

const getTradePrefill = (
    cryptoId: CryptoId | undefined,
    accountKey: AccountKey | undefined,
): TradingPrefilledFromAccount | undefined =>
    accountKey === undefined ? undefined : { cryptoId, key: accountKey };

export const AssetDetailActions = () => {
    const assetKey = useSelector(selectRoutedAssetKey);
    const networkSymbol = useSelector(state =>
        selectListedWalletAssetNetworkSymbol(state, assetKey),
    );
    const contractAddress = useSelector(state =>
        selectListedWalletAssetContractAddress(state, assetKey),
    );
    const tradeAccountKeys = useSelector(selectRoutedAssetTradeAccountKeys);
    const cryptoId =
        networkSymbol === undefined ? undefined : getCryptoId(networkSymbol, contractAddress);
    const isRegionRestricted = useSelector(selectIsRegionRestricted);
    const services = useTradingCoinInfo(cryptoId, { enabled: !isRegionRestricted })?.services;

    if (assetKey === undefined || networkSymbol === undefined) return null;

    const buyPrefill = getTradePrefill(cryptoId, tradeAccountKeys.buy);
    const sellPrefill = getTradePrefill(cryptoId, tradeAccountKeys.sell);

    return (
        <Row gap={12}>
            <AssetDetailMenu assetKey={assetKey} />
            <TradeActions
                source={{ from: 'asset/header', networkSymbol, contractAddress }}
                prefill={{ buy: buyPrefill, sell: sellPrefill }}
                canBuy={!!services?.buy && buyPrefill !== undefined}
                canSell={!!services?.sell && sellPrefill !== undefined}
            />
            <AssetSendReceive assetKey={assetKey} />
        </Row>
    );
};

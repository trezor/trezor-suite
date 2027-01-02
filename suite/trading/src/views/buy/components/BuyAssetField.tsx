import { useSelector } from 'react-redux';

import { selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import {
    selectBuyFormNetworkSymbolAndContractAddress,
    useTradingBuySupportedCryptoIds,
} from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';

import { AssetSelect } from '../../../components/AssetSelect/AssetSelect';
import { useBuyFormActions } from '../hooks/useBuyFormActions';

export const BuyAssetField = () => {
    const { networkSymbol, contractAddress } = useSelector(
        selectBuyFormNetworkSymbolAndContractAddress,
    );
    const hasBitcoinOnlyFirmware = useSelector(selectHasBitcoinOnlyFirmware);
    const supportedCryptoIds = useTradingBuySupportedCryptoIds();
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const { changeAsset } = useBuyFormActions();

    return (
        <AssetSelect
            networkSymbol={networkSymbol}
            contractAddress={contractAddress}
            onChange={changeAsset}
            supportedCryptoIds={supportedCryptoIds}
            label="TR_TRADING_YOU_BUY"
            isLoading={isDiscoveryRunning}
            isDisabled={hasBitcoinOnlyFirmware}
            data-testid="@trading/buy/asset-picker"
        />
    );
};

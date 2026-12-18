import { useSelector } from 'react-redux';

import { selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import { selectBuyFormCryptoId, useTradingBuySupportedCryptoIds } from '@suite-common/trading';
import { selectHasRunningDiscovery } from '@suite-common/wallet-core';

import { AssetSelect } from '../../../components/AssetSelect/AssetSelect';
import { useAssetSelectOptions } from '../../../components/AssetSelect/useAssetSelectOptions';
import { useBuyFormActions } from '../hooks/useBuyFormActions';

export const BuyAssetField = () => {
    const cryptoId = useSelector(selectBuyFormCryptoId);
    const hasBitcoinOnlyFirmware = useSelector(selectHasBitcoinOnlyFirmware);
    const supportedCryptoIds = useTradingBuySupportedCryptoIds();
    const { options, networks, searchIndex, balances } = useAssetSelectOptions(supportedCryptoIds);
    const isDiscoveryRunning = useSelector(selectHasRunningDiscovery);
    const { changeAsset } = useBuyFormActions();

    return (
        <AssetSelect
            value={cryptoId}
            onChange={changeAsset}
            options={options}
            networks={networks}
            searchIndex={searchIndex}
            balances={balances}
            label="TR_TRADING_YOU_BUY"
            isLoading={isDiscoveryRunning}
            isDisabled={hasBitcoinOnlyFirmware}
            data-testid="@trading/buy/asset-picker"
        />
    );
};

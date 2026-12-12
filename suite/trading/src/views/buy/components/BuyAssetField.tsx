import { selectHasBitcoinOnlyFirmware } from '@suite-common/device';
import { selectBuyFormCryptoId, selectTradingBuySupportedCryptoIds } from '@suite-common/trading';

import { AssetSelect } from '../../../components/AssetSelect/AssetSelect';
import { useAssetSelectOptions } from '../../../components/AssetSelect/useAssetSelectOptions';
import { useBuyFormActions } from '../hooks/useBuyFormActions';
import { useBuyFormIsCatalogLoading } from '../hooks/useBuyFormIsCatalogLoading';
import { useBuyFormSelector } from '../hooks/useBuyFormSelector';

export const BuyAssetField = () => {
    const cryptoId = useBuyFormSelector(selectBuyFormCryptoId);
    const hasBitcoinOnlyFirmware = useBuyFormSelector(selectHasBitcoinOnlyFirmware);
    const supportedCryptoIds = useBuyFormSelector(selectTradingBuySupportedCryptoIds);
    const { options, networks, searchIndex, balances } = useAssetSelectOptions(supportedCryptoIds);
    const isLoading = useBuyFormIsCatalogLoading();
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
            isLoading={isLoading}
            isDisabled={hasBitcoinOnlyFirmware}
            data-testid="@trading/buy/asset-picker"
        />
    );
};

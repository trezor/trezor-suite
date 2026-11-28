import { useBuyAssetOptions } from './useBuyAssetOptions';
import { AssetSelect } from '../../../../components/AssetSelect/AssetSelect';
import { useBuyFormActions } from '../../hooks/useBuyFormActions';
import { useBuyFormIsCatalogLoading } from '../../hooks/useBuyFormIsCatalogLoading';
import { useBuyFormValue } from '../../hooks/useBuyFormValue';
import { selectBuyFormCryptoId } from '../../state/buyFormSelectors';

export const BuyAssetField = () => {
    const cryptoId = useBuyFormValue(selectBuyFormCryptoId);
    const assets = useBuyAssetOptions();
    const isLoading = useBuyFormIsCatalogLoading();
    const { changeAsset } = useBuyFormActions();

    return (
        <AssetSelect
            value={cryptoId}
            onChange={changeAsset}
            options={assets}
            label="TR_TRADING_YOU_BUY"
            isLoading={isLoading}
            data-testid="@trading/buy/asset-picker"
        />
    );
};

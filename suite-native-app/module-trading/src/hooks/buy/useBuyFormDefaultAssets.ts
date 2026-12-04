import { type BuyFormType } from '@suite-native/trading-types';

import { useBuyFormDefaultValues, useBuyTradeableAssets } from './useBuyCatalogSelectors';
import { useBuyReceiveAssetChange } from './useBuyReceiveAssetChange';
import { resetBuyForm } from '../../utils/buy/buyFormResetUtils';
import { useDefaultReceiveAssetPreselection } from '../general/form/useDefaultAssetPreselection';
import { useTradingFormResetRequest } from '../general/form/useTradingFormResetRequest';

export const useBuyFormDefaultAssets = (form: BuyFormType) => {
    const defaultValues = useBuyFormDefaultValues();
    const tradeableAssets = useBuyTradeableAssets();
    const { selectedAsset, changeAsset, clearAsset } = useBuyReceiveAssetChange(form);

    const applyDefaultAsset = useDefaultReceiveAssetPreselection({
        tradingType: 'buy',
        tradeableAssets,
        selectedAsset,
        changeAsset,
        clearAsset,
    });

    useTradingFormResetRequest({
        tradeType: 'buy',
        resetForm: () => {
            resetBuyForm(form, defaultValues);
            applyDefaultAsset();
        },
    });
};

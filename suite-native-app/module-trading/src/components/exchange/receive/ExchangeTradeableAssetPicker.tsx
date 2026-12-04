import { HStack } from '@suite-native/atoms';

import { ExchangeReceiveAmountInput } from './ExchangeReceiveAmountInput';
import { useExchangeBuyTradeableAssets } from '../../../hooks/exchange/useExchangeCatalogSelectors';
import { useExchangeFormContext } from '../../../hooks/exchange/useExchangeFormContext';
import { useExchangeReceiveAssetChange } from '../../../hooks/exchange/useExchangeReceiveAssetChange';
import { useTradeableAssetPickerNavigation } from '../../../hooks/general/useTradeableAssetPickerNavigation';
import { useTradingRoutePreselection } from '../../../hooks/general/useTradingRoutePreselection';
import { TradeableAssetButton } from '../../general/TradeableAssetButton';

const ASSET_PICKER_TEST_ID = '@trading/exchange/asset-receive-button';

export const ExchangeTradeableAssetPicker = () => {
    const form = useExchangeFormContext();
    const assets = useExchangeBuyTradeableAssets();
    const { selectedAsset: selectedValue, changeAsset: handleAssetSelect } =
        useExchangeReceiveAssetChange(form);

    useTradingRoutePreselection({
        assets,
        onAssetSelect: handleAssetSelect,
        tradingType: 'exchange',
    });
    const showAssetsScreen = useTradeableAssetPickerNavigation('exchange');

    return (
        <HStack justifyContent="space-between" alignItems="center">
            <ExchangeReceiveAmountInput />
            <TradeableAssetButton
                onPress={showAssetsScreen}
                selectedAsset={selectedValue}
                caret
                testID={ASSET_PICKER_TEST_ID}
            />
        </HStack>
    );
};

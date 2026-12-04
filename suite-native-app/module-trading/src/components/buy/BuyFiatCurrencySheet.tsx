import { useTradingBuyCatalogQuery } from '@suite-common/trading';
import { getBuySupportedFiatCurrencyItems } from '@suite-native/trading-state';

import {
    FiatCurrencySheet,
    type FiatCurrencySheetProps,
} from '../general/FiatCurrencySheet/FiatCurrencySheet';

export type BuyFiatCurrencySheetProps = Omit<FiatCurrencySheetProps, 'supportedFiatCurrencies'>;

export const BuyFiatCurrencySheet = (props: BuyFiatCurrencySheetProps) => {
    const { data: supportedCurrencies = [] } = useTradingBuyCatalogQuery({
        select: getBuySupportedFiatCurrencyItems,
    });

    return <FiatCurrencySheet {...props} supportedFiatCurrencies={supportedCurrencies} />;
};

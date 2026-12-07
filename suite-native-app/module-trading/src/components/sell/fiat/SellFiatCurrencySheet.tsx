import { useTradingSellCatalogQuery } from '@suite-common/trading';
import { getSellSupportedFiatCurrencyItems } from '@suite-native/trading-state';

import {
    FiatCurrencySheet,
    type FiatCurrencySheetProps,
} from '../../general/FiatCurrencySheet/FiatCurrencySheet';

export type SellFiatCurrencySheetProps = Omit<FiatCurrencySheetProps, 'supportedFiatCurrencies'>;

export const SellFiatCurrencySheet = (props: SellFiatCurrencySheetProps) => {
    const { data: supportedCurrencies = [] } = useTradingSellCatalogQuery({
        select: getSellSupportedFiatCurrencyItems,
    });

    return <FiatCurrencySheet {...props} supportedFiatCurrencies={supportedCurrencies} />;
};

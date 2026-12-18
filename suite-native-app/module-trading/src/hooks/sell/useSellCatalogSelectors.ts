import { useSelector } from 'react-redux';

import { useTradingSellCatalogQuery } from '@suite-common/trading';
import { selectSellFormDefaultValues } from '@suite-native/trading-state';

type SellFormDefaultValuesState = Parameters<typeof selectSellFormDefaultValues>[0];

export const useSellFormDefaultValues = () => {
    const { data: sellCatalog } = useTradingSellCatalogQuery();

    return useSelector((state: SellFormDefaultValuesState) =>
        selectSellFormDefaultValues(state, sellCatalog),
    );
};

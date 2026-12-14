import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { type BuyFormCatalogs, useTradingBuyCatalogQuery } from '@suite-common/trading';
import { type DiscoveryRootState } from '@suite-common/wallet-core';

import { type BuyFormReceiveSelectorState } from '../state/buyFormReceiveSelectors';

export type BuyFormSelectorHookState = BuyFormReceiveSelectorState & DiscoveryRootState;

export const useBuyFormSelector = <T>(selector: (state: BuyFormSelectorHookState) => T): T =>
    useSelector(selector);

export const useBuyFormCatalogSelector = <T>(
    selector: (state: BuyFormSelectorHookState, catalogs: BuyFormCatalogs) => T,
): T => {
    const { data: buyCatalog } = useTradingBuyCatalogQuery();
    const catalogs = useMemo<BuyFormCatalogs>(() => ({ buyCatalog }), [buyCatalog]);

    return useSelector((state: BuyFormSelectorHookState) => selector(state, catalogs));
};

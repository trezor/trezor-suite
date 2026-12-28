import { shallowEqual, useSelector } from 'react-redux';

import { type AssetPickerSection } from '@suite/assets';
import { useTranslation } from '@suite/intl';
import { selectAccountLabelsLegacy } from '@suite/metadata';
import {
    type FiatRatesRootState,
    selectBaseCurrency,
    selectCurrentFiatRatesByFiatRateKeys,
} from '@suite-common/wallet-core';
import { type RatesByKey } from '@suite-common/wallet-types';
import { getFiatRateKey } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { weakMapMemoize } from '@trezor/redux-utils';
import { typedObjectValues } from '@trezor/utils';

import {
    type AccountAssetSelection,
    type UseAccountAssetPickerSectionsParams,
} from './accountAssetTypes';
import { buildAssetPickerSections } from './buildAssetPickerSections';
import { filterAccountAssets } from './filterAccountAssets';
import { getDefaultAccountLabel } from '../labels/getDefaultAccountLabel';

const getNativeRatesBySymbol = weakMapMemoize((rates: RatesByKey) => {
    const bySymbol: Record<NetworkSymbol, number> = {};
    for (const { ticker, rate } of typedObjectValues(rates)) {
        if (rate !== undefined) bySymbol[ticker.symbol] = rate;
    }

    return bySymbol;
});

type UseFilteredAccountAssetsParams = Pick<
    UseAccountAssetPickerSectionsParams,
    'accounts' | 'search' | 'shouldKeepNativeOnTokenMatch'
>;

const useFilteredAccountAssets = ({
    accounts,
    search,
    shouldKeepNativeOnTokenMatch,
}: UseFilteredAccountAssetsParams) => {
    const { translationString } = useTranslation();
    const legacyLabels = useSelector(selectAccountLabelsLegacy, shallowEqual);

    return filterAccountAssets({
        accounts,
        search,
        shouldKeepNativeOnTokenMatch,
        getAccountLabel: account =>
            account.label ??
            legacyLabels[account.key] ??
            getDefaultAccountLabel(translationString, account) ??
            '',
    });
};

export const useAccountAssetPickerSections = ({
    accounts,
    search,
    hasAccountHeaders,
    shouldKeepNativeOnTokenMatch,
    getTestId,
}: UseAccountAssetPickerSectionsParams): AssetPickerSection<AccountAssetSelection>[] => {
    const filteredAccounts = useFilteredAccountAssets({
        accounts,
        search,
        shouldKeepNativeOnTokenMatch,
    });
    const baseCurrency = useSelector(selectBaseCurrency);
    const symbols = new Set(filteredAccounts.map(({ account }) => account.symbol));
    const keys = Array.from(symbols, symbol => getFiatRateKey(symbol, baseCurrency));
    const ratesBySymbol = useSelector(
        (state: FiatRatesRootState) =>
            getNativeRatesBySymbol(selectCurrentFiatRatesByFiatRateKeys(state, keys)),
        shallowEqual,
    );

    return buildAssetPickerSections({
        accounts: filteredAccounts,
        hasAccountHeaders,
        getTestId,
        ratesBySymbol,
    });
};

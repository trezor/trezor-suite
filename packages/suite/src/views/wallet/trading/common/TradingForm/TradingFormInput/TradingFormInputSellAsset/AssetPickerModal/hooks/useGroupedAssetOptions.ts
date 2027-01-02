import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import { type AccountAssets } from '@suite/account';
import { usePreferredCurrencyUsdThreshold } from '@suite-common/trading';
import { selectBaseCurrency, selectCurrentFiatRates } from '@suite-common/wallet-core';
import { useFreshRef } from '@trezor/react-utils';

import { useAssetsContext } from '../../../TradingFormInputAssetPicker/AssetOptionsContext';
import { buildGroupedAssetOptions } from '../utils/buildGroupedAssetOptions';

export function useGroupedAssetOptions(accountAssets: readonly AccountAssets[]) {
    const { includedCryptoIds } = useAssetsContext();
    const fiatRates = useSelector(selectCurrentFiatRates);
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const threshold = usePreferredCurrencyUsdThreshold();

    const fiatRatesRef = useFreshRef(fiatRates);
    const hasFiatRates = fiatRates !== undefined;

    return useMemo(
        () =>
            buildGroupedAssetOptions({
                accountAssets,
                tradableCryptoIds: includedCryptoIds,
                threshold,
                fiatRates: hasFiatRates ? fiatRatesRef.current : undefined,
                baseCurrencyCode,
            }),
        [accountAssets, includedCryptoIds, threshold, hasFiatRates, fiatRatesRef, baseCurrencyCode],
    );
}

import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useThrottle } from 'react-use';

import { type CryptoId } from 'invity-api';

import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import { selectVisibleDeviceAccountsWithSuiteSyncLabel } from '@suite-common/suite-sync';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import { usePreferredCurrencyUsdThreshold } from '@suite-common/trading';
import { selectBaseCurrency, selectCurrentFiatRates } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { useFreshRef } from '@trezor/react-utils';

import { buildAccountAssetRows } from './buildAccountAssetRows';
import { buildGroupedAssetOptions } from './buildGroupedAssetOptions';

type UseAccountAssetSelectOptionsParams = {
    supportedCryptoIds: CryptoId[];
    networkFilter: NetworkSymbol | undefined;
};

export const useAccountAssetSelectOptions = ({
    supportedCryptoIds,
    networkFilter,
}: UseAccountAssetSelectOptionsParams) => {
    const accounts = useSelector(selectVisibleDeviceAccountsWithSuiteSyncLabel);
    const supportedNetworks = useSelector(selectSupportedNetworkSymbols);
    const fiatRates = useSelector(selectCurrentFiatRates);
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const tokenDefinitions = useSelector(selectTokenDefinitions);
    const threshold = usePreferredCurrencyUsdThreshold();

    // Accounts are constantly being updated in Redux. So throttle them to significantly reduce re-renders
    const throttledAccounts = useThrottle(accounts, 1000);

    const fiatRatesRef = useFreshRef(fiatRates);
    const hasFiatRates = fiatRates !== undefined;

    const { accountAssets, networks } = useMemo(() => {
        const currentFiatRates = hasFiatRates ? fiatRatesRef.current : undefined;

        if (!currentFiatRates) {
            return { accountAssets: [], networks: [] };
        }

        return buildAccountAssetRows({
            supportedNetworks,
            accounts: throttledAccounts,
            networkSymbolFilter: networkFilter,
            tokenDefinitions,
            baseCurrencyCode,
            fiatRates: currentFiatRates,
        });
    }, [
        hasFiatRates,
        fiatRatesRef,
        supportedNetworks,
        throttledAccounts,
        networkFilter,
        tokenDefinitions,
        baseCurrencyCode,
    ]);

    const tradableCryptoIds = useMemo(() => new Set(supportedCryptoIds), [supportedCryptoIds]);

    const accountsWithGroups = useMemo(
        () =>
            buildGroupedAssetOptions({
                accountAssets,
                tradableCryptoIds,
                threshold,
                fiatRates: hasFiatRates ? fiatRatesRef.current : undefined,
                baseCurrencyCode,
            }),
        [accountAssets, tradableCryptoIds, threshold, hasFiatRates, fiatRatesRef, baseCurrencyCode],
    );

    return { accounts: accountsWithGroups, networks };
};

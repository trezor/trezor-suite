import { useMemo } from 'react';
import { useThrottle } from 'react-use';

import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import { selectVisibleDeviceAccountsWithSuiteSyncLabel } from '@suite-common/suite-sync';
import { type DeviceKey } from '@suite-common/suite-types';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import { selectBaseCurrency, selectCurrentFiatRates } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { useFreshRef } from '@trezor/react-utils';

import { type AssetRowOption } from '#src/components/suite/asset-picker/types';
import { useSelector } from '#src/hooks/suite/useSelector';

import { buildSellAssetRows } from '../utils/buildSellAssetRows';

export type UseSellAssetRowsProps = {
    deviceKey: DeviceKey | undefined;
    networkSymbolFilter: NetworkSymbol | undefined;
};

export function useSellAssetRows({ deviceKey, networkSymbolFilter }: UseSellAssetRowsProps): {
    assetRows: AssetRowOption[];
    networks: NetworkSymbol[];
} {
    const accounts = useSelector(state =>
        selectVisibleDeviceAccountsWithSuiteSyncLabel(state, deviceKey),
    );
    const supportedNetworks = useSelector(selectSupportedNetworkSymbols);
    const fiatRates = useSelector(selectCurrentFiatRates);
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const tokenDefinitions = useSelector(selectTokenDefinitions);

    // Accounts are constantly being updated in Redux. So throttle them to significantly reduce re-renders
    const throttledAccounts = useThrottle(accounts, 1000);

    const fiatRatesRef = useFreshRef(fiatRates);
    const hasFiatRates = fiatRates !== undefined;

    return useMemo(() => {
        const currentFiatRates = hasFiatRates ? fiatRatesRef.current : undefined;

        if (!currentFiatRates) {
            return { assetRows: [], networks: [] };
        }

        return buildSellAssetRows({
            supportedNetworks,
            accounts: throttledAccounts,
            networkSymbolFilter,
            tokenDefinitions,
            baseCurrencyCode,
            fiatRates: currentFiatRates,
        });
    }, [
        hasFiatRates,
        fiatRatesRef,
        throttledAccounts,
        networkSymbolFilter,
        tokenDefinitions,
        baseCurrencyCode,
        supportedNetworks,
    ]);
}

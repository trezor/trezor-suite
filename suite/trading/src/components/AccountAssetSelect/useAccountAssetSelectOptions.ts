import { useSelector } from 'react-redux';
import { useThrottle } from 'react-use';

import { type CryptoId } from 'invity-api';

import { selectSupportedNetworkSymbols } from '@suite-common/networks';
import { selectVisibleDeviceAccountsWithSuiteSyncLabel } from '@suite-common/suite-sync';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import { usePreferredCurrencyUsdThreshold } from '@suite-common/trading';
import { selectBaseCurrency, selectCurrentFiatRates } from '@suite-common/wallet-core';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { buildAccountAssetRows } from './buildAccountAssetRows';
import { buildGroupedAssetOptions } from './buildGroupedAssetOptions';

type UseAccountAssetSelectOptionsParams = {
    supportedCryptoIds: CryptoId[];
    networkFilter: NetworkSymbol | undefined;
};

const hasSameLoadedState = (current: unknown, next: unknown) =>
    (current === undefined) === (next === undefined);

export const useAccountAssetSelectOptions = ({
    supportedCryptoIds,
    networkFilter,
}: UseAccountAssetSelectOptionsParams) => {
    const accounts = useSelector(selectVisibleDeviceAccountsWithSuiteSyncLabel);
    const supportedNetworks = useSelector(selectSupportedNetworkSymbols);
    const fiatRates = useSelector(selectCurrentFiatRates, hasSameLoadedState);
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const tokenDefinitions = useSelector(selectTokenDefinitions);
    const threshold = usePreferredCurrencyUsdThreshold();

    // Accounts are constantly being updated in Redux. So throttle them to significantly reduce re-renders
    const throttledAccounts = useThrottle(accounts, 1000);

    const { accountAssets, networks } = fiatRates
        ? buildAccountAssetRows({
              supportedNetworks,
              accounts: throttledAccounts,
              networkSymbolFilter: networkFilter,
              tokenDefinitions,
              baseCurrencyCode,
              fiatRates,
          })
        : { accountAssets: [], networks: [] };

    const accountsWithGroups = buildGroupedAssetOptions({
        accountAssets,
        tradableCryptoIds: new Set(supportedCryptoIds),
        threshold,
        fiatRates,
        baseCurrencyCode,
    });

    return { accounts: accountsWithGroups, networks };
};

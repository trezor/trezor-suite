import { useMemo } from 'react';
import { useSelector } from 'react-redux';
import { useThrottle } from 'react-use';

import { type AccountAssets, toTokenAsset } from '@suite/account';
import { Translation } from '@suite/intl';
import {
    type SuiteSyncDataRootState,
    selectAccountsWithSuiteSyncLabel,
} from '@suite-common/suite-sync';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import {
    selectBaseCurrency,
    selectCurrentFiatRates,
    selectVisibleDeviceAccounts,
} from '@suite-common/wallet-core';
import {
    enhanceTokensWithRates,
    filterAccountsByNetworkSymbol,
    isWatchOnlyAccount,
    sortTokensWithRates,
} from '@suite-common/wallet-utils';
import { type StaticSessionId } from '@trezor/connect';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { useCurrentRef } from '@trezor/react-utils';
import { BigNumber } from '@trezor/utils';

import { getTokens } from '#src/utils/wallet/tokenUtils';

type UseAccountWithTokensOptionsParams = {
    networkSymbolFilter: NetworkSymbol | undefined;
    staticSessionId: StaticSessionId | null;
};

export function useAccountWithTokensOptions({
    networkSymbolFilter,
    staticSessionId,
}: UseAccountWithTokensOptionsParams): AccountAssets[] {
    const baseAccounts = useSelector(selectVisibleDeviceAccounts);

    const accounts = useSelector((state: SuiteSyncDataRootState) =>
        selectAccountsWithSuiteSyncLabel(state, baseAccounts, staticSessionId),
    );

    const fiatRates = useSelector(selectCurrentFiatRates);
    const baseCurrencyCode = useSelector(selectBaseCurrency);
    const tokenDefinitions = useSelector(selectTokenDefinitions);

    // Accounts are constantly being updated in Redux. So throttle them to significantly reduce re-renders
    const throttledAccounts = useThrottle(accounts, 1000);
    const fiatRatesRef = useCurrentRef(fiatRates);

    const accountsAndTokensSortedByCoin = useMemo(() => {
        const currentFiatRates = fiatRatesRef.current;

        if (!currentFiatRates) {
            return [];
        }

        const networkAccounts = filterAccountsByNetworkSymbol(
            throttledAccounts,
            networkSymbolFilter,
        ).filter(account => !isWatchOnlyAccount(account));

        return networkAccounts
            .map(account => {
                const { shownWithBalance, hiddenWithBalance } = getTokens({
                    tokens: account.tokens ?? [],
                    symbol: account.symbol,
                    tokenDefinitions: tokenDefinitions?.[account.symbol]?.coin,
                });

                const sortedTokensByFiatBalance = enhanceTokensWithRates(
                    shownWithBalance,
                    baseCurrencyCode,
                    account.symbol,
                    currentFiatRates,
                ).sort(sortTokensWithRates);

                const sortedHiddenTokensByFiatBalance = enhanceTokensWithRates(
                    hiddenWithBalance,
                    baseCurrencyCode,
                    account.symbol,
                    currentFiatRates,
                ).sort(sortTokensWithRates);

                return {
                    account,
                    tokens: sortedTokensByFiatBalance,
                    hiddenTokens: sortedHiddenTokensByFiatBalance,
                };
            })
            .filter(
                // There is nothing to send from an account with neither native nor token balance,
                // consistent with the Swap and Sell account selection.
                ({ account, tokens, hiddenTokens }) =>
                    new BigNumber(account.balance).gt(0) ||
                    tokens.length > 0 ||
                    hiddenTokens.length > 0,
            );
    }, [fiatRatesRef, throttledAccounts, networkSymbolFilter, baseCurrencyCode, tokenDefinitions]);

    return useMemo(
        () =>
            accountsAndTokensSortedByCoin.map(
                ({ account, tokens, hiddenTokens }): AccountAssets => ({
                    account,
                    assets: [{ type: 'native' }, ...tokens.map(toTokenAsset)],
                    groups: [
                        {
                            key: 'hidden-tokens',
                            label: <Translation id="TR_HIDDEN_TOKENS" />,
                            assets: hiddenTokens.map(toTokenAsset),
                        },
                    ],
                }),
            ),
        [accountsAndTokensSortedByCoin],
    );
}

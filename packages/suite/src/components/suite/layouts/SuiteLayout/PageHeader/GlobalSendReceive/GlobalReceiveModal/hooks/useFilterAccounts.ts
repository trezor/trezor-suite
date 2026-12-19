import { useMemo } from 'react';
import { shallowEqual, useSelector } from 'react-redux';

import { getDefaultAccountLabel } from '@suite/account';
import { useTranslation } from '@suite/intl';
import { selectIsEvmAccountEnabled } from '@suite-common/wallet-core';
import { accountSearchFn } from '@suite-common/wallet-utils';

import { selectAccountSearchLabels } from '#src/selectors/wallet/accountSearchLabels';
import { globalSendReceiveFiltersSelectors } from '#src/slices/wallet/globalSendReceiveFilters';

import { type AccountOption } from './useAccountsOptions';

export function useFilterAccounts(accounts: AccountOption[]) {
    const { translationString } = useTranslation();
    const evmEnabled = useSelector(selectIsEvmAccountEnabled);
    const search = useSelector(globalSendReceiveFiltersSelectors.selectSearch);
    const labels = useSelector(search ? selectAccountSearchLabels : () => undefined, shallowEqual);
    const networkSymbol = useSelector(globalSendReceiveFiltersSelectors.selectNetworkSymbol);

    return useMemo(
        () =>
            accounts.filter(({ account }) =>
                search || networkSymbol
                    ? accountSearchFn(account, search, {
                          coinsFilter: networkSymbol,
                          accountLabel:
                              labels?.[account.key] ??
                              account.label ??
                              getDefaultAccountLabel(translationString, account, evmEnabled),
                      })
                    : true,
            ),
        [accounts, evmEnabled, labels, networkSymbol, search, translationString],
    );
}

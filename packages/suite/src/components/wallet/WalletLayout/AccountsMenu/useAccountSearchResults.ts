import { shallowEqual, useSelector } from 'react-redux';

import { getDefaultAccountLabel } from '@suite/account';
import { useTranslation } from '@suite/intl';
import { selectAccountLabelsLegacy } from '@suite/metadata';
import { selectDeviceStaticSessionId } from '@suite-common/device';
import {
    type SuiteSyncDataRootState,
    selectAccountsWithSuiteSyncLabel,
} from '@suite-common/suite-sync';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import { getAccountShownTokens, selectAllAccountsToList } from '@suite-common/wallet-core';
import { accountSearchFn, getAccountTypeName } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { selectAccountFolders, selectHiddenAccountKeys } from '#src/reducers/wallet/accountFolders';

export const useAccountSearchResults = (searchString?: string, coinFilter?: NetworkSymbol[]) => {
    const { translationString } = useTranslation();
    const sessionId = useSelector(selectDeviceStaticSessionId);
    const baseAccounts = useSelector(selectAllAccountsToList);
    const accounts = useSelector((state: SuiteSyncDataRootState) =>
        selectAccountsWithSuiteSyncLabel(state, baseAccounts, sessionId),
    );
    const query = searchString?.trim();
    const legacyLabels = useSelector(
        (state: Parameters<typeof selectAccountLabelsLegacy>[0]) =>
            query ? selectAccountLabelsLegacy(state) : undefined,
        shallowEqual,
    );
    const tokenDefinitions = useSelector(selectTokenDefinitions);
    const folders = useSelector(selectAccountFolders);
    const hidden = new Set(useSelector(selectHiddenAccountKeys));
    const owners = new Map(
        folders.flatMap(folder => folder.accountKeys.map(key => [key, folder] as const)),
    );

    const entries = accounts.map(account => ({
        account,
        tokens: getAccountShownTokens(account, tokenDefinitions[account.symbol]?.coin),
        folder: owners.get(account.key),
        isHidden: hidden.has(account.key),
    }));

    const results = entries.filter(({ account, tokens, folder, isHidden }) => {
        if (!query) return !coinFilter?.length || coinFilter.includes(account.symbol);

        const accountLabel =
            account.label ??
            legacyLabels?.[account.key] ??
            getDefaultAccountLabel(translationString, account) ??
            '';
        const group = isHidden ? translationString('TR_HIDDEN') : folder?.name;

        // Mirror the account type badge, which is hidden for normal accounts.
        const accountTypeTranslationId =
            account.accountType === 'normal'
                ? null
                : getAccountTypeName({
                      path: account.path,
                      accountType: account.accountType,
                      networkType: account.networkType,
                  });

        return accountSearchFn(account, query, {
            coinsFilter: coinFilter,
            accountLabel: group ? `${accountLabel} ${group}` : accountLabel,
            searchableTokens: tokens,
            accountTypeName: accountTypeTranslationId
                ? translationString(accountTypeTranslationId)
                : undefined,
        });
    });

    return { entries, results };
};

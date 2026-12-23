import { shallowEqual, useSelector } from 'react-redux';

import { getDefaultAccountLabel } from '@suite/account';
import { useTranslation } from '@suite/intl';
import { selectTokenDefinitions } from '@suite-common/token-definitions';
import {
    getAccountShownTokens,
    selectAllAccountsToList,
    selectIsEvmAccountEnabled,
} from '@suite-common/wallet-core';
import { accountSearchFn, getAccountTypeName } from '@suite-common/wallet-utils';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { selectAccountFolders, selectHiddenAccountKeys } from '#src/reducers/wallet/accountFolders';
import { selectAccountSearchLabels } from '#src/selectors/wallet/accountSearchLabels';
import { groupAccountItems } from '#src/utils/wallet/groupAccountItems';

export const useAccountSearchResults = (searchString?: string, coinFilter?: NetworkSymbol[]) => {
    const { translationString } = useTranslation();
    const accounts = useSelector(selectAllAccountsToList);
    const query = searchString?.trim();
    const labels = useSelector(query ? selectAccountSearchLabels : () => undefined, shallowEqual);
    const tokenDefinitions = useSelector(selectTokenDefinitions);
    const folders = useSelector(selectAccountFolders);
    const hidden = new Set(useSelector(selectHiddenAccountKeys));
    const owners = new Map(
        folders.flatMap(folder => folder.accountKeys.map(key => [key, folder] as const)),
    );

    const evmEnabled = useSelector(selectIsEvmAccountEnabled);
    const groups = groupAccountItems(
        accounts.map(account => ({
            account,
            tokens: getAccountShownTokens(account, tokenDefinitions[account.symbol]?.coin),
        })),
        evmEnabled,
    );
    const entries = groups.map(members => {
        const { account } = members[0];

        return {
            account,
            members,
            tokens: members.flatMap(member => member.tokens),
            folder: owners.get(account.key),
            isHidden: hidden.has(account.key),
        };
    });

    const results = entries.filter(({ members, folder, isHidden }) =>
        members.some(({ account, tokens }) => {
            if (!query) return !coinFilter?.length || coinFilter.includes(account.symbol);

            const accountLabel =
                labels?.[account.key] ??
                getDefaultAccountLabel(translationString, account, evmEnabled) ??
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
        }),
    );

    return { entries, results };
};

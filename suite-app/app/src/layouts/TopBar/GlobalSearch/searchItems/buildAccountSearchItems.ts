import { getDefaultAccountLabel } from '@suite/account';
import { type TranslationFunction } from '@suite/intl';
import { type SearchAccountLabels } from '@suite-common/transaction-search';
import { getNetwork } from '@suite-common/wallet-config';
import { type Account } from '@suite-common/wallet-types';
import { getAccountTypeName } from '@suite-common/wallet-utils';

import { type GlobalSearchItem } from '../globalSearchTypes';

type BuildAccountSearchItemsParams = {
    accounts: readonly Account[];
    /** Labels of the accounts, in the same order. */
    accountLabels: readonly SearchAccountLabels[];
    translationString: TranslationFunction;
};

const getAccountAddresses = ({ addresses, descriptor }: Account): string[] => [
    descriptor,
    ...(addresses
        ? [...addresses.used, ...addresses.unused, ...addresses.change].map(
              ({ address }) => address,
          )
        : []),
];

export const getAccountSearchTitle = (
    account: Account,
    labels: SearchAccountLabels | undefined,
    translationString: TranslationFunction,
): string => labels?.accountLabel || getDefaultAccountLabel(translationString, account);

export const buildAccountSearchItems = ({
    accounts,
    accountLabels,
    translationString,
}: BuildAccountSearchItemsParams): GlobalSearchItem[] =>
    accounts.map((account, index) => {
        const { accountType, networkType, path, symbol } = account;
        const network = getNetwork(symbol);
        // The default type of a network is not named anywhere else either.
        const accountTypeNameId =
            accountType === 'normal'
                ? null
                : getAccountTypeName({ path, accountType, networkType });
        const accountTypeName = accountTypeNameId ? translationString(accountTypeNameId) : null;

        return {
            id: `account:${account.key}`,
            section: 'accounts',
            title: getAccountSearchTitle(account, accountLabels[index], translationString),
            hint: {
                type: 'text',
                text: accountTypeName ? `${network.name} · ${accountTypeName}` : network.name,
            },
            keywords: [
                network.name,
                network.displaySymbol,
                ...(accountTypeName ? [accountTypeName] : []),
            ],
            identifiers: getAccountAddresses(account),
            identifierHint: translationString('TR_GLOBAL_SEARCH_ADDRESS_MATCH'),
            icon: { type: 'asset', networkSymbol: symbol },
            target: {
                type: 'route',
                payload: {
                    routeName: 'wallet-index',
                    params: { symbol, accountIndex: account.index, accountType },
                },
            },
        };
    });

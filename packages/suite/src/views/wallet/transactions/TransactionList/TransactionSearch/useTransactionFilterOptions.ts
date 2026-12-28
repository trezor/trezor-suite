import { useSelector } from 'react-redux';

import { getDefaultAccountLabel } from '@suite/account';
import { useTranslation } from '@suite/intl';
import { type TokenDefinitionsRootState } from '@suite-common/token-definitions';
import { getNetwork, getNetworkDisplaySymbol } from '@suite-common/wallet-config';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import { getAccountTypeName } from '@suite-common/wallet-utils';

import {
    type SelectAccountLabelsForSearchState,
    selectAccountsLabelsForSearch,
} from '#src/selectors/suite/selectAccountLabelsForSearch';
import {
    TRANSACTION_FILTER_DATE_PRESETS,
    type TransactionFilterOption,
} from '#src/utils/wallet/transactionFilters';

import { selectTransactionFilterTokens } from './selectTransactionFilterTokens';
import {
    TRANSACTION_FILTER_DATE_LABELS,
    TRANSACTION_FILTER_STATUS_LABELS,
    TRANSACTION_FILTER_TYPE_LABELS,
    type TransactionFilterOptions,
    getOfferedTransactionDisplayKinds,
    getOfferedTransactionFilterStatuses,
} from './transactionFilterOptions';

export type TransactionFilterAccountGroup = {
    name: string;
    accountKeys: readonly AccountKey[];
};

type UseTransactionFilterOptionsParams = {
    accounts: readonly Account[];
    /** Offers these in the Account filter instead of one entry per network account. */
    accountGroups?: readonly TransactionFilterAccountGroup[];
    /** A list of one asset's transfers has no asset to choose. */
    isAssetOffered: boolean;
};

/** Everything the filters of a transaction list can be set to, named in the user's language. */
export const useTransactionFilterOptions = ({
    accounts,
    accountGroups,
    isAssetOffered,
}: UseTransactionFilterOptionsParams): TransactionFilterOptions => {
    const { translationString } = useTranslation();
    const accountLabels = useSelector((state: SelectAccountLabelsForSearchState) =>
        selectAccountsLabelsForSearch(state, accounts),
    );
    const tokens = useSelector((state: TokenDefinitionsRootState) =>
        selectTransactionFilterTokens(state, accounts),
    );

    const networkSymbols = [...new Set(accounts.map(account => account.symbol))];
    const displayKinds = getOfferedTransactionDisplayKinds([
        ...new Set(accounts.map(account => account.networkType)),
    ]);

    const accountOptions = accounts.map((account, index): TransactionFilterOption => {
        const { accountType, networkType, path } = account;
        // The default type of a network is not named anywhere else either.
        const accountTypeName =
            accountType === 'normal'
                ? null
                : getAccountTypeName({ path, accountType, networkType });

        return {
            filter: { kind: 'account', accountKey: account.key },
            label:
                accountLabels[index]?.accountLabel ||
                getDefaultAccountLabel(translationString, account),
            description: accountTypeName ? translationString(accountTypeName) : undefined,
            networkSymbol: account.symbol,
        };
    });

    const coinOptions = networkSymbols.map((networkSymbol): TransactionFilterOption => ({
        filter: { kind: 'asset', networkSymbol },
        label: getNetworkDisplaySymbol(networkSymbol),
        description: getNetwork(networkSymbol).name,
    }));
    const tokenOptions = tokens.map(
        ({ networkSymbol, contractAddress, symbol, name }): TransactionFilterOption => ({
            filter: { kind: 'asset', networkSymbol, contractAddress },
            label: symbol.toUpperCase(),
            description: name,
        }),
    );

    const accountGroupOptions = accountGroups?.flatMap((group): TransactionFilterOption[] => {
        const [firstAccountKey] = group.accountKeys;

        return firstAccountKey === undefined
            ? []
            : [
                  {
                      filter: {
                          kind: 'account',
                          accountKey: firstAccountKey,
                          groupAccountKeys: group.accountKeys,
                      },
                      label: group.name,
                  },
              ];
    });

    return {
        account: accountGroupOptions ?? accountOptions,
        network: networkSymbols.map(networkSymbol => ({
            filter: { kind: 'network', networkSymbol },
            label: getNetwork(networkSymbol).name,
        })),
        asset: isAssetOffered ? [...coinOptions, ...tokenOptions] : [],
        type: displayKinds.map(displayKind => ({
            filter: { kind: 'type', displayKind },
            label: translationString(TRANSACTION_FILTER_TYPE_LABELS[displayKind]),
        })),
        status: getOfferedTransactionFilterStatuses(displayKinds).map(status => ({
            filter: { kind: 'status', status },
            label: translationString(TRANSACTION_FILTER_STATUS_LABELS[status]),
        })),
        date: TRANSACTION_FILTER_DATE_PRESETS.map(preset => ({
            filter: { kind: 'date', preset },
            label: translationString(TRANSACTION_FILTER_DATE_LABELS[preset]),
        })),
        labelled: [
            {
                filter: { kind: 'labelled', isLabelled: true },
                label: translationString('TR_TX_FILTER_LABEL_WITH'),
            },
            {
                filter: { kind: 'labelled', isLabelled: false },
                label: translationString('TR_TX_FILTER_LABEL_WITHOUT'),
            },
        ],
    };
};

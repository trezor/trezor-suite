import { useCallback, useState } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation, type TranslationFunction, useTranslation } from '@suite/intl';
import { notificationsActions } from '@suite-common/toast-notifications';
import { getNetwork } from '@suite-common/wallet-config';
import { injectTransactionRetriever } from '@suite-common/wallet-core';
import { type Account, type ExportFileType } from '@suite-common/wallet-types';
import { getTitleForCoinjoinAccount } from '@suite-common/wallet-utils';
import { Dropdown, Note } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ChecksIcon, FileArrowDownIcon, InfoIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { exportTransactionsThunk } from '#src/actions/wallet/exportTransactionsActions';
import {
    type TransactionFilter,
    isTransactionSearchActive,
} from '#src/utils/wallet/transactionFilters';

const NO_FILTERS: readonly TransactionFilter[] = [];

const getDefaultAccountName = (translationString: TranslationFunction, account: Account) => {
    if (account.accountType === 'coinjoin') {
        return translationString(getTitleForCoinjoinAccount(account.symbol));
    }

    return translationString('LABELING_ACCOUNT', {
        networkName: getNetwork(account.symbol).name,
        index: account.index + 1,
    });
};

export interface ExportActionProps {
    accounts: readonly Account[];
    searchQuery: string;
    filters?: readonly TransactionFilter[];
    /** Names the file of an export across accounts; one account's export is named after it. */
    walletName?: string;
}

export const ExportAction = ({
    accounts,
    searchQuery,
    filters = NO_FILTERS,
    walletName,
}: ExportActionProps) => {
    const [isExportRunning, setIsExportRunning] = useState(false);
    const { analytics, dispatch, transactionRetriever } = useServices(
        injectDesktopAnalytics,
        injectDispatch,
        injectTransactionRetriever,
    );
    const { translationString } = useTranslation();

    const runExport = useCallback(
        async (type: ExportFileType) => {
            if (isExportRunning) {
                return;
            }

            const [networkSymbol, ...otherNetworkSymbols] = new Set(
                accounts.map(account => account.symbol),
            );

            // The event is defined for the one network of an export. An export across networks
            // has none, so it is not reported rather than reported with a made-up symbol.
            if (networkSymbol !== undefined && otherNetworkSymbols.length === 0) {
                analytics.report({
                    type: events.accountsTransactionsExportEvent.name,
                    payload: {
                        format: type,
                        symbol: networkSymbol,
                    },
                });
            }

            setIsExportRunning(true);
            try {
                await transactionRetriever.retrieveAll({
                    accountKeys: accounts.map(account => account.key),
                });
                await dispatch(
                    exportTransactionsThunk({
                        accounts: accounts.map(account => ({
                            account,
                            defaultName: getDefaultAccountName(translationString, account),
                        })),
                        walletName,
                        type,
                        filters,
                        searchQuery,
                    }),
                );
            } catch {
                // The error may name accounts or transactions, so none of it is logged.
                console.error('Export transaction failed');
                dispatch(
                    notificationsActions.addToast({
                        type: 'error',
                        error: translationString('TR_EXPORT_FAIL'),
                    }),
                );
            } finally {
                setIsExportRunning(false);
            }
        },
        [
            isExportRunning,
            analytics,
            accounts,
            dispatch,
            transactionRetriever,
            filters,
            searchQuery,
            translationString,
            walletName,
        ],
    );

    const dataTest = '@wallet/accounts/export-transactions';
    const exportTypes = ['csv', 'pdf', 'json'] as const;

    return (
        <Dropdown
            placement={{ position: 'bottom', alignment: 'start' }}
            content={
                isTransactionSearchActive(filters, searchQuery) ? (
                    <Note icon={ChecksIcon}>
                        <Translation id="TR_EXPORT_SEARCH_FILTER_ACTIVE" />
                    </Note>
                ) : (
                    <Note icon={InfoIcon} priority="secondary">
                        <Translation id="TR_EXPORT_SEARCH_FILTER_INACTIVE" />
                    </Note>
                )
            }
            items={exportTypes.map(type => ({
                label: <Translation id="TR_EXPORT_AS" values={{ as: `.${type}` }} />,
                onClick: () => runExport(type),
                'data-testid': `${dataTest}/${type}`,
            }))}
            minWidth={240}
            icon={FileArrowDownIcon}
            isLoading={isExportRunning}
            data-testid={`${dataTest}/dropdown`}
            tooltip={{ content: <Translation id="TR_EXPORT_TO_FILE" />, placement: 'left' }}
        />
    );
};

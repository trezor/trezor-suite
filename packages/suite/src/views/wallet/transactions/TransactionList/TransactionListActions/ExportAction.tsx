import { useCallback, useState } from 'react';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { Translation, useTranslation } from '@suite/intl';
import { notificationsActions } from '@suite-common/toast-notifications';
import { getNetwork } from '@suite-common/wallet-config';
import { fetchAllTransactionsForAccountThunk } from '@suite-common/wallet-core';
import { type Account, type ExportFileType } from '@suite-common/wallet-types';
import { getTitleForCoinjoinAccount, isTrezorConnectBackendType } from '@suite-common/wallet-utils';
import { Dropdown, Note } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { ChecksIcon, FileArrowDownIcon, InfoIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { exportTransactionsThunk } from '#src/actions/wallet/exportTransactionsActions';

export interface ExportActionProps {
    account: Account;
    searchQuery: string;
}

export const ExportAction = ({ account, searchQuery }: ExportActionProps) => {
    const [isExportRunning, setIsExportRunning] = useState(false);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { translationString } = useTranslation();

    const getAccountTitle = useCallback(() => {
        if (account.accountType === 'coinjoin') {
            return translationString(getTitleForCoinjoinAccount(account.symbol));
        }

        return translationString('LABELING_ACCOUNT', {
            networkName: getNetwork(account.symbol).name,
            index: account.index + 1,
        });
    }, [account, translationString]);

    const runExport = useCallback(
        async (type: ExportFileType) => {
            if (isExportRunning) {
                return;
            }

            analytics.report({
                type: events.accountsTransactionsExportEvent.name,
                payload: {
                    format: type,
                    symbol: account.symbol,
                },
            });

            setIsExportRunning(true);
            try {
                // The coinjoin backend already stores every transaction and has nothing to load.
                if (isTrezorConnectBackendType(account.backendType)) {
                    await dispatch(
                        fetchAllTransactionsForAccountThunk({
                            accountKey: account.key,
                            noLoading: true,
                        }),
                    ).unwrap();
                }
                await dispatch(
                    exportTransactionsThunk({
                        account,
                        defaultAccountName: getAccountTitle(),
                        type,
                        searchQuery,
                    }),
                ).unwrap();
            } catch {
                // The error can contain the account key, so it isn't logged.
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
            account,
            dispatch,
            getAccountTitle,
            searchQuery,
            translationString,
        ],
    );

    const dataTest = '@wallet/accounts/export-transactions';
    const exportTypes = ['csv', 'pdf', 'json'] as const;

    return (
        <Dropdown
            placement={{ position: 'bottom', alignment: 'start' }}
            content={
                searchQuery ? (
                    <Note icon={ChecksIcon}>
                        <Translation
                            id={
                                searchQuery
                                    ? 'TR_EXPORT_SEARCH_FILTER_ACTIVE'
                                    : 'TR_EXPORT_SEARCH_FILTER_INACTIVE'
                            }
                        />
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

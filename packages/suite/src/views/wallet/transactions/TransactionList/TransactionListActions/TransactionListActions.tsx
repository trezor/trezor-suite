import { type Dispatch, type SetStateAction, useCallback } from 'react';

import { useTranslation } from '@suite/intl';
import { hasNetworkPotentialFraudTransactions } from '@suite-common/token-definitions';
import { type Account } from '@suite-common/wallet-types';
import { Icon, Input, Row } from '@trezor/components';
import { MagnifyingGlassIcon } from '@trezor/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { type TransactionFilter } from '#src/utils/wallet/transactionFilters';

import { ExportAction } from './ExportAction';
import { FilterAction } from './FilterAction';
import { useTransactionSearchPrefill } from '../useTransactionSearchPrefill';

interface TransactionListActionsProps {
    accounts: readonly Account[];
    /** The networks whose suspicious transactions the list can hide or unblur. */
    symbols: readonly NetworkSymbol[];
    searchQuery: string;
    setSearch: (query: string) => void;
    setSelectedPage: Dispatch<SetStateAction<number>>;
    /** The filters of a list that keeps its search in a search bar of its own. */
    filters?: readonly TransactionFilter[];
    /** Names the file of an export across accounts; one account's export is named after it. */
    walletName?: string;
    isExportable?: boolean;
    isTxFilteringEnabled?: boolean;
    isSearchable?: boolean;
}

export const TransactionListActions = ({
    accounts,
    symbols,
    searchQuery,
    setSearch,
    setSelectedPage,
    filters,
    walletName,
    isExportable = true,
    isTxFilteringEnabled = true,
    isSearchable = true,
}: TransactionListActionsProps) => {
    const { translationString } = useTranslation();

    const onSearch = useCallback(
        (query: string) => {
            setSelectedPage(1);
            setSearch(query);
        },
        [setSearch, setSelectedPage],
    );

    useTransactionSearchPrefill({ isSearchable, onPrefill: onSearch });

    const suspiciousFilterSymbols = symbols.filter(hasNetworkPotentialFraudTransactions);
    // Only an export across accounts has a name of its own; without one a single account names it.
    const isExportOffered = isExportable && (accounts.length === 1 || walletName !== undefined);

    return (
        <Row gap={12}>
            {isSearchable && (
                <Input
                    data-testid="@wallet/accounts/search-icon"
                    placeholder={translationString('TR_SEARCH_TRANSACTIONS')}
                    value={searchQuery}
                    onChange={event => onSearch(event.target.value)}
                    onClear={() => setSearch('')}
                    size="small"
                    leftContent={
                        <Icon
                            as={MagnifyingGlassIcon}
                            intent="neutral"
                            priority="secondary"
                            size={16}
                        />
                    }
                />
            )}
            {isTxFilteringEnabled && suspiciousFilterSymbols.length > 0 && (
                <FilterAction symbols={suspiciousFilterSymbols} />
            )}
            {isExportOffered && (
                <ExportAction
                    accounts={accounts}
                    searchQuery={searchQuery}
                    filters={filters}
                    walletName={walletName}
                />
            )}
        </Row>
    );
};

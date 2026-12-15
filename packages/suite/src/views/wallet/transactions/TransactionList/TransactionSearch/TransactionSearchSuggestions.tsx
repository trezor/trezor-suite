import { Translation } from '@suite/intl';
import { Column, Divider, Icon, Text } from '@trezor/components';
import { MagnifyingGlassIcon } from '@trezor/icons';

import {
    type TransactionFilterOption,
    getTransactionFilterId,
} from '#src/utils/wallet/transactionFilters';

import { TransactionFilterIcon } from './TransactionFilterIcon';
import { TransactionSearchPanelRow } from './TransactionSearchPanelRow';
import { TRANSACTION_FILTER_KIND_LABELS } from './transactionFilterOptions';

type TransactionSearchSuggestionsProps = {
    searchQuery: string;
    suggestions: readonly TransactionFilterOption[];
    activeIndex: number;
    onActiveIndexChange: (index: number) => void;
    onSuggestionSelect: (option: TransactionFilterOption) => void;
    /** Keeps what was typed as the text to search for; the row is the one after the suggestions. */
    onTextSearchSelect: () => void;
};

/** While typing: the filters the words name, and the search for the words themselves. */
export const TransactionSearchSuggestions = ({
    searchQuery,
    suggestions,
    activeIndex,
    onActiveIndexChange,
    onSuggestionSelect,
    onTextSearchSelect,
}: TransactionSearchSuggestionsProps) => (
    <Column gap={4}>
        {suggestions.length > 0 && (
            <>
                <Text
                    typographyStyle="body-xs"
                    intent="neutral"
                    priority="secondary"
                    padding={{ horizontal: 12 }}
                >
                    <Translation id="TR_TX_SEARCH_SUGGESTED_FILTERS" />
                </Text>
                {suggestions.map((option, index) => (
                    <TransactionSearchPanelRow
                        key={getTransactionFilterId(option.filter)}
                        isActive={index === activeIndex}
                        onMouseEnter={() => onActiveIndexChange(index)}
                        onClick={() => onSuggestionSelect(option)}
                        leading={<TransactionFilterIcon filter={option.filter} option={option} />}
                        data-testid={`@wallet/accounts/search/suggestion/${getTransactionFilterId(option.filter)}`}
                    >
                        <Translation
                            id="TR_TX_SEARCH_SUGGESTED_FILTER"
                            values={{
                                kind: (
                                    <Translation
                                        id={TRANSACTION_FILTER_KIND_LABELS[option.filter.kind]}
                                    />
                                ),
                                value: option.label,
                            }}
                        />
                    </TransactionSearchPanelRow>
                ))}
                <Divider margin={{ vertical: 4 }} />
            </>
        )}
        <TransactionSearchPanelRow
            isActive={activeIndex === suggestions.length}
            onMouseEnter={() => onActiveIndexChange(suggestions.length)}
            onClick={onTextSearchSelect}
            leading={
                <Icon as={MagnifyingGlassIcon} size={16} intent="neutral" priority="secondary" />
            }
            data-testid="@wallet/accounts/search/text"
        >
            <Translation id="TR_TX_SEARCH_FOR_TEXT" values={{ query: searchQuery.trim() }} />
        </TransactionSearchPanelRow>
    </Column>
);

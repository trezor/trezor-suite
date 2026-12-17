import { type ChangeEvent, type KeyboardEvent, useRef, useState } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { Box, Icon, Input, Menu, Row, Timerange } from '@trezor/components';
import { MagnifyingGlassIcon, XIcon } from '@trezor/icons';
import { useOnClickOutside } from '@trezor/react-utils';
import { zIndices } from '@trezor/theme';

import { useConnectedDateFnsLocale } from '#src/hooks/suite/useConnectedDateFnsLocale';
import {
    type TransactionFilter,
    type TransactionFilterKind,
    type TransactionFilterOption,
    addTransactionFilter,
    findTransactionFilterDateRange,
    getTransactionFilterId,
    isSingleValueTransactionFilterKind,
    removeTransactionFilter,
    suggestTransactionFilters,
    toggleTransactionFilter,
} from '#src/utils/wallet/transactionFilters';

import { TransactionSearchChip } from './TransactionSearchChip';
import { TransactionSearchKindOptions } from './TransactionSearchKindOptions';
import { TransactionSearchKinds } from './TransactionSearchKinds';
import { TransactionSearchSuggestions } from './TransactionSearchSuggestions';
import {
    type TransactionFilterOptions,
    findTransactionFilterOption,
    getOfferedTransactionFilterKinds,
} from './transactionFilterOptions';

const PANEL_MAX_WIDTH = 600;
const PANEL_MAX_HEIGHT = 420;

type TransactionSearchBarProps = {
    options: TransactionFilterOptions;
    filters: readonly TransactionFilter[];
    searchQuery: string;
    onFiltersChange: (filters: TransactionFilter[]) => void;
    onSearchQueryChange: (searchQuery: string) => void;
};

/**
 * The search of a transaction list. It holds the filters as chips next to the text, and while it
 * is open a panel offers the filters by kind, or the ones the typed words name.
 */
export const TransactionSearchBar = ({
    options,
    filters,
    searchQuery,
    onFiltersChange,
    onSearchQueryChange,
}: TransactionSearchBarProps) => {
    const [isOpen, setIsOpen] = useState(false);
    const [stepKind, setStepKind] = useState<TransactionFilterKind | null>(null);
    const [activeIndex, setActiveIndex] = useState(0);
    const [isPickingRange, setIsPickingRange] = useState(false);

    const containerRef = useRef<HTMLElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    const { translationString } = useTranslation();
    const locale = useConnectedDateFnsLocale();

    const close = () => {
        setIsOpen(false);
        setStepKind(null);
        setIsPickingRange(false);
    };

    useOnClickOutside([containerRef], close);

    const offeredKinds = getOfferedTransactionFilterKinds(options);
    const typedText = searchQuery.trim().toLowerCase();
    const isTyping = typedText !== '';

    // Typing inside a kind narrows its options. Words none of them match are a search again.
    const narrowedStepOptions =
        stepKind === null
            ? []
            : options[stepKind].filter(
                  ({ label, description }) =>
                      label.toLowerCase().includes(typedText) ||
                      description?.toLowerCase().includes(typedText) === true,
              );
    const shownStepKind = !isTyping || narrowedStepOptions.length > 0 ? stepKind : null;
    const suggestions =
        shownStepKind === null
            ? suggestTransactionFilters(
                  offeredKinds.flatMap(kind => options[kind]),
                  searchQuery,
              )
            : [];
    const customRange = findTransactionFilterDateRange(filters);

    const open = () => {
        setIsOpen(true);
        setActiveIndex(0);
    };

    const openStep = (kind: TransactionFilterKind) => {
        setIsOpen(true);
        setStepKind(kind);
        setActiveIndex(0);
        setIsPickingRange(false);
        inputRef.current?.focus();
    };

    const closeStep = () => {
        setStepKind(null);
        setActiveIndex(0);
        inputRef.current?.focus();
    };

    const applyFilter = (filter: TransactionFilter) => {
        onFiltersChange(addTransactionFilter(filters, filter));
        onSearchQueryChange('');
        close();
    };

    const selectOption = ({ filter }: TransactionFilterOption) => {
        onFiltersChange(toggleTransactionFilter(filters, filter));
        // What was typed has narrowed the options and is not a text to search for.
        onSearchQueryChange('');

        if (isSingleValueTransactionFilterKind(filter.kind)) {
            close();
        }
    };

    const clear = () => {
        onFiltersChange([]);
        onSearchQueryChange('');
        inputRef.current?.focus();
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        onSearchQueryChange(event.target.value);
        setIsOpen(true);
        setActiveIndex(0);
    };

    const getRowCount = () => {
        if (shownStepKind !== null) {
            return narrowedStepOptions.length + (shownStepKind === 'date' ? 1 : 0);
        }

        return isTyping ? suggestions.length + 1 : offeredKinds.length;
    };

    const selectActiveRow = () => {
        if (shownStepKind !== null) {
            const option = narrowedStepOptions[activeIndex];

            if (option !== undefined) {
                selectOption(option);
            } else if (shownStepKind === 'date') {
                setIsPickingRange(true);
            }

            return;
        }

        if (isTyping) {
            const suggestion = suggestions[activeIndex];

            if (suggestion !== undefined) {
                applyFilter(suggestion.filter);
            } else {
                close();
            }

            return;
        }

        const kind = offeredKinds[activeIndex];

        if (kind !== undefined) {
            openStep(kind);
        }
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        switch (event.key) {
            case 'ArrowDown':
            case 'ArrowUp': {
                event.preventDefault();

                if (!isOpen) {
                    open();

                    return;
                }

                const rowCount = getRowCount();
                const step = event.key === 'ArrowDown' ? 1 : -1;

                if (rowCount > 0) {
                    setActiveIndex(index => (index + step + rowCount) % rowCount);
                }

                return;
            }
            case 'Enter':
                event.preventDefault();

                if (isOpen) {
                    selectActiveRow();
                }

                return;
            case 'Escape':
                if (stepKind !== null) {
                    closeStep();
                } else {
                    close();
                }

                return;
            case 'Backspace': {
                const lastFilter = filters.at(-1);

                if (searchQuery === '' && lastFilter !== undefined) {
                    onFiltersChange(removeTransactionFilter(filters, lastFilter));
                }

                return;
            }
            default:
        }
    };

    const handleRangeSubmit = (startDate: Date, endDate: Date) => {
        applyFilter({
            kind: 'date',
            range: { from: startDate.getTime(), to: endDate.getTime() },
        });
    };

    const hasSearch = filters.length > 0 || searchQuery !== '';

    return (
        <Box ref={containerRef} position={{ type: 'relative' }}>
            <Box
                backgroundColor="elementFillField"
                borderRadius={12}
                borderWidth={1}
                borderOffset={-1}
                borderColor={isOpen ? 'elementBorderFieldFocused' : 'elementBorderField'}
                cursor="text"
                onClick={() => inputRef.current?.focus()}
            >
                <Row gap={8} flexWrap="wrap" padding={{ vertical: 8, left: 16, right: 12 }}>
                    <Icon
                        as={MagnifyingGlassIcon}
                        size={20}
                        intent="neutral"
                        priority="secondary"
                    />
                    {filters.map(filter => (
                        <TransactionSearchChip
                            key={getTransactionFilterId(filter)}
                            filter={filter}
                            option={findTransactionFilterOption(options, filter)}
                            onEdit={() => openStep(filter.kind)}
                            onRemove={() =>
                                onFiltersChange(removeTransactionFilter(filters, filter))
                            }
                        />
                    ))}
                    <Box flex="1" minWidth={160}>
                        <Input
                            isClean
                            size="small"
                            innerRef={inputRef}
                            value={searchQuery}
                            placeholder={translationString(
                                filters.length > 0
                                    ? 'TR_TX_SEARCH_PLACEHOLDER_WITH_FILTERS'
                                    : 'TR_TX_SEARCH_PLACEHOLDER',
                            )}
                            onChange={handleChange}
                            onFocus={open}
                            onKeyDown={handleKeyDown}
                            data-testid="@wallet/accounts/search-icon"
                        />
                    </Box>
                    {hasSearch && (
                        <Box
                            as="button"
                            type="button"
                            cursor="pointer"
                            padding={4}
                            borderRadius={8}
                            backgroundColorOnHover="elementFillNeutralSofter"
                            aria-label={translationString('TR_CLEAR_ALL')}
                            onClick={clear}
                            data-testid="@wallet/accounts/search/clear"
                        >
                            <Icon as={XIcon} size={16} intent="neutral" />
                        </Box>
                    )}
                </Row>
            </Box>
            {isOpen && (
                <Box
                    position={{ type: 'absolute', top: '100%', left: 0 }}
                    margin={{ top: 4 }}
                    width="100%"
                    maxWidth={isPickingRange ? undefined : PANEL_MAX_WIDTH}
                    zIndex={zIndices.popover}
                    data-testid="@wallet/accounts/search/panel"
                >
                    {isPickingRange ? (
                        <Timerange
                            startDate={customRange ? new Date(customRange.from) : undefined}
                            endDate={customRange ? new Date(customRange.to) : undefined}
                            onSubmit={handleRangeSubmit}
                            onCancel={() => setIsPickingRange(false)}
                            ctaSubmit={<Translation id="TR_CONFIRM" />}
                            ctaCancel={<Translation id="TR_CANCEL" />}
                            locale={locale}
                        />
                    ) : (
                        <Menu
                            maxHeight={PANEL_MAX_HEIGHT}
                            content={
                                <>
                                    {shownStepKind !== null && (
                                        <TransactionSearchKindOptions
                                            kind={shownStepKind}
                                            options={narrowedStepOptions}
                                            filters={filters}
                                            activeIndex={activeIndex}
                                            onActiveIndexChange={setActiveIndex}
                                            onOptionSelect={selectOption}
                                            onBack={closeStep}
                                            onCustomRangeSelect={() => setIsPickingRange(true)}
                                        />
                                    )}
                                    {shownStepKind === null && isTyping && (
                                        <TransactionSearchSuggestions
                                            searchQuery={searchQuery}
                                            suggestions={suggestions}
                                            activeIndex={activeIndex}
                                            onActiveIndexChange={setActiveIndex}
                                            onSuggestionSelect={({ filter }) => applyFilter(filter)}
                                            onTextSearchSelect={close}
                                        />
                                    )}
                                    {shownStepKind === null && !isTyping && (
                                        <TransactionSearchKinds
                                            kinds={offeredKinds}
                                            activeIndex={activeIndex}
                                            onActiveIndexChange={setActiveIndex}
                                            onKindSelect={openStep}
                                        />
                                    )}
                                </>
                            }
                        />
                    )}
                </Box>
            )}
        </Box>
    );
};

import { Translation } from '@suite/intl';
import { Box, Checkbox, Column, Divider, Icon, Row, Text } from '@trezor/components';
import { CalendarBlankIcon, CaretLeftIcon, CheckIcon } from '@trezor/icons';

import {
    type TransactionFilter,
    type TransactionFilterKind,
    type TransactionFilterOption,
    findTransactionFilterDateRange,
    getTransactionFilterId,
    hasTransactionFilter,
    isSingleValueTransactionFilterKind,
} from '#src/utils/wallet/transactionFilters';

import { TransactionFilterIcon } from './TransactionFilterIcon';
import { TransactionSearchPanelRow } from './TransactionSearchPanelRow';
import { TRANSACTION_FILTER_KIND_LABELS } from './transactionFilterOptions';

type TransactionSearchKindOptionsProps = {
    kind: TransactionFilterKind;
    options: readonly TransactionFilterOption[];
    filters: readonly TransactionFilter[];
    activeIndex: number;
    onActiveIndexChange: (index: number) => void;
    onOptionSelect: (option: TransactionFilterOption) => void;
    onBack: () => void;
    /** Opens the calendar; the row is the one after the options. */
    onCustomRangeSelect: () => void;
};

/** The values of one filter kind: ticked for kinds that take several, picked for the others. */
export const TransactionSearchKindOptions = ({
    kind,
    options,
    filters,
    activeIndex,
    onActiveIndexChange,
    onOptionSelect,
    onBack,
    onCustomRangeSelect,
}: TransactionSearchKindOptionsProps) => {
    const isSingleValue = isSingleValueTransactionFilterKind(kind);
    const hasCustomRange = findTransactionFilterDateRange(filters) !== undefined;

    return (
        <Column gap={4}>
            <Row gap={8} padding={{ horizontal: 8, bottom: 4 }}>
                <Box
                    as="button"
                    type="button"
                    cursor="pointer"
                    padding={4}
                    borderRadius={4}
                    backgroundColorOnHover="elementFillNeutralSofter"
                    onClick={onBack}
                    data-testid="@wallet/accounts/search/back"
                >
                    <Icon as={CaretLeftIcon} size={16} intent="neutral" />
                </Box>
                <Text typographyStyle="body-sm-strong">
                    <Translation id={TRANSACTION_FILTER_KIND_LABELS[kind]} />
                </Text>
            </Row>
            <Column>
                {options.map((option, index) => {
                    const isSelected = hasTransactionFilter(filters, option.filter);
                    const optionIcon =
                        kind === 'account' || kind === 'network' || kind === 'asset' ? (
                            <TransactionFilterIcon filter={option.filter} option={option} />
                        ) : null;

                    return (
                        <TransactionSearchPanelRow
                            key={getTransactionFilterId(option.filter)}
                            isActive={index === activeIndex}
                            onMouseEnter={() => onActiveIndexChange(index)}
                            onClick={() => onOptionSelect(option)}
                            leading={
                                <Row gap={8} flex="0 0 auto">
                                    {isSingleValue ? (
                                        <Box width={16} height={16}>
                                            {isSelected && (
                                                <Icon as={CheckIcon} size={16} intent="brand" />
                                            )}
                                        </Box>
                                    ) : (
                                        // The row takes the click, so the box only shows the state.
                                        <Box pointerEvents="none">
                                            <Checkbox isChecked={isSelected} onChange={() => {}} />
                                        </Box>
                                    )}
                                    {optionIcon}
                                </Row>
                            }
                            trailing={
                                option.description !== undefined ? (
                                    <Text
                                        typographyStyle="body-xs"
                                        intent="neutral"
                                        priority="secondary"
                                        textWrap="nowrap"
                                    >
                                        {option.description}
                                    </Text>
                                ) : undefined
                            }
                            data-testid={`@wallet/accounts/search/option/${getTransactionFilterId(option.filter)}`}
                        >
                            {option.label}
                        </TransactionSearchPanelRow>
                    );
                })}
                {options.length === 0 && (
                    <Text
                        as="div"
                        typographyStyle="body-sm"
                        intent="neutral"
                        priority="secondary"
                        padding={{ vertical: 8, horizontal: 12 }}
                    >
                        <Translation id="TR_NO_SEARCH_RESULTS" />
                    </Text>
                )}
            </Column>
            {kind === 'date' && (
                <>
                    <Divider margin={{ vertical: 4 }} />
                    <TransactionSearchPanelRow
                        isActive={activeIndex === options.length}
                        onMouseEnter={() => onActiveIndexChange(options.length)}
                        onClick={onCustomRangeSelect}
                        leading={
                            <Icon
                                as={hasCustomRange ? CheckIcon : CalendarBlankIcon}
                                size={16}
                                intent={hasCustomRange ? 'brand' : 'neutral'}
                            />
                        }
                        data-testid="@wallet/accounts/search/custom-range"
                    >
                        <Translation id="TR_TX_SEARCH_CUSTOM_RANGE" />
                    </TransactionSearchPanelRow>
                </>
            )}
        </Column>
    );
};

import { Translation } from '@suite/intl';
import {
    Button,
    Checkbox,
    Column,
    Divider,
    Menu,
    Popover,
    Row,
    Text,
    TextButton,
} from '@trezor/components';
import { CaretDownIcon } from '@trezor/icons';

import {
    type TransactionFilter,
    type TransactionFilterKind,
    type TransactionFilterOption,
    getTransactionFilterId,
    hasTransactionFilter,
    toggleTransactionFilter,
} from '#src/utils/wallet/transactionFilters';

import { TransactionFilterIcon, getTransactionFilterKindIcon } from './TransactionFilterIcon';
import { TRANSACTION_FILTER_KIND_LABELS } from './transactionFilterOptions';

const MENU_MIN_WIDTH = 260;
const MENU_MAX_HEIGHT = 360;

type TransactionFilterChipProps = {
    kind: TransactionFilterKind;
    options: readonly TransactionFilterOption[];
    filters: readonly TransactionFilter[];
    onFiltersChange: (filters: TransactionFilter[]) => void;
};

/** One filter kind as a button: it opens the values to tick and names the ticked ones. */
export const TransactionFilterChip = ({
    kind,
    options,
    filters,
    onFiltersChange,
}: TransactionFilterChipProps) => {
    const selectedOptions = options.filter(option => hasTransactionFilter(filters, option.filter));
    const [firstSelectedOption] = selectedOptions;
    const isAnySelected = firstSelectedOption !== undefined;
    const dataTestId = `@wallet/accounts/filter/${kind}`;

    const clear = () => onFiltersChange(filters.filter(filter => filter.kind !== kind));

    return (
        <Popover
            placement={{ position: 'bottom', alignment: 'start' }}
            content={
                <Menu
                    minWidth={MENU_MIN_WIDTH}
                    maxHeight={MENU_MAX_HEIGHT}
                    content={
                        <Column gap={12}>
                            <Row justifyContent="space-between" gap={16}>
                                <Text typographyStyle="body-md-strong">
                                    <Translation id={TRANSACTION_FILTER_KIND_LABELS[kind]} />
                                </Text>
                                <TextButton
                                    size="small"
                                    isDisabled={!isAnySelected}
                                    onClick={clear}
                                    data-testid={`${dataTestId}/clear`}
                                >
                                    <Translation id="TR_CLEAR_ALL" />
                                </TextButton>
                            </Row>
                            <Divider margin={{ vertical: 0 }} />
                            {options.map(option => (
                                <Checkbox
                                    key={getTransactionFilterId(option.filter)}
                                    isChecked={hasTransactionFilter(filters, option.filter)}
                                    onChange={() =>
                                        onFiltersChange(
                                            toggleTransactionFilter(filters, option.filter),
                                        )
                                    }
                                    verticalAlignment="center"
                                    data-testid={`${dataTestId}/option/${getTransactionFilterId(option.filter)}`}
                                >
                                    <Row gap={8}>
                                        {kind !== 'type' && (
                                            <TransactionFilterIcon
                                                filter={option.filter}
                                                option={option}
                                            />
                                        )}
                                        <Text typographyStyle="body-sm" textWrap="nowrap">
                                            {option.label}
                                        </Text>
                                        {option.description !== undefined && (
                                            <Text
                                                typographyStyle="body-xs"
                                                intent="neutral"
                                                priority="secondary"
                                                textWrap="nowrap"
                                            >
                                                {option.description}
                                            </Text>
                                        )}
                                    </Row>
                                </Checkbox>
                            ))}
                        </Column>
                    }
                />
            }
        >
            <Button
                size="small"
                intent={isAnySelected ? 'brand' : 'neutral'}
                priority="secondary"
                iconLeft={getTransactionFilterKindIcon(kind)}
                iconRight={CaretDownIcon}
                data-testid={dataTestId}
            >
                {!isAnySelected && <Translation id={TRANSACTION_FILTER_KIND_LABELS[kind]} />}
                {isAnySelected && selectedOptions.length === 1 && firstSelectedOption.label}
                {isAnySelected && selectedOptions.length > 1 && (
                    <Translation
                        id="TR_TX_FILTER_SELECTED_MORE"
                        values={{
                            value: firstSelectedOption.label,
                            count: selectedOptions.length - 1,
                        }}
                    />
                )}
            </Button>
        </Popover>
    );
};

import { type MouseEvent } from 'react';

import { Translation, useTranslation } from '@suite/intl';
import { Box, Icon, Row, Text } from '@trezor/components';
import { XIcon } from '@trezor/icons';

import {
    type TransactionFilter,
    type TransactionFilterOption,
} from '#src/utils/wallet/transactionFilters';

import { TransactionFilterIcon } from './TransactionFilterIcon';
import { TransactionFilterValue } from './TransactionFilterValue';
import { TRANSACTION_FILTER_KIND_LABELS } from './transactionFilterOptions';

type TransactionSearchChipProps = {
    filter: TransactionFilter;
    option?: TransactionFilterOption;
    /** Opens the options of the filter's kind. */
    onEdit: () => void;
    onRemove: () => void;
};

/** A filter the search bar holds: its kind, its value and a button that removes it. */
export const TransactionSearchChip = ({
    filter,
    option,
    onEdit,
    onRemove,
}: TransactionSearchChipProps) => {
    const { translationString } = useTranslation();

    const handleRemove = (event: MouseEvent) => {
        // The chip itself opens the filter's options, which removing must not do.
        event.stopPropagation();
        onRemove();
    };

    return (
        <Box
            backgroundColor="elementFillNeutralSoft"
            backgroundColorOnHover="elementFillNeutralSofter"
            borderRadius={8}
            cursor="pointer"
            onClick={onEdit}
            data-testid={`@wallet/accounts/search/chip/${filter.kind}`}
        >
            <Row gap={4} padding={{ left: 8, right: 4, vertical: 4 }}>
                <TransactionFilterIcon filter={filter} option={option} />
                <Text typographyStyle="body-xs" intent="neutral" priority="secondary">
                    <Translation id={TRANSACTION_FILTER_KIND_LABELS[filter.kind]} />
                </Text>
                <Text typographyStyle="body-sm-strong" intent="neutral" textWrap="nowrap">
                    <TransactionFilterValue filter={filter} option={option} />
                </Text>
                <Box
                    as="button"
                    type="button"
                    cursor="pointer"
                    padding={4}
                    borderRadius={4}
                    backgroundColorOnHover="elementFillNeutralSoft"
                    aria-label={translationString('TR_TX_SEARCH_REMOVE_FILTER')}
                    onClick={handleRemove}
                    data-testid={`@wallet/accounts/search/chip/${filter.kind}/remove`}
                >
                    <Icon as={XIcon} size={12} intent="neutral" priority="secondary" />
                </Box>
            </Row>
        </Box>
    );
};

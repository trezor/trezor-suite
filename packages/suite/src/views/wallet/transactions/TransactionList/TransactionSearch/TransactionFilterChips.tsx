import { Row } from '@trezor/components';

import {
    type TransactionFilter,
    type TransactionFilterKind,
} from '#src/utils/wallet/transactionFilters';

import { TransactionFilterChip } from './TransactionFilterChip';
import {
    type TransactionFilterOptions,
    getOfferedTransactionFilterKinds,
} from './transactionFilterOptions';

// The filters worth one click. The search bar offers these and the rest.
const CHIP_KINDS: readonly TransactionFilterKind[] = ['account', 'network', 'asset', 'type'];

type TransactionFilterChipsProps = {
    options: TransactionFilterOptions;
    filters: readonly TransactionFilter[];
    onFiltersChange: (filters: TransactionFilter[]) => void;
};

export const TransactionFilterChips = ({
    options,
    filters,
    onFiltersChange,
}: TransactionFilterChipsProps) => {
    const offeredKinds = getOfferedTransactionFilterKinds(options);

    return (
        <Row gap={8} flexWrap="wrap">
            {CHIP_KINDS.filter(kind => offeredKinds.includes(kind)).map(kind => (
                <TransactionFilterChip
                    key={kind}
                    kind={kind}
                    options={options[kind]}
                    filters={filters}
                    onFiltersChange={onFiltersChange}
                />
            ))}
        </Row>
    );
};

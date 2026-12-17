import { FormattedDate } from '#src/components/suite/FormattedDate';
import {
    type TransactionFilter,
    type TransactionFilterOption,
} from '#src/utils/wallet/transactionFilters';

type TransactionFilterValueProps = {
    filter: TransactionFilter;
    option?: TransactionFilterOption;
};

/** What a filter is set to, as a chip names it: "Bitcoin", "Last 7 days" or a range of days. */
export const TransactionFilterValue = ({ filter, option }: TransactionFilterValueProps) => {
    if (filter.kind === 'date' && 'range' in filter) {
        return (
            <>
                <FormattedDate value={filter.range.from} date month="short" />
                {' – '}
                <FormattedDate value={filter.range.to} date month="short" />
            </>
        );
    }

    return option?.label ?? null;
};

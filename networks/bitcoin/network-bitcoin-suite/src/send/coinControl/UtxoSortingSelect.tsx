import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { type UtxoSorting } from '@suite-common/wallet-types';
import { Select } from '@trezor/components';

const sortingOptions: { value: UtxoSorting; label: ReactNode }[] = [
    { value: 'newestFirst', label: <Translation id="TR_NEWEST_FIRST" /> },
    { value: 'oldestFirst', label: <Translation id="TR_OLDEST_FIRST" /> },
    { value: 'smallestFirst', label: <Translation id="TR_SMALLEST_FIRST" /> },
    { value: 'largestFirst', label: <Translation id="TR_LARGEST_FIRST" /> },
];

type UtxoSortingSelectProps = {
    utxoSorting?: UtxoSorting;
    selectUtxoSorting: (sorting: UtxoSorting) => void;
};

export const UtxoSortingSelect = ({ utxoSorting, selectUtxoSorting }: UtxoSortingSelectProps) => {
    const selectedOption = sortingOptions.find(option => option.value === utxoSorting);

    return (
        <Select
            options={sortingOptions}
            value={selectedOption}
            onChange={({ value }) => selectUtxoSorting(value)}
            size="small"
            width={240}
            data-testid="@coin-control/utxo-sorting-select"
        />
    );
};

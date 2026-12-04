import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { selectHasExperimentalFeature } from '@suite/settings';
import { type UtxoSorting } from '@suite-common/wallet-types';
import { type Option, Select } from '@trezor/components';

import { useSelector } from '#src/hooks/suite/useSelector';
import { useSendFormContext } from '#src/hooks/wallet/useSendForm';

type SortingOption = { value: UtxoSorting; label: ReactNode };

const sortingOptions: SortingOption[] = [
    { value: 'newestFirst', label: <Translation id="TR_NEWEST_FIRST" /> },
    { value: 'oldestFirst', label: <Translation id="TR_OLDEST_FIRST" /> },
    { value: 'smallestFirst', label: <Translation id="TR_SMALLEST_FIRST" /> },
    { value: 'largestFirst', label: <Translation id="TR_LARGEST_FIRST" /> },
];

const sortingOptionsWithExposure: SortingOption[] = [
    ...sortingOptions,
    { value: 'exposedFirst', label: <Translation id="TR_EXPOSED_FIRST" /> },
];

export const UtxoSortingSelect = () => {
    const {
        utxoSelection: { utxoSorting, selectUtxoSorting },
    } = useSendFormContext();

    const isKeyExposureEnabled = useSelector(
        selectHasExperimentalFeature('quantum-aware-coin-selection'),
    );

    // Keep the option around while it is the active sorting, so turning the experimental feature
    // off does not leave a draft with an unlabelled selection. Both branches are module constants,
    // so the Select's options keep a stable identity across renders.
    const options =
        isKeyExposureEnabled || utxoSorting === 'exposedFirst'
            ? sortingOptionsWithExposure
            : sortingOptions;
    const selectedOption = options.find(option => option.value === utxoSorting);

    const handleChange = ({ value }: Option) => selectUtxoSorting(value);

    return (
        <Select
            options={options}
            value={selectedOption}
            onChange={handleChange}
            size="small"
            width={240}
            data-testid="@coin-control/utxo-sorting-select"
        />
    );
};

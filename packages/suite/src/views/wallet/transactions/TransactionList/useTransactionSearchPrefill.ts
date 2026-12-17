import { useEffect } from 'react';

import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { setTransactionHistoryPrefill } from '#src/actions/suite/suiteActions';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectTransactionHistoryPrefill } from '#src/selectors/suite/suiteSelectors';

type UseTransactionSearchPrefillParams = {
    /** A list that cannot be searched leaves the text for the next one that can. */
    isSearchable: boolean;
    onPrefill: (searchQuery: string) => void;
};

/**
 * Takes the text another screen left for the transaction search, such as the token a row of the
 * token list asks to see the history of. The text is taken once, by the first list that shows up.
 */
export const useTransactionSearchPrefill = ({
    isSearchable,
    onPrefill,
}: UseTransactionSearchPrefillParams) => {
    const transactionHistoryPrefill = useSelector(selectTransactionHistoryPrefill);
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        if (isSearchable && transactionHistoryPrefill) {
            onPrefill(transactionHistoryPrefill);
            dispatch(setTransactionHistoryPrefill(''));
        }
    }, [isSearchable, transactionHistoryPrefill, onPrefill, dispatch]);
};

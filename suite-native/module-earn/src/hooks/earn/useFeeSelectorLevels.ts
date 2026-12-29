import { useEffect } from 'react';

import { transactionManagementActions } from '@suite-native/transaction-management';
import { useServices } from '@trezor/dependency-injection';
import { type GeneralPrecomposedLevels } from '@trezor/network-module-suite-common-types';
import { injectDispatch } from '@trezor/redux-utils';

type UseFeeSelectorLevelsParams = {
    /** Must keep its identity while the levels are the same: every new one is published. */
    feeLevels: GeneralPrecomposedLevels;
    /** Leaves the published levels as they are. */
    isPaused: boolean;
};

// The fee selector reads its levels from the send state. A flow that prices its own transaction
// publishes them there, and takes them away when it is left.
export const useFeeSelectorLevels = ({ feeLevels, isPaused }: UseFeeSelectorLevelsParams) => {
    const { dispatch } = useServices(injectDispatch);

    useEffect(() => {
        if (isPaused) return;

        dispatch(transactionManagementActions.storeFeeLevels({ feeLevels }));
    }, [dispatch, feeLevels, isPaused]);

    useEffect(
        () => () => {
            dispatch(transactionManagementActions.clearFeeLevels());
        },
        [dispatch],
    );
};

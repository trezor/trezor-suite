import { useCallback } from 'react';

import { transactionNotPreparedAlert, useShowYieldAlert } from './useShowYieldAlert';
import { type PreparedYieldDepositAction } from './useYieldDepositFees';

type UseYieldDepositSubmitParams = {
    amount: string | undefined;
    onActionReady: (preparedAction: PreparedYieldDepositAction) => void;
    preparedAction: PreparedYieldDepositAction | null;
};

export const useYieldDepositSubmit = ({
    amount,
    onActionReady,
    preparedAction,
}: UseYieldDepositSubmitParams) => {
    const showYieldAlert = useShowYieldAlert();

    const handleSubmitDeposit = useCallback(() => {
        if (!preparedAction || preparedAction.amount !== amount) {
            showYieldAlert(transactionNotPreparedAlert);

            return;
        }

        onActionReady(preparedAction);
    }, [amount, onActionReady, preparedAction, showYieldAlert]);

    return { handleSubmitDeposit };
};

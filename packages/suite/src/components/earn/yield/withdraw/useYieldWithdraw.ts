import { useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import { type YieldDtoV2 } from '@suite-common/earn-stablecoin-api';
import {
    type YieldFlowCompleteValue,
    type YieldRootState,
    type YieldWithdrawOperation,
    getYieldWithdrawCompletedValues,
    selectYieldWithdrawOperation,
    yieldActions,
} from '@suite-common/wallet-core';
import { type Account } from '@suite-common/wallet-types';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { type YieldFlowContextValues, useYieldFlow } from '../hooks/useYieldFlow';

type UseYieldWithdrawProps = {
    account: Account;
    vault: YieldDtoV2;
};

export type YieldWithdrawContextValues = Omit<YieldFlowContextValues, 'flowType'> & {
    operation: YieldWithdrawOperation;
    completedInput: YieldFlowCompleteValue;
    completedOutput: YieldFlowCompleteValue;
    toggleWithdrawOperation: () => void;
    selectMaxWithdraw: () => void;
    isMaxWithdrawInfoVisible: boolean;
};

export const useYieldWithdraw = ({
    account,
    vault,
}: UseYieldWithdrawProps): YieldWithdrawContextValues | null => {
    const { dispatch } = useServices(injectDispatch);
    const [isMaxWithdrawSelectionPending, setIsMaxWithdrawSelectionPending] = useState(false);
    const [maxWithdrawInfoAmount, setMaxWithdrawInfoAmount] = useState<string | null>(null);

    const flowResult = useYieldFlow({
        account,
        vault,
        flowType: 'withdraw',
    });
    const {
        token,
        receiptToken,
        withdrawalLimit,
        maxAmount,
        setMaxAmount,
        liveAmount,
        flow,
        flowKey,
    } = flowResult;
    const operation = useSelector((state: YieldRootState) =>
        selectYieldWithdrawOperation(state, flowKey),
    );

    const setOperation = useCallback(
        (nextOperation: YieldWithdrawOperation) =>
            dispatch(
                yieldActions.setWithdrawOperation({
                    flowType: 'withdraw',
                    flowKey,
                    operation: nextOperation,
                }),
            ),
        [dispatch, flowKey],
    );

    const toggleWithdrawOperation = useCallback(() => {
        setIsMaxWithdrawSelectionPending(false);
        setMaxWithdrawInfoAmount(null);
        setOperation(operation === 'redeem' ? 'withdraw' : 'redeem');
    }, [operation, setOperation]);

    // A partial withdrawal requests the exact amount of the underlying token. A full
    // withdrawal redeems all shares so it also includes yield earned before settlement.
    const maxOperation = withdrawalLimit.type === 'partial' ? 'withdraw' : 'redeem';
    const selectMaxWithdraw = () => {
        if (operation === maxOperation) {
            setMaxAmount(maxAmount);

            return;
        }

        setIsMaxWithdrawSelectionPending(true);
        setOperation(maxOperation);
    };

    // The form resets on unit changes, so wait for the requested unit before filling Max.
    useEffect(() => {
        if (!isMaxWithdrawSelectionPending || flow.currentStep !== 'action') return;

        if (operation === maxOperation && withdrawalLimit.type !== 'unavailable') {
            setMaxAmount(maxAmount);
            setMaxWithdrawInfoAmount(operation === 'redeem' ? maxAmount : null);
        }

        setIsMaxWithdrawSelectionPending(false);
    }, [
        flow.currentStep,
        isMaxWithdrawSelectionPending,
        maxAmount,
        maxOperation,
        operation,
        setMaxAmount,
        withdrawalLimit.type,
    ]);

    useEffect(() => {
        if (maxWithdrawInfoAmount !== null && liveAmount !== maxWithdrawInfoAmount) {
            setMaxWithdrawInfoAmount(null);
        }
    }, [liveAmount, maxWithdrawInfoAmount]);

    if (!token || !receiptToken) {
        return null;
    }

    const { completedAmount, completedReceivedAmount, unwrappedAmount } = flowResult;
    const { input: completedInput, output: completedOutput } = getYieldWithdrawCompletedValues({
        networkSymbol: account.symbol,
        operation,
        completedAmount,
        completedReceivedAmount,
        unwrappedAmount,
        token,
        receiptToken,
        pricePerShareState: vault.state?.pricePerShareState,
    });

    return {
        ...flowResult,
        operation,
        token,
        receiptToken,
        vault,
        completedInput,
        completedOutput,
        toggleWithdrawOperation,
        selectMaxWithdraw,
        isMaxWithdrawInfoVisible: maxWithdrawInfoAmount !== null,
    };
};

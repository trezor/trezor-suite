import { useCallback, useEffect, useMemo, useState } from 'react';

import { useIsFocused, useNavigation } from '@react-navigation/native';

import { type WrappedNativeFlowType, useEvmPendingTxStatus } from '@suite-common/wallet-core';
import { type Account, type AccountKey } from '@suite-common/wallet-types';
import {
    type StackNavigationProps,
    type WrappedNativeTokenPendingTxParams,
    type WrappedNativeTokenStackParamList,
    type WrappedNativeTokenStackRoutes,
} from '@suite-native/navigation';

import { useWrappedNativeFlowAnalytics } from './useWrappedNativeFlowAnalytics';
import { useWrappedNativeFlowResolutionAnalytics } from './useWrappedNativeFlowResolutionAnalytics';
import { type PreparedWrappedNativeTokenAction } from './useWrappedNativeTokenFees';
import { useWrappedNativeTxSimulation } from './useWrappedNativeTxSimulation';
import { wrappedNativeTokenFlowRoutes } from '../../utils/earn/wrappedNativeTokenFlowRoutes';
import { useYieldPendingTransaction } from '../yield/useYieldPendingTransaction';

type UseStandaloneWrappedNativeFlowParams = {
    account: Account | null;
    accountKey: AccountKey;
    amountValue: string | undefined;
    flowType: WrappedNativeFlowType;
    isDisabled: boolean;
    pendingParam: WrappedNativeTokenPendingTxParams | undefined;
    preparedAction: PreparedWrappedNativeTokenAction | null;
};

type NavigationProps = StackNavigationProps<
    WrappedNativeTokenStackParamList,
    WrappedNativeTokenStackRoutes.WrapNativeToken | WrappedNativeTokenStackRoutes.UnwrapNativeToken
>;

export const useStandaloneWrappedNativeFlow = ({
    account,
    accountKey,
    amountValue,
    flowType,
    isDisabled,
    pendingParam,
    preparedAction,
}: UseStandaloneWrappedNativeFlowParams) => {
    const navigation = useNavigation<NavigationProps>();
    const isFocused = useIsFocused();

    const [hasFlowFailed, setHasFlowFailed] = useState(false);

    const networkSymbol = account?.symbol;
    const { reportMaxSelected, reportSimulation, reportSubmit } = useWrappedNativeFlowAnalytics({
        flowType,
        networkSymbol,
    });

    const { status: pendingStatus, speedUpTx } = useEvmPendingTxStatus(
        account,
        pendingParam?.txid ?? null,
        flowType,
        pendingParam?.nonce,
    );
    const pendingTransaction = useMemo(
        () =>
            pendingParam && {
                ...pendingParam,
                type: flowType,
                txid: speedUpTx?.txid ?? pendingParam.txid,
                fee: speedUpTx?.fee ?? pendingParam.fee,
            },
        [flowType, pendingParam, speedUpTx],
    );

    useWrappedNativeFlowResolutionAnalytics({
        flowType,
        networkSymbol,
        status: pendingStatus,
        txid: pendingParam?.txid ?? null,
        submittedAt: pendingParam?.submittedAt,
    });

    const {
        displayedPendingTransaction,
        isSheetPresented,
        pendingBottomSheetRef,
        pendingModalProps,
    } = useYieldPendingTransaction({
        accountKey,
        isFocused,
        // A confirmed transaction closes the sheet before the screen is replaced.
        pendingTransaction: pendingStatus === 'confirmed' ? undefined : pendingTransaction,
        transactionType: flowType,
    });

    useEffect(() => {
        if (!pendingParam) {
            return;
        }

        if (pendingStatus === 'confirmed') {
            // Wait for sheet dismissal to avoid a Fabric crash (see useYieldPendingSheet).
            if (isSheetPresented) {
                return;
            }

            navigation.replace(wrappedNativeTokenFlowRoutes[flowType].complete, {
                accountKey,
                amount: pendingParam.amount,
            });

            return;
        }

        if (pendingStatus === 'failed') {
            setHasFlowFailed(true);
            navigation.setParams({ pendingTransaction: undefined });
        }
    }, [accountKey, flowType, isSheetPresented, navigation, pendingParam, pendingStatus]);

    const handleSubmitStart = useCallback(() => {
        setHasFlowFailed(false);
        reportSubmit();
    }, [reportSubmit]);

    const handleSimulationConfirmed = useCallback(
        (preparedTx: PreparedWrappedNativeTokenAction) => {
            navigation.navigate(wrappedNativeTokenFlowRoutes[flowType].review, {
                accountKey,
                amount: preparedTx.amount,
                unsignedTransaction: preparedTx.unsignedTransaction,
            });
        },
        [accountKey, flowType, navigation],
    );

    const {
        handleCancelSimulation: cancelSimulation,
        handleConfirmSimulation: confirmSimulation,
        handleSubmit,
        isDeviceNotConnectedVisible,
        isFirmwareOutdatedVisible,
        preparedTx,
        simulationBottomSheetRef,
    } = useWrappedNativeTxSimulation({
        amountValue,
        isDisabled,
        onConfirm: handleSimulationConfirmed,
        onSubmit: handleSubmitStart,
        preparedAction,
    });

    const handleConfirmSimulation = useCallback(() => {
        reportSimulation('continue');
        confirmSimulation();
    }, [confirmSimulation, reportSimulation]);

    const handleCancelSimulation = useCallback(() => {
        reportSimulation('cancel');
        cancelSimulation();
    }, [cancelSimulation, reportSimulation]);

    return {
        displayedPendingTransaction,
        handleCancelSimulation,
        handleConfirmSimulation,
        handleSubmit,
        hasFlowFailed,
        isDeviceNotConnectedVisible,
        isFirmwareOutdatedVisible,
        pendingBottomSheetRef,
        pendingModalProps,
        preparedTx,
        reportMaxSelected,
        simulationBottomSheetRef,
    };
};

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { createWeakMapSelector } from '@trezor/redux-utils';

import { type FeesRootState, selectConvertedNetworkFeeInfo } from '../fees/feesReducer';
import { isWrappedNativeFlowSupported } from './utils/yieldDeviceUtils';
import { getYieldGasReserve } from './utils/yieldGasReserve';
import {
    type YieldRootState,
    type YieldSessionState,
    type YieldTxReviewState,
    getYieldSessionKey,
    initialStablecoinYieldSessionState,
} from './yieldReducer';
import {
    YIELD_FLOW_TYPES,
    type YieldApproveModalState,
    type YieldFlowType,
    type YieldGasReserve,
    type YieldWithdrawOperation,
} from './yieldTypes';

const createFeesMemoizedSelector = createWeakMapSelector.withTypes<FeesRootState>();

export const selectIsWrappedNativeFlowSupported = (
    state: DeviceRootState,
    deviceKey: DeviceKey | undefined,
): boolean => isWrappedNativeFlowSupported(selectDeviceByKey(state, deviceKey));

export const selectYield = (state: YieldRootState) => state.wallet.stablecoinYield;

export const selectYieldSessionByFlowKey = (
    state: YieldRootState,
    flowType: YieldFlowType,
    flowKey: string | null,
): YieldSessionState | null => {
    if (!flowKey) {
        return null;
    }

    return selectYield(state)[flowType][getYieldSessionKey(flowKey)] ?? null;
};

export const selectYieldWithdrawOperation = (
    state: YieldRootState,
    flowKey: string | null,
): YieldWithdrawOperation =>
    selectYieldSessionByFlowKey(state, 'withdraw', flowKey)?.withdrawOperation ?? 'withdraw';

export const selectYieldSession = (
    state: YieldRootState,
    flowType: YieldFlowType,
    flowKey: string,
) => selectYieldSessionByFlowKey(state, flowType, flowKey) ?? initialStablecoinYieldSessionState;

export const selectYieldTxReview = (state: YieldRootState): YieldTxReviewState =>
    state.wallet.stablecoinYield.txReview;

export const selectYieldTxReviewAccountKey = (state: YieldRootState) =>
    selectYieldTxReview(state).accountKey;

/**
 * The send form handles both trading and yield approvals. The open yield modal identifies
 * the owner and approval type without decoding calldata.
 */
export const selectYieldApprovalInReview = (state: YieldRootState): YieldApproveModalState | null =>
    YIELD_FLOW_TYPES.flatMap(flowType => Object.values(selectYield(state)[flowType])).find(
        session => session.approval.modalState !== null,
    )?.approval.modalState ?? null;

export const selectIsYieldTransactionInReview = (state: YieldRootState): boolean =>
    !!selectYieldTxReview(state).precomposedTx || !!selectYieldApprovalInReview(state);

export const selectYieldGasReserve = createFeesMemoizedSelector(
    [
        selectConvertedNetworkFeeInfo,
        (
            _state: FeesRootState,
            _symbol: NetworkSymbol | undefined,
            isWrappedNativeVault: boolean,
        ) => isWrappedNativeVault,
        (
            _state: FeesRootState,
            _symbol: NetworkSymbol | undefined,
            _isWrappedNativeVault: boolean,
            tokenContractAddress?: string | null,
        ) => tokenContractAddress,
    ],
    (feeInfo, isWrappedNativeVault, tokenContractAddress): YieldGasReserve | null =>
        getYieldGasReserve({
            feeLevel: feeInfo?.levels.find(level => level.label === 'normal'),
            isWrappedNativeVault,
            tokenContractAddress,
        }),
);

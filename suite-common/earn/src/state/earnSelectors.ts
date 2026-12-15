import {
    type StakingFiatRootState,
    selectDeviceStakingFiatValuations,
    selectDeviceStakingPositionsCount,
} from '@suite-common/earn-staking';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type EarnFiatValuation,
    type EarnListRootState,
    type YieldOpportunity,
    createStableTickerIds,
    getEarnMissingRateTickerIds,
    hasAnyEarnFiatRate,
    selectHasUnavailableYieldBalance,
    selectYieldFiatValuations,
    selectYieldPositionsCount,
    sumEarnFiatValuations,
} from '@suite-common/wallet-core';
import { createWeakMapSelector, returnStableArrayIfEmpty } from '@trezor/redux-utils';

export type EarnRootState = StakingFiatRootState & EarnListRootState;

const createMemoizedSelector = createWeakMapSelector.withTypes<EarnRootState>();

const selectIsFiatRatesLoadingParam = (
    _state: EarnRootState,
    _yieldOpportunities: readonly YieldOpportunity[],
    isFiatRatesLoading: boolean,
) => isFiatRatesLoading;

export const selectEarnFiatValuations = createMemoizedSelector(
    [
        (
            state: EarnRootState,
            _yieldOpportunities: readonly YieldOpportunity[],
            deviceKey: DeviceKey | undefined,
        ) => selectDeviceStakingFiatValuations(state, deviceKey),
        selectYieldFiatValuations,
    ],
    (stakingFiatValuations, yieldFiatValuations): readonly EarnFiatValuation[] =>
        returnStableArrayIfEmpty([...stakingFiatValuations, ...yieldFiatValuations]),
);

export const selectEarnTotalFiatAmount = createMemoizedSelector(
    [selectEarnFiatValuations],
    (valuations): string => sumEarnFiatValuations(valuations),
);

export const selectEarnMissingTickerIds = createMemoizedSelector(
    [selectEarnFiatValuations],
    valuations => createStableTickerIds(...getEarnMissingRateTickerIds(valuations)),
);

export const selectIsEarnFiatTotalIncomplete = createMemoizedSelector(
    [
        (
            state: EarnRootState,
            yieldOpportunities: readonly YieldOpportunity[],
            _isFiatRatesLoading: boolean,
            deviceKey: DeviceKey | undefined,
        ) => selectEarnMissingTickerIds(state, yieldOpportunities, deviceKey),
        (
            state: EarnRootState,
            yieldOpportunities: readonly YieldOpportunity[],
            _isFiatRatesLoading: boolean,
            deviceKey: DeviceKey | undefined,
        ) => selectHasUnavailableYieldBalance(state, yieldOpportunities, deviceKey),
        selectIsFiatRatesLoadingParam,
    ],
    (missingTickerIds, hasUnavailableYieldBalance, isFiatRatesLoading): boolean =>
        hasUnavailableYieldBalance || (missingTickerIds.length > 0 && !isFiatRatesLoading),
);

export const selectIsEarnFiatTotalUnavailable = createMemoizedSelector(
    [
        selectIsEarnFiatTotalIncomplete,
        (
            state: EarnRootState,
            yieldOpportunities: readonly YieldOpportunity[],
            _isFiatRatesLoading: boolean,
            deviceKey: DeviceKey | undefined,
        ) => selectEarnFiatValuations(state, yieldOpportunities, deviceKey),
    ],
    (isFiatTotalIncomplete, valuations): boolean =>
        isFiatTotalIncomplete && !hasAnyEarnFiatRate(valuations),
);

export const selectIsEarnBalanceBreakdownDisplayed = createMemoizedSelector(
    [
        (
            state: EarnRootState,
            _yieldOpportunities: readonly YieldOpportunity[],
            _isFiatRatesLoading: boolean,
            deviceKey: DeviceKey | undefined,
        ) => selectDeviceStakingPositionsCount(state, deviceKey),
        (
            state: EarnRootState,
            yieldOpportunities: readonly YieldOpportunity[],
            _isFiatRatesLoading: boolean,
            deviceKey: DeviceKey | undefined,
        ) => selectYieldPositionsCount(state, yieldOpportunities, deviceKey),
        selectIsEarnFiatTotalIncomplete,
        selectIsEarnFiatTotalUnavailable,
    ],
    (
        stakingPositionsCount,
        yieldPositionsCount,
        isFiatTotalIncomplete,
        isFiatTotalUnavailable,
    ): boolean =>
        stakingPositionsCount > 0 &&
        yieldPositionsCount > 0 &&
        !isFiatTotalIncomplete &&
        !isFiatTotalUnavailable,
);

export const selectEarnPositionsCount = createMemoizedSelector(
    [
        (
            state: EarnRootState,
            _yieldOpportunities: readonly YieldOpportunity[],
            deviceKey: DeviceKey | undefined,
        ) => selectDeviceStakingPositionsCount(state, deviceKey),
        selectYieldPositionsCount,
    ],
    (stakingPositionsCount, yieldPositionsCount): number =>
        stakingPositionsCount + yieldPositionsCount,
);

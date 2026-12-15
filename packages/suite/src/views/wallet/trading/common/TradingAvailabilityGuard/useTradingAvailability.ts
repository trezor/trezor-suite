import { useSelector } from 'react-redux';

import {
    type AuthenticityChecksRootState,
    selectIsDeviceCompromised,
    selectIsDiscoveryEntropyCheckEnabledAndFailed,
    selectIsFirmwareAuthenticityCheckEnabledAndHardFailed,
} from '@suite/authenticity-checks';
import {
    Feature,
    type MessageSystemRootState,
    selectIsAllTradingDisabled,
    selectIsFeatureDisabled,
} from '@suite-common/message-system';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TradingTypeWithConcierge } from '@suite-common/trading';

import { getTradingAvailability } from './getTradingAvailability';

export const useTradingAvailability = (
    type: TradingTypeWithConcierge,
    deviceKey: DeviceKey | undefined,
) => {
    const isAnyDeviceCheckFailed = useSelector((state: AuthenticityChecksRootState) =>
        selectIsDeviceCompromised(state, deviceKey),
    );
    const isFirmwareCheckHardFailed = useSelector((state: AuthenticityChecksRootState) =>
        selectIsFirmwareAuthenticityCheckEnabledAndHardFailed(state, deviceKey),
    );
    const isDiscoveryEntropyCheckFailed = useSelector((state: AuthenticityChecksRootState) =>
        selectIsDiscoveryEntropyCheckEnabledAndFailed(state, deviceKey),
    );
    const isTypeDisabled = useSelector((state: MessageSystemRootState) =>
        selectIsFeatureDisabled(state, Feature.trading[type]),
    );
    const isAllTradingDisabled = useSelector(selectIsAllTradingDisabled);

    const isDeviceCompromised = isFirmwareCheckHardFailed || isDiscoveryEntropyCheckFailed;

    return getTradingAvailability({
        type,
        isDeviceCompromised,
        isDeviceCheckInconclusive: isAnyDeviceCheckFailed && !isDeviceCompromised,
        isTypeDisabled,
        isAllTradingDisabled,
    });
};

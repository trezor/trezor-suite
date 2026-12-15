import { useSelector } from 'react-redux';

import {
    type AuthenticityChecksRootState,
    selectIsDeviceCompromised,
    selectIsDiscoveryEntropyCheckEnabledAndFailed,
    selectIsFirmwareAuthenticityCheckEnabledAndHardFailed,
} from '@suite/authenticity-checks';
import { selectSelectedDeviceKey } from '@suite-common/device';
import {
    Feature,
    type MessageSystemRootState,
    selectIsAllTradingDisabled,
    selectIsFeatureDisabled,
} from '@suite-common/message-system';
import { type TradingTypeWithConcierge } from '@suite-common/trading';

import { getTradingAvailability } from './getTradingAvailability';

export const useTradingAvailability = (type: TradingTypeWithConcierge) => {
    const isAnyDeviceCheckFailed = useSelector((state: AuthenticityChecksRootState) =>
        selectIsDeviceCompromised(state, selectSelectedDeviceKey(state)),
    );
    const isFirmwareCheckHardFailed = useSelector((state: AuthenticityChecksRootState) =>
        selectIsFirmwareAuthenticityCheckEnabledAndHardFailed(
            state,
            selectSelectedDeviceKey(state),
        ),
    );
    const isDiscoveryEntropyCheckFailed = useSelector((state: AuthenticityChecksRootState) =>
        selectIsDiscoveryEntropyCheckEnabledAndFailed(state, selectSelectedDeviceKey(state)),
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

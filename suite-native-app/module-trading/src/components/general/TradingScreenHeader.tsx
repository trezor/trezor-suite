import { useSelector } from 'react-redux';

import { type DeviceKey } from '@suite-common/suite-types';
import { AnimatedBox } from '@suite-native/atoms';
import { DeviceManagerScreenHeader } from '@suite-native/device-manager';
import { selectIsAmountInputActive } from '@suite-native/trading-state';

import { TradingTypeAwareContextMessage } from './TradingTypeAwareContextMessage';
import { TRADING_HEADER_ENTERING, TRADING_HEADER_EXITING } from '../../constants';

type TradingScreenHeaderProps = {
    deviceKey: DeviceKey | undefined;
};

export const TradingScreenHeader = ({ deviceKey }: TradingScreenHeaderProps) => {
    const isAmountInputActive = useSelector(selectIsAmountInputActive);

    if (isAmountInputActive) {
        return null;
    }

    return (
        <AnimatedBox entering={TRADING_HEADER_ENTERING} exiting={TRADING_HEADER_EXITING}>
            <DeviceManagerScreenHeader deviceKey={deviceKey} />
            <TradingTypeAwareContextMessage marginHorizontal="sp16" marginBottom="sp16" />
        </AnimatedBox>
    );
};

import { useSelector } from 'react-redux';

import { ContextMessage } from '@suite/message-system';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { Context } from '@suite-common/message-system';
import { type TradingType } from '@suite-common/trading';
import {
    TradingAvailabilityGuard,
    TradingContainer,
    TradingLayout,
    TradingSellFormWrapper,
} from '@trezor/suite';

export const TradingSellFormPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const type: TradingType = 'sell';

    return (
        <TradingLayout deviceKey={selectedDeviceKey}>
            <ContextMessage context={Context.getTrading(type)} />
            <TradingAvailabilityGuard deviceKey={selectedDeviceKey} type={type}>
                <TradingContainer>
                    <TradingSellFormWrapper deviceKey={selectedDeviceKey} />
                </TradingContainer>
            </TradingAvailabilityGuard>
        </TradingLayout>
    );
};

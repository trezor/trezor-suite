import { useSelector } from 'react-redux';

import { ContextMessage } from '@suite/message-system';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { Context } from '@suite-common/message-system';
import { type TradingType } from '@suite-common/trading';
import {
    TradingAvailabilityGuard,
    TradingContainer,
    TradingExchangeFormWrapper,
    TradingLayout,
} from '@trezor/suite';

export const TradingExchangeFormPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const type: TradingType = 'exchange';

    return (
        <TradingLayout deviceKey={selectedDeviceKey}>
            <ContextMessage context={Context.getTrading(type)} />
            <TradingAvailabilityGuard deviceKey={selectedDeviceKey} type={type}>
                <TradingContainer>
                    <TradingExchangeFormWrapper deviceKey={selectedDeviceKey} />
                </TradingContainer>
            </TradingAvailabilityGuard>
        </TradingLayout>
    );
};

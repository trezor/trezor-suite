import { useSelector } from 'react-redux';

import { ContextMessage } from '@suite/message-system';
import { selectSelectedDeviceKey } from '@suite-common/device';
import { Context } from '@suite-common/message-system';
import { type TradingType } from '@suite-common/trading';
import {
    TradingAvailabilityGuard,
    TradingBuyFormWrapper,
    TradingContainer,
    TradingLayout,
} from '@trezor/suite';

export const TradingBuyFormPage = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const type: TradingType = 'buy';

    return (
        <TradingLayout deviceKey={selectedDeviceKey}>
            <ContextMessage context={Context.getTrading(type)} />
            <TradingAvailabilityGuard deviceKey={selectedDeviceKey} type={type}>
                <TradingContainer>
                    <TradingBuyFormWrapper deviceKey={selectedDeviceKey} />
                </TradingContainer>
            </TradingAvailabilityGuard>
        </TradingLayout>
    );
};

import { Form } from '@suite/form';
import { type DeviceKey } from '@suite-common/suite-types';

import {
    type TradingExchangeFormOptions,
    useTradingExchangeForm,
} from '#src/hooks/wallet/trading/form/exchange/useTradingExchangeForm';
import { TradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import { TradingExchangeFormInputs } from '#src/views/wallet/trading/common/TradingForm/TradingExchangeFormInputs';
import { TradingFormLayout } from '#src/views/wallet/trading/common/TradingForm/TradingFormLayout';

type TradingExchangeFormWrapperProps = {
    deviceKey: DeviceKey | undefined;
    options?: TradingExchangeFormOptions;
};

export const TradingExchangeFormWrapper = ({
    deviceKey,
    options,
}: TradingExchangeFormWrapperProps) => {
    const tradingExchangeContextValue = useTradingExchangeForm({ ...options, deviceKey });

    const { formState } = tradingExchangeContextValue.methods;

    return (
        <TradingFormContext.Provider value={tradingExchangeContextValue}>
            <Form form={tradingExchangeContextValue.methods} formState={formState}>
                <TradingFormLayout>
                    <TradingExchangeFormInputs />
                </TradingFormLayout>
            </Form>
        </TradingFormContext.Provider>
    );
};

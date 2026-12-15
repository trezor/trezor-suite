import { Form } from '@suite/form';
import { type DeviceKey } from '@suite-common/suite-types';

import { useTradingSellForm } from '#src/hooks/wallet/trading/form/sell/useTradingSellForm';
import { TradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import { TradingFormLayout } from '#src/views/wallet/trading/common/TradingForm/TradingFormLayout';
import { TradingSellFormInputs } from '#src/views/wallet/trading/common/TradingForm/TradingSellFormInputs';

type TradingSellFormWrapperProps = {
    deviceKey: DeviceKey | undefined;
};

export const TradingSellFormWrapper = ({ deviceKey }: TradingSellFormWrapperProps) => {
    const tradingSellContextValues = useTradingSellForm(deviceKey);

    const { formState } = tradingSellContextValues.methods;

    return (
        <TradingFormContext.Provider value={tradingSellContextValues}>
            <Form form={tradingSellContextValues.methods} formState={formState}>
                <TradingFormLayout>
                    <TradingSellFormInputs />
                </TradingFormLayout>
            </Form>
        </TradingFormContext.Provider>
    );
};

import { useSelector } from 'react-redux';

import { selectIsDebugModeActive } from '@suite/debug';
import { Form } from '@suite/form';
import { TradingBuyForm } from '@suite/trading';

import { useTradingBuyForm } from '#src/hooks/wallet/trading/form/buy/useTradingBuyForm';
import { TradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import { TradingBuyFormInputs } from '#src/views/wallet/trading/common/TradingForm/TradingBuyFormInputs';
import { TradingFormLayout } from '#src/views/wallet/trading/common/TradingForm/TradingFormLayout';

const LegacyTradingBuyForm = () => {
    const tradingBuyContextValues = useTradingBuyForm();

    const { formState } = tradingBuyContextValues.methods;

    return (
        <TradingFormContext.Provider value={tradingBuyContextValues}>
            <Form form={tradingBuyContextValues.methods} formState={formState}>
                <TradingFormLayout>
                    <TradingBuyFormInputs />
                </TradingFormLayout>
            </Form>
        </TradingFormContext.Provider>
    );
};

export const TradingBuyFormWrapper = () => {
    const isDebugModeActive = useSelector(selectIsDebugModeActive);

    // TEMPORARY(POC): the rebuilt buy form (no offer section yet) replaces the current form in
    // debug mode only. Remove the switch and LegacyTradingBuyForm once the rebuilt form reaches parity.
    return isDebugModeActive ? <TradingBuyForm /> : <LegacyTradingBuyForm />;
};

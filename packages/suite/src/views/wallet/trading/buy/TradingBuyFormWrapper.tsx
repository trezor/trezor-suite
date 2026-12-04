import { useSelector } from 'react-redux';

import { selectIsDebugModeActive } from '@suite/debug';
import { Form } from '@suite/form';
import { TradingBuyForm } from '@suite/trading';

import { useGuideOpenNode } from '#src/hooks/guide/useGuideOpenNode';
import { useTradingBuyForm } from '#src/hooks/wallet/trading/form/buy/useTradingBuyForm';
import { TradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import { DESTINATION_TAG_GUIDE_PATH } from '#src/views/wallet/send/Options/MiscNetworkOptions/DestinationTag';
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
    const { openNodeById } = useGuideOpenNode();

    // TEMPORARY(POC): the rebuilt buy form (no offer section yet) replaces the current form in
    // debug mode only. Remove the switch and LegacyTradingBuyForm once the rebuilt form reaches parity.
    return isDebugModeActive ? (
        <TradingBuyForm
            onOpenDestinationTagGuide={() => openNodeById(DESTINATION_TAG_GUIDE_PATH)}
        />
    ) : (
        <LegacyTradingBuyForm />
    );
};

import { Form } from '@suite/form';
import { TradingBuyForm } from '@suite/trading';
import { ExperimentId, ExperimentWrapper } from '@suite-common/message-system';
import { type DeviceKey } from '@suite-common/suite-types';

import { useGuideOpenNode } from '#src/hooks/guide/useGuideOpenNode';
import { useTradingBuyForm } from '#src/hooks/wallet/trading/form/buy/useTradingBuyForm';
import { TradingFormContext } from '#src/hooks/wallet/trading/form/useTradingCommonForm';
import { DESTINATION_TAG_GUIDE_PATH } from '#src/views/wallet/send/Options/MiscNetworkOptions/DestinationTag';
import { TradingBuyFormInputs } from '#src/views/wallet/trading/common/TradingForm/TradingBuyFormInputs';
import { TradingFormLayout } from '#src/views/wallet/trading/common/TradingForm/TradingFormLayout';

type TradingBuyFormWrapperProps = {
    deviceKey: DeviceKey | undefined;
};

const LegacyTradingBuyForm = ({ deviceKey }: TradingBuyFormWrapperProps) => {
    const tradingBuyContextValues = useTradingBuyForm(deviceKey);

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

// TEMPORARY(POC): the rebuilt buy form replaces the current one only in variant B of the experiment.
// Remove the experiment and LegacyTradingBuyForm once the rebuilt form reaches parity.
export const TradingBuyFormWrapper = ({ deviceKey }: TradingBuyFormWrapperProps) => {
    const { openNodeById } = useGuideOpenNode();

    return (
        <ExperimentWrapper
            id={ExperimentId.tradingBuyForm}
            components={[
                { variant: 'A', element: <LegacyTradingBuyForm deviceKey={deviceKey} /> },
                {
                    variant: 'B',
                    element: (
                        <TradingBuyForm
                            onOpenDestinationTagGuide={() =>
                                openNodeById(DESTINATION_TAG_GUIDE_PATH)
                            }
                        />
                    ),
                },
            ]}
        />
    );
};

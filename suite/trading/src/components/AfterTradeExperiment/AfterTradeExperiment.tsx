import {
    type BuyTradeStatus,
    type CryptoId,
    type ExchangeProviderInfo,
    type ExchangeTradeStatus,
    type SellTradeStatus,
} from 'invity-api';

import { ExperimentId, ExperimentWrapper } from '@suite-common/message-system';
import { type TradingType } from '@suite-common/trading';

import { DetailFeedback } from './DetailFeedback';
import { DetailSurvey } from './DetailSurvey';

type AfterTradeExperimentProps = {
    status: ExchangeTradeStatus | SellTradeStatus | BuyTradeStatus | undefined;
    type: TradingType;
    provider?: ExchangeProviderInfo['name'];
    id?: string;
    sendCurrency: string | undefined;
    receiveCurrency: CryptoId | undefined;
    country?: string;
};

export const AfterTradeExperiment = ({
    status,
    type,
    provider,
    id,
    sendCurrency,
    receiveCurrency,
    country,
}: AfterTradeExperimentProps) => (
    <ExperimentWrapper
        id={ExperimentId.tradingFeedbackForm}
        components={[
            { variant: 'A', element: <></> },
            {
                variant: 'B',
                element: (
                    <DetailFeedback
                        status={status}
                        type={type}
                        provider={provider}
                        id={id}
                        sendCurrency={sendCurrency}
                        receiveCurrency={receiveCurrency}
                        country={country}
                    />
                ),
            },
            {
                variant: 'C',
                element: <DetailSurvey />,
            },
        ]}
    />
);

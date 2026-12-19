import { useSelector } from 'react-redux';

import {
    type BuyTradeStatus,
    type CryptoId,
    type ExchangeProviderInfo,
    type ExchangeTradeStatus,
    type SellTradeStatus,
} from 'invity-api';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { useDevice } from '@suite/device';
import { FeedbackCard } from '@suite/feature-feedback';
import { Translation } from '@suite/intl';
import { type Rating, buildUserFeedbackData, sendFeedbackThunk } from '@suite-common/feedback';
import { selectCountryCode } from '@suite-common/geolocation';
import {
    formatExperimentVariantsForAnalytics,
    selectActiveExperimentsWithVariants,
} from '@suite-common/message-system';
import { type TradingType } from '@suite-common/trading';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type DetailFeedbackProps = {
    status: ExchangeTradeStatus | SellTradeStatus | BuyTradeStatus | undefined;
    type: TradingType;
    provider?: ExchangeProviderInfo['name'];
    id?: string;
    sendCurrency: string | undefined;
    receiveCurrency: CryptoId | undefined;
    country?: string;
};

export const DetailFeedback = ({
    status,
    type,
    provider,
    id,
    sendCurrency,
    receiveCurrency,
    country,
}: DetailFeedbackProps) => {
    const { device } = useDevice();
    const geolocation = useSelector(selectCountryCode);
    const activeExperimentsWithVariants = useSelector(selectActiveExperimentsWithVariants);
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);

    const handleRatingSelect = (rating: Rating) => {
        analytics.report({
            type: events.feedbackRatingSelectedEvent.name,
            payload: { rating, category: 'trade', context: type, provider },
        });
    };

    const handleSubmit = async (rating: Rating, description: string) => {
        const userData = buildUserFeedbackData(device);

        await dispatch(
            sendFeedbackThunk({
                type: 'SUGGESTION',
                payload: {
                    category: 'trade',
                    description,
                    rating,
                    status,
                    provider,
                    id,
                    type,
                    sendCurrency,
                    receiveCurrency,
                    geolocation: geolocation || undefined,
                    countryOfResidence: country || undefined,
                    activeExperimentsWithVariants: formatExperimentVariantsForAnalytics(
                        activeExperimentsWithVariants,
                    ),
                    ...userData,
                },
            }),
        ).unwrap();

        analytics.report({
            type: events.feedbackSentEvent.name,
            payload: { category: 'trade', context: type, provider },
        });
    };

    return (
        <FeedbackCard
            heading={<Translation id="TR_EXCHANGE_DETAIL_FEEDBACK_TITLE" />}
            description={<Translation id="TR_FEEDBACK_CARD_DESCRIPTION" />}
            submitLabel={<Translation id="TR_FEEDBACK_CARD_SEND_FEEDBACK" />}
            cancelLabel={<Translation id="TR_CANCEL" />}
            successHeading={<Translation id="TR_FEEDBACK_CARD_SUCCESS_TITLE" />}
            successDescription={<Translation id="TR_FEEDBACK_CARD_SUCCESS_DESCRIPTION" />}
            onSubmit={handleSubmit}
            onRatingSelect={handleRatingSelect}
        />
    );
};

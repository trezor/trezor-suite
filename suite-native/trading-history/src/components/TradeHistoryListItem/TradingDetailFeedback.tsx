import { useSelector } from 'react-redux';

import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type Rating, buildUserFeedbackData, sendFeedbackThunk } from '@suite-common/feedback';
import { selectCountryCode } from '@suite-common/geolocation';
import {
    formatExperimentVariantsForAnalytics,
    selectActiveExperimentsWithVariants,
} from '@suite-common/message-system';
import { type DeviceKey } from '@suite-common/suite-types';
import { type TradingType } from '@suite-common/trading';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import { FeedbackCard } from '@suite-native/feedback-form';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

type TradingDetailFeedbackProps = {
    deviceKey: DeviceKey | undefined;
    type: TradingType;
    status?: string;
    provider?: string;
    id?: string;
    sendCurrency?: string;
    receiveCurrency?: string;
    country?: string;
};

export const TradingDetailFeedback = ({
    deviceKey,
    type,
    status,
    provider,
    id,
    sendCurrency,
    receiveCurrency,
    country,
}: TradingDetailFeedbackProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const geolocation = useSelector(selectCountryCode);
    const activeExperimentsWithVariants = useSelector(selectActiveExperimentsWithVariants);
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);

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
            heading={<Translation id="feedbackForm.title" />}
            headingVariant="body-md-strong"
            description={<Translation id="feedbackForm.description" />}
            submitLabel={<Translation id="feedbackForm.submitButton" />}
            successHeading={<Translation id="feedbackForm.successTitle" />}
            successDescription={<Translation id="feedbackForm.successDescription" />}
            closeLabel={<Translation id="generic.buttons.close" />}
            onSubmit={handleSubmit}
            onRatingSelect={handleRatingSelect}
        />
    );
};

import {
    feedbackRatingSelectedEvent,
    feedbackSentEvent,
    injectDesktopAnalytics,
} from '@suite/analytics';
import { FeedbackCard } from '@suite/feature-feedback';
import { Translation, type TranslationKey, useTranslation } from '@suite/intl';
import { events } from '@suite-common/analytics';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import {
    type EarnFeedbackContext,
    type Rating,
    buildUserFeedbackData,
    sendFeedbackThunk,
} from '@suite-common/feedback';
import { type DeviceKey } from '@suite-common/suite-types';
import { YIELD_FLOW_TYPES } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

type GeneralEarnFeedbackContext = {
    feature: 'earn';
    productId?: never;
    vaultId?: never;
    networkSymbol?: never;
    tokenSymbols?: never;
};

type EarnFlowFeedbackCardProps = {
    deviceKey: DeviceKey | undefined;
    featureTitleId: TranslationKey;
    context: string;
    feedbackContext: EarnFeedbackContext | GeneralEarnFeedbackContext;
    onSent?: () => void;
    isStacked?: boolean;
};

export const EarnFlowFeedbackCard = ({
    deviceKey,
    featureTitleId,
    context,
    feedbackContext,
    onSent,
    isStacked,
}: EarnFlowFeedbackCardProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { translationString } = useTranslation();
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const { feature, vaultId, productId, networkSymbol, tokenSymbols } = feedbackContext;

    const handleRatingSelect = (rating: Rating) => {
        analytics.report({
            type: feedbackRatingSelectedEvent.name,
            payload: {
                rating,
                category: feature,
                context,
                provider: vaultId,
                productId,
                networkSymbol,
                tokenSymbols,
            },
        });
    };

    const handleSubmit = async (rating: Rating, description: string) => {
        await dispatch(
            sendFeedbackThunk({
                type: 'SUGGESTION',
                payload: {
                    category: 'feature',
                    feature,
                    context,
                    vaultId,
                    productId,
                    networkSymbol,
                    tokenSymbols,
                    rating,
                    description,
                    ...buildUserFeedbackData(device),
                },
            }),
        ).unwrap();

        analytics.report({
            type: feedbackSentEvent.name,
            payload: {
                category: feature,
                context,
                provider: vaultId,
                productId,
                networkSymbol,
                tokenSymbols,
            },
        });

        if (feature === 'yield' && YIELD_FLOW_TYPES.some(flowType => flowType === context)) {
            analytics.report({
                type: events.yieldInteractionEvent.name,
                payload: {
                    element: 'feedback-submit',
                    value: rating,
                    vaultId,
                    networkSymbol,
                    tokenSymbols,
                },
            });
        }

        onSent?.();
    };

    return (
        <FeedbackCard
            heading={
                <Translation
                    id="TR_FEATURE_FEEDBACK_CARD_HEADING"
                    values={{ feature: translationString(featureTitleId) }}
                />
            }
            description={<Translation id="TR_FEEDBACK_CARD_DESCRIPTION" />}
            submitLabel={<Translation id="TR_FEEDBACK_CARD_SEND_FEEDBACK" />}
            cancelLabel={<Translation id="TR_CANCEL" />}
            successHeading={<Translation id="TR_FEEDBACK_CARD_SUCCESS_TITLE" />}
            successDescription={<Translation id="TR_FEEDBACK_CARD_SUCCESS_DESCRIPTION" />}
            onSubmit={handleSubmit}
            onRatingSelect={handleRatingSelect}
            isStacked={isStacked}
        />
    );
};

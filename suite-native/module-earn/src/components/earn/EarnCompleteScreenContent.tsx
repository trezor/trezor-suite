import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { events as sharedEvents } from '@suite-common/analytics';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import {
    type EarnFeedbackContext,
    type Rating,
    buildUserFeedbackData,
    sendFeedbackThunk,
} from '@suite-common/feedback';
import { type DeviceKey } from '@suite-common/suite-types';
import {
    type WrappedNativeFlowType,
    YIELD_FLOW_TYPES,
    type YieldFlowType,
} from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import {
    Box,
    Button,
    Card,
    HStack,
    Pictogram,
    ScreenFooterGradient,
    Text,
    TitleHeader,
    VStack,
} from '@suite-native/atoms';
import { FeedbackCard } from '@suite-native/feedback-form';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { Screen } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { type EarnFormDraftPrefix } from '../../types';

const contentStyle = prepareNativeStyle(utils => ({
    marginTop: utils.spacings.sp48,
}));

const summaryCardStyle = prepareNativeStyle(utils => ({
    backgroundColor: utils.colors.surfaceFillSunken,
}));

const summaryRowStyle = prepareNativeStyle<{ hasBorder: boolean; hasContent: boolean }>(
    (utils, { hasBorder, hasContent }) => ({
        paddingHorizontal: utils.spacings.sp16,
        paddingVertical: utils.spacings.sp16,
        borderTopWidth: hasBorder ? utils.borders.widths.small : 0,
        borderTopColor: utils.colors.borderNeutral,
        alignItems: hasContent ? 'stretch' : 'center',
        justifyContent: hasContent ? 'flex-start' : 'space-between',
    }),
);

const footerStyle = prepareNativeStyle(utils => ({
    paddingHorizontal: utils.spacings.sp16,
    paddingBottom: utils.spacings.sp16,
    backgroundColor: utils.colors.surfaceFillPage,
    marginTop: utils.spacings.sp36,
}));

export type EarnCompleteSummaryRow = {
    key: string;
    label: ReactNode;
} & (
    | {
          value: ReactNode;
          content?: never;
      }
    | {
          value?: never;
          content: ReactNode;
      }
);

type EarnCompleteScreenType = YieldFlowType | WrappedNativeFlowType | EarnFormDraftPrefix;

type EarnCompleteScreenContentProps = {
    deviceKey: DeviceKey | undefined;
    buttonTranslationId: TxKeyPath;
    onButtonPress: () => void;
    rows: EarnCompleteSummaryRow[];
    subtitle?: ReactNode;
    title: ReactNode;
    type: EarnCompleteScreenType;
    feedbackContext: EarnFeedbackContext;
};

export const EarnCompleteScreenContent = ({
    deviceKey,
    buttonTranslationId,
    onButtonPress,
    rows,
    subtitle,
    title,
    type,
    feedbackContext,
}: EarnCompleteScreenContentProps) => {
    const { applyStyle } = useNativeStyles();
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    const { feature, vaultId, productId, networkSymbol, tokenSymbols } = feedbackContext;

    const onFeedbackRatingSelect = (rating: Rating) => {
        analytics.report({
            type: events.feedbackRatingSelectedEvent.name,
            payload: {
                rating,
                category: feature,
                context: type,
                provider: vaultId,
                productId,
                networkSymbol,
                tokenSymbols,
            },
        });
    };

    const onFeedbackSubmit = async (rating: Rating, description: string) => {
        await dispatch(
            sendFeedbackThunk({
                type: 'SUGGESTION',
                payload: {
                    category: 'feature',
                    feature,
                    context: type,
                    vaultId,
                    productId,
                    networkSymbol,
                    tokenSymbols,
                    description,
                    rating,
                    ...buildUserFeedbackData(device),
                },
            }),
        ).unwrap();

        analytics.report({
            type: events.feedbackSentEvent.name,
            payload: {
                category: feature,
                context: type,
                provider: vaultId,
                productId,
                networkSymbol,
                tokenSymbols,
            },
        });

        if (feature === 'yield' && YIELD_FLOW_TYPES.some(flowType => flowType === type)) {
            analytics.report({
                type: sharedEvents.yieldInteractionEvent.name,
                payload: {
                    element: 'feedback-submit',
                    value: rating,
                    vaultId,
                    networkSymbol,
                    tokenSymbols,
                },
            });
        }
    };

    return (
        <Screen
            noBottomPadding
            footer={
                <>
                    <ScreenFooterGradient />
                    <Box style={applyStyle(footerStyle)}>
                        <Button onPress={onButtonPress}>
                            <Translation id={buttonTranslationId} />
                        </Button>
                    </Box>
                </>
            }
        >
            <VStack spacing="sp24" style={applyStyle(contentStyle)}>
                <VStack spacing="sp24" alignItems="center">
                    <Pictogram variant="success" />
                    <TitleHeader
                        title={title}
                        titleVariant="headline-md"
                        titleSpacing="sp4"
                        subtitle={subtitle}
                        subtitleVariant="body-sm"
                        textAlign="center"
                    />
                </VStack>
                <Card
                    noPadding
                    noShadow
                    borderColor="borderNeutral"
                    style={applyStyle(summaryCardStyle)}
                >
                    {rows.map((row, index) => {
                        if ('content' in row) {
                            return (
                                <VStack
                                    key={row.key}
                                    spacing="sp12"
                                    style={applyStyle(summaryRowStyle, {
                                        hasBorder: index > 0,
                                        hasContent: true,
                                    })}
                                >
                                    <Text variant="body-md">{row.label}</Text>
                                    {row.content}
                                </VStack>
                            );
                        }

                        return (
                            <HStack
                                key={row.key}
                                spacing="sp16"
                                style={applyStyle(summaryRowStyle, {
                                    hasBorder: index > 0,
                                    hasContent: false,
                                })}
                            >
                                <Text variant="body-md">{row.label}</Text>
                                <Box flexShrink={1} alignItems="flex-end">
                                    {row.value}
                                </Box>
                            </HStack>
                        );
                    })}
                </Card>

                <FeedbackCard
                    heading={<Translation id="feedbackForm.title" />}
                    description={<Translation id="feedbackForm.description" />}
                    submitLabel={<Translation id="feedbackForm.submitButton" />}
                    successHeading={<Translation id="feedbackForm.successTitle" />}
                    successDescription={<Translation id="feedbackForm.successDescription" />}
                    closeLabel={<Translation id="generic.buttons.close" />}
                    onSubmit={onFeedbackSubmit}
                    onRatingSelect={onFeedbackRatingSelect}
                />
            </VStack>
        </Screen>
    );
};

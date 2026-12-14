import { useFormatters } from '@suite-common/formatters';
import {
    type ActiveReferralAccount,
    type ReferralProgramData,
    type ReferralRewards,
} from '@suite-common/refer-a-friend';
import { type DeviceKey } from '@suite-common/suite-types';
import { useAlert } from '@suite-native/alerts';
import {
    BannerFull,
    BannerInline,
    Box,
    Card,
    HStack,
    Input,
    Text,
    TextButton,
    VStack,
} from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { CardBackgroundSvg } from './CardBackgroundSvg';
import { CopyLinkButton } from './CopyLinkButton';
import { FaqCollapsibleCard } from './FaqCollapsibleCard';
import { HowItWorksCollapsibleCard } from './HowItWorksCollapsibleCard';
import { RewardsCard } from './RewardsCard';

type ReferAFriendContentActiveProps = {
    deviceKey: DeviceKey | undefined;
    programData: ReferralProgramData;
    activeReferralAccount: ActiveReferralAccount;
    referralRewards: ReferralRewards;
};

const cardStyle = prepareNativeStyle(({ colors }) => ({
    backgroundColor: colors.surfaceFillBrandBold,
}));

const surfaceWrapperStyle = prepareNativeStyle(({ borders, colors }) => ({
    borderRadius: borders.radii.r12,
    backgroundColor: colors.surfaceFillRaised,
}));

export const ReferAFriendContentActive = ({
    deviceKey,
    programData,
    activeReferralAccount,
    referralRewards,
}: ReferAFriendContentActiveProps) => {
    const { applyStyle, utils } = useNativeStyles();
    const { DateFormatter } = useFormatters();
    const { showAlert } = useAlert();

    const showConditionsAlert = () => {
        showAlert({
            title: <Translation id="referAFriend.conditions.title" />,
            description: (
                <Translation id="referAFriend.conditions.description" values={programData} />
            ),
            primaryButtonTitle: <Translation id="generic.buttons.gotIt" />,
        });
    };

    const { redemptionPeriodResetsAt, shareUrl } = activeReferralAccount;

    return (
        <VStack marginTop="sp8" spacing="sp16">
            {referralRewards.status === 'error' && (
                <BannerFull
                    title={<Translation id="referAFriend.errors.updateFailed.title" />}
                    description={<Translation id="referAFriend.errors.updateFailed.description" />}
                    intent="warning"
                />
            )}
            <Card style={applyStyle(cardStyle)}>
                <CardBackgroundSvg fillColor={utils.colors.elementFillOnDarkBoldDisabled} />
                <VStack spacing="sp12">
                    <Box>
                        <Text variant="body-md-strong" color="contentOnDarkPrimaryInverse">
                            <Translation id="referAFriend.card.title" />
                        </Text>
                        <Text variant="body-sm" color="contentOnDarkSecondaryInverse">
                            <Translation id="referAFriend.card.description" values={programData} />
                        </Text>
                    </Box>
                    <Box style={applyStyle(surfaceWrapperStyle)}>
                        {redemptionPeriodResetsAt ? (
                            <BannerInline
                                title={
                                    <Translation
                                        id="referAFriend.card.redemptionLimitReached"
                                        values={{
                                            ...programData,
                                            periodResetsAt: DateFormatter.format(
                                                new Date(redemptionPeriodResetsAt),
                                            ),
                                        }}
                                    />
                                }
                            />
                        ) : (
                            <Input value={shareUrl} readOnly lineBreakModeIOS="head" />
                        )}
                    </Box>
                    <CopyLinkButton activeReferralAccount={activeReferralAccount} />
                </VStack>
            </Card>
            <VStack marginTop="sp8" spacing="sp12">
                <HStack marginHorizontal="sp4" justifyContent="space-between">
                    <Text variant="body-md-strong">
                        <Translation id="referAFriend.rewards" />
                    </Text>
                    <TextButton iconLeft="info" priority="secondary" onPress={showConditionsAlert}>
                        <Translation id="referAFriend.conditions.title" />
                    </TextButton>
                </HStack>
                <RewardsCard programData={programData} rewards={referralRewards} />
            </VStack>
            <HowItWorksCollapsibleCard programData={programData} isProgramActive />
            <FaqCollapsibleCard deviceKey={deviceKey} programData={programData} isProgramActive />
        </VStack>
    );
};

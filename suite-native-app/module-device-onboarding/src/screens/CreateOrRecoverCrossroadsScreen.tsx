import { useSetAtom } from 'jotai';

import { Box, Button, Card, CenteredTitleHeader, TextDivider, VStack } from '@suite-native/atoms';
import { EmptyWalletSvg } from '@suite-native/device';
import { Translation } from '@suite-native/intl';
import {
    type DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes,
    type StackProps,
} from '@suite-native/navigation';

import { updateOnboardingAnalyticsAtom } from '../../atoms';
import { DeviceOnboardingScreenWithExitButton } from '../components/DeviceOnboardingScreenWithExitButton';

export const CreateOrRecoverCrossroadsScreen = ({
    navigation,
}: StackProps<
    DeviceOnboardingStackParamList,
    DeviceOnboardingStackRoutes.CreateOrRecoverCrossroads
>) => {
    const updateOnboardingAnalytics = useSetAtom(updateOnboardingAnalyticsAtom);

    const handleCreateButtonPress = () => {
        updateOnboardingAnalytics({
            seed: 'create',
        });
        navigation.navigate(DeviceOnboardingStackRoutes.CreateWalletLoading);
    };

    const handleRecoverButtonPress = () => {
        updateOnboardingAnalytics({
            seed: 'recovery',
        });

        navigation.navigate(DeviceOnboardingStackRoutes.RecoveryInstructions);
    };

    return (
        <DeviceOnboardingScreenWithExitButton>
            <VStack spacing="sp24">
                <Card>
                    <Box alignItems="center">
                        <EmptyWalletSvg />
                    </Box>
                    <VStack spacing="sp16">
                        <CenteredTitleHeader
                            title={
                                <Translation id="moduleDeviceOnboarding.createOrRecoverCrossroadsScreen.create.title" />
                            }
                            subtitle={
                                <Translation id="moduleDeviceOnboarding.createOrRecoverCrossroadsScreen.create.subtitle" />
                            }
                            titleSpacing="sp2"
                        />
                        <Button
                            onPress={handleCreateButtonPress}
                            testID="@deviceOnboarding/CreateOrRecoverCrossroadsScreen/createWalletBtn"
                        >
                            <Translation id="moduleDeviceOnboarding.createOrRecoverCrossroadsScreen.create.button" />
                        </Button>
                    </VStack>
                </Card>
                <TextDivider />
                <VStack marginHorizontal="sp16" spacing="sp16">
                    <CenteredTitleHeader
                        title={
                            <Translation id="moduleDeviceOnboarding.createOrRecoverCrossroadsScreen.recover.title" />
                        }
                        subtitle={
                            <Translation id="moduleDeviceOnboarding.createOrRecoverCrossroadsScreen.recover.subtitle" />
                        }
                        titleSpacing="sp2"
                    />
                    <Button
                        onPress={handleRecoverButtonPress}
                        intent="neutral"
                        priority="secondary"
                        testID="@deviceOnboarding/CreateOrRecoverCrossroadsScreen/recoverWalletBtn"
                    >
                        <Translation id="moduleDeviceOnboarding.createOrRecoverCrossroadsScreen.recover.button" />
                    </Button>
                </VStack>
            </VStack>
        </DeviceOnboardingScreenWithExitButton>
    );
};

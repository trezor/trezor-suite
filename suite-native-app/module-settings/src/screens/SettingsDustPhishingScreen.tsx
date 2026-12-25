import { Keyboard } from 'react-native';
import { useSelector } from 'react-redux';

import {
    phishingActions,
    selectDustPhishingIsEnabled,
    selectDustPhishingThreshold,
} from '@suite-common/wallet-core';
import {
    Box,
    Button,
    Card,
    HStack,
    PressableOpacity,
    Switch,
    Text,
    VStack,
} from '@suite-native/atoms';
import { Form, TextInputField } from '@suite-native/forms';
import { Translation, useTranslate } from '@suite-native/intl';
import { DynamicScreenHeader, Screen } from '@suite-native/navigation';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { useDustPhishingForm } from '../hooks/useDustPhishingForm';

export const SettingsDustPhishingScreen = () => {
    const { dispatch } = useServices(injectDispatch);
    const { translate } = useTranslate();

    const dustPhishingIsEnabled = useSelector(selectDustPhishingIsEnabled);
    const dustPhishingThreshold = useSelector(selectDustPhishingThreshold);

    const { form, isDisabled } = useDustPhishingForm();

    const onSubmit = form.handleSubmit(values => {
        if (isDisabled) return;

        dispatch(
            phishingActions.setDustPhishing({
                isEnabled: dustPhishingIsEnabled,
                dustThreshold: values.dustThreshold.trim(),
            }),
        );

        Keyboard.dismiss();
    });

    const onSwitchChange = (value: boolean) => {
        dispatch(
            phishingActions.setDustPhishing({
                isEnabled: value,
                dustThreshold: dustPhishingThreshold,
            }),
        );

        form.setValue('dustThreshold', dustPhishingThreshold);
        form.trigger('dustThreshold');
    };

    return (
        <Screen
            header={
                <DynamicScreenHeader
                    title={<Translation id="moduleSettings.security.dustPhishing.title" />}
                    subtitle={<Translation id="moduleSettings.security.dustPhishing.subtitle" />}
                />
            }
        >
            <VStack spacing="sp16">
                <Card borderColor="borderNeutral" noPadding>
                    <PressableOpacity
                        onPress={() => onSwitchChange(!dustPhishingIsEnabled)}
                        accessibilityLabel=""
                        accessibilityRole="switch"
                        accessibilityState={{ checked: true }}
                    >
                        <HStack margin="sp16" spacing="sp12">
                            <VStack flex={1}>
                                <HStack justifyContent="space-between">
                                    <Box flex={1}>
                                        <Text variant="body-md-strong">
                                            <Translation id="moduleSettings.security.dustPhishing.enableProtection" />
                                        </Text>
                                    </Box>
                                    <Switch
                                        isChecked={dustPhishingIsEnabled}
                                        onChange={onSwitchChange}
                                    />
                                </HStack>
                            </VStack>
                        </HStack>
                    </PressableOpacity>
                </Card>

                {dustPhishingIsEnabled && (
                    <Card borderColor="borderNeutral" noPadding>
                        <VStack margin="sp16" spacing="sp12">
                            <HStack justifyContent="space-between">
                                <VStack flex={1} spacing="sp2">
                                    <Text variant="body-md-strong">
                                        <Translation id="moduleSettings.security.dustPhishing.dustThresholdTitle" />
                                    </Text>

                                    <Text variant="body-sm" color="contentSecondary">
                                        <Translation id="moduleSettings.security.dustPhishing.dustThresholdDescription" />
                                    </Text>
                                </VStack>
                            </HStack>

                            <Form form={form}>
                                <VStack>
                                    <TextInputField
                                        name="dustThreshold"
                                        label={translate(
                                            'moduleSettings.security.dustPhishing.placeholder',
                                        )}
                                    />

                                    {!isDisabled && (
                                        <Button size="medium" onPress={() => onSubmit()}>
                                            <Translation id="moduleSettings.security.dustPhishing.save" />
                                        </Button>
                                    )}
                                </VStack>
                            </Form>
                        </VStack>
                    </Card>
                )}
            </VStack>
        </Screen>
    );
};

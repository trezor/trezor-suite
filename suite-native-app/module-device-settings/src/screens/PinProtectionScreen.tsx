import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectIsDeviceProtectedByPin,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Card, PictogramTitleHeader, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { DynamicScreenHeader, Screen } from '@suite-native/navigation';

import { DevicePinActionButton } from '../components/DevicePinActionButton';

type PinCardProps = {
    deviceKey: DeviceKey | undefined;
};

const EnablePinCard = ({ deviceKey }: PinCardProps) => (
    <>
        <PictogramTitleHeader
            variant="warning"
            icon="warning"
            title={<Translation id="moduleDeviceSettings.pinProtection.pictograms.enable.title" />}
            subtitle={
                <Translation id="moduleDeviceSettings.pinProtection.pictograms.enable.subtitle" />
            }
        />
        <DevicePinActionButton
            deviceKey={deviceKey}
            type="enable"
            buttonColorProps={{ intent: 'warning', priority: 'primary' }}
        >
            <Translation id="moduleDeviceSettings.pinProtection.buttons.setPin" />
        </DevicePinActionButton>
    </>
);

const DisableOrChangePinCard = ({ deviceKey }: PinCardProps) => (
    <>
        <PictogramTitleHeader
            variant="success"
            icon="check"
            title={<Translation id="moduleDeviceSettings.pinProtection.pictograms.change.title" />}
        />
        <VStack spacing="sp12">
            <DevicePinActionButton
                deviceKey={deviceKey}
                type="change"
                buttonColorProps={{ intent: 'brand', priority: 'primary' }}
            >
                <Translation id="moduleDeviceSettings.pinProtection.buttons.changePin" />
            </DevicePinActionButton>
            <DevicePinActionButton
                deviceKey={deviceKey}
                type="disable"
                buttonColorProps={{ intent: 'neutral', priority: 'secondary' }}
            >
                <Translation id="moduleDeviceSettings.pinProtection.buttons.removePin" />
            </DevicePinActionButton>
        </VStack>
    </>
);

export const PinProtectionScreen = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceProtectedByPin = useSelector((state: DeviceRootState) =>
        selectIsDeviceProtectedByPin(state, selectedDeviceKey),
    );

    return (
        <Screen
            header={
                <DynamicScreenHeader
                    title={<Translation id="moduleDeviceSettings.pinProtection.title" />}
                    subtitle={<Translation id="moduleDeviceSettings.pinProtection.content" />}
                    closeActionType="back"
                />
            }
        >
            <Card>
                <VStack marginTop="sp16" spacing="sp32">
                    {isDeviceProtectedByPin ? (
                        <DisableOrChangePinCard deviceKey={selectedDeviceKey} />
                    ) : (
                        <EnablePinCard deviceKey={selectedDeviceKey} />
                    )}
                </VStack>
            </Card>
        </Screen>
    );
};

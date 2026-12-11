import { useMemo } from 'react';
import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceLanguage,
    selectIsDeviceLanguageConfigurable,
    selectSelectedDeviceKey,
    selectSupportedDeviceLanguages,
} from '@suite-common/device';
import { type Locale } from '@suite-common/locale';
import { Badge, Card, HStack, Select, Text, VStack } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';

type FirmwareLanguageCardProps = {
    onChange: (language: Locale) => void;
};

const BetaBadge = () => (
    <Badge label={<Translation id="firmware.languageCard.betaBadge" />} intent="info" />
);

export const FirmwareLanguageCard = ({ onChange }: FirmwareLanguageCardProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const isDeviceLanguageConfigurable = useSelector((state: DeviceRootState) =>
        selectIsDeviceLanguageConfigurable(state, selectedDeviceKey),
    );
    const supportedDeviceLanguages = useSelector((state: DeviceRootState) =>
        selectSupportedDeviceLanguages(state, selectedDeviceKey),
    );
    const deviceLanguage = useSelector((state: DeviceRootState) =>
        selectDeviceLanguage(state, selectedDeviceKey),
    );

    const deviceLanguageItems = useMemo(
        () =>
            supportedDeviceLanguages.map(({ value, icon, label, isBeta }) => ({
                value,
                label,
                icon: <Text>{icon}</Text>,
                badge: isBeta && <BetaBadge />,
            })),
        [supportedDeviceLanguages],
    );

    const handleLanguageSelection = (language: Locale) => {
        if (language !== deviceLanguage) {
            onChange(language);
        }
    };

    if (!isDeviceLanguageConfigurable || !deviceLanguage) {
        return null;
    }

    return (
        <Card>
            <VStack spacing="sp16">
                <HStack>
                    <Icon name="translate" size="mediumLarge" />
                    <Text variant="body-md">
                        <Translation id="firmware.languageCard.title" />
                    </Text>
                </HStack>
                <Select<Locale>
                    title={<Translation id="firmware.languageCard.title" />}
                    items={deviceLanguageItems}
                    value={deviceLanguage}
                    onSelectItem={handleLanguageSelection}
                    isConfirmable
                />
            </VStack>
        </Card>
    );
};

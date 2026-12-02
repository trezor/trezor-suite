import { type ReactNode } from 'react';

import { HStack, PressableOpacity, Text } from '@suite-native/atoms';
import { Icon, type IconName } from '@suite-native/icons';

type AssetSettingsActionProps = {
    iconName: IconName;
    label: ReactNode;
    onPress: () => void;
    testID: string;
    rightContent?: ReactNode;
    isDisabled?: boolean;
};

export const AssetSettingsAction = ({
    iconName,
    label,
    onPress,
    testID,
    rightContent,
    isDisabled = false,
}: AssetSettingsActionProps) => (
    <PressableOpacity
        accessibilityRole="button"
        disabled={isDisabled}
        onPress={onPress}
        testID={testID}
    >
        <HStack alignItems="center" justifyContent="space-between" paddingVertical="sp12">
            <HStack alignItems="center" spacing="sp16">
                <Icon
                    name={iconName}
                    size="medium"
                    color={isDisabled ? 'contentDisabled' : 'contentPrimary'}
                />
                <Text variant="body-sm" color={isDisabled ? 'contentDisabled' : 'contentPrimary'}>
                    {label}
                </Text>
            </HStack>
            {rightContent}
        </HStack>
    </PressableOpacity>
);

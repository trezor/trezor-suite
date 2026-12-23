import { type ReactNode } from 'react';

import { Icon, type IconName } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';

import { BannerInline } from './BannerInline/BannerInline';
import { Box } from './Box';
import { Button } from './Button/Button';
import { Card } from './Card/Card';
import { PressableOpacity } from './Pressable';
import { HStack, VStack } from './Stack';
import { Switch } from './Switch';
import { Text } from './Text';

export const TouchableSwitchRowDescription = ({ children }: { children: ReactNode }) => (
    <Text variant="body-sm" color="contentSecondary">
        {children}
    </Text>
);

const LearnMoreButton = ({ onPress }: { onPress: () => void }) => (
    <Button
        size="medium"
        iconLeft="arrowSquareOut"
        onPress={onPress}
        intent="neutral"
        priority="secondary"
    >
        <Translation id="generic.buttons.learnMore" />
    </Button>
);

export type TouchableSwitchRowProps = {
    icon?: IconName;
    text: ReactNode;
    accessibilityLabel?: string;
    description?: ReactNode;
    additionalInfo?: ReactNode;
    isChecked: boolean;
    isDisabled?: boolean;
    onChange: (value: boolean) => void;
    onDisabledPress?: () => void;
    onLearnMorePress?: () => void;
    testID?: string;
};

export const TouchableSwitchRow = ({
    icon,
    text,
    accessibilityLabel,
    description,
    additionalInfo,
    isChecked,
    isDisabled = false,
    onChange,
    onDisabledPress,
    onLearnMorePress,
    testID,
}: TouchableSwitchRowProps) => {
    const handleChange = () => {
        if (isDisabled) {
            onDisabledPress?.();

            return;
        }

        onChange(!isChecked);
    };

    return (
        <Card borderColor="borderNeutral" noPadding>
            <PressableOpacity
                onPress={handleChange}
                accessibilityLabel={accessibilityLabel}
                accessibilityRole="switch"
                accessibilityState={{ checked: isChecked, disabled: isDisabled }}
            >
                <VStack margin="sp16" spacing="sp12">
                    <HStack spacing="sp12">
                        {icon && (
                            <Box marginVertical="sp2">
                                <Icon name={icon} size="mediumLarge" />
                            </Box>
                        )}
                        <VStack flex={1}>
                            <HStack justifyContent="space-between">
                                <VStack flex={1} spacing="sp2">
                                    <Text variant="body-md-strong">{text}</Text>
                                    {description && (
                                        <Text variant="body-sm" color="contentSecondary">
                                            {description}
                                        </Text>
                                    )}
                                </VStack>
                                <Box pointerEvents={isDisabled ? 'none' : 'auto'}>
                                    <Switch
                                        testID={testID}
                                        isChecked={isChecked}
                                        isDisabled={isDisabled}
                                        onChange={() => onChange(!isChecked)}
                                    />
                                </Box>
                            </HStack>
                            {onLearnMorePress && <LearnMoreButton onPress={onLearnMorePress} />}
                        </VStack>
                    </HStack>
                    {additionalInfo && <BannerInline title={additionalInfo} intent="neutral" />}
                </VStack>
            </PressableOpacity>
        </Card>
    );
};

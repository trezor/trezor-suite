import { type ReactNode } from 'react';

import { Box, HStack, PressableOpacity, Text, VStack } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { useNativeStyles } from '@trezor/styles-native';

import { StepCardConnector } from './general/StepCardConnector';
import { StepCardFrame } from './general/StepCardFrame';
import { StepCardStepper } from './general/StepCardStepper';
import { outlinedCardContentStyle } from './general/outlinedCardContentStyle';

export type StepCardProps =
    | { variant: 'finished'; title: ReactNode }
    | { variant: 'current'; stepNumber: number; stepCount: number; children: ReactNode }
    | {
          variant: 'next';
          stepNumber: number;
          stepCount: number;
          title: ReactNode;
          accessory?: ReactNode;
          onPress?: () => void;
      };

const StepCardContent = (props: StepCardProps) => {
    switch (props.variant) {
        case 'finished':
            return (
                <HStack spacing="sp8" alignItems="center">
                    <Icon name="checkCircleFilled" color="contentBrand" size="mediumLarge" />
                    <Text variant="body-md" color="contentBrand">
                        {props.title}
                    </Text>
                </HStack>
            );
        case 'current':
            return (
                <>
                    {props.stepCount > 1 ? (
                        <Box padding="sp16" paddingBottom="sp8">
                            <StepCardStepper
                                stepNumber={props.stepNumber}
                                stepCount={props.stepCount}
                                color="contentBrand"
                            />
                        </Box>
                    ) : (
                        <Box paddingTop="sp16" />
                    )}
                    {props.children}
                </>
            );
        case 'next':
            return (
                <HStack spacing="sp8" alignItems="center" justifyContent="space-between">
                    <VStack>
                        <StepCardStepper
                            stepNumber={props.stepNumber}
                            stepCount={props.stepCount}
                            color="contentSecondary"
                        />
                        <Text variant="body-md">{props.title}</Text>
                    </VStack>
                    {props.accessory}
                </HStack>
            );
    }
};

export const StepCard = (props: StepCardProps) => {
    const { applyStyle } = useNativeStyles();
    const onPress = props.variant === 'next' ? props.onPress : undefined;

    return (
        <>
            {props.variant === 'next' && <StepCardConnector isCompleted={false} />}
            <PressableOpacity
                onPress={onPress}
                disabled={!onPress}
                accessible={!!onPress}
                accessibilityRole={onPress ? 'button' : undefined}
            >
                <StepCardFrame
                    isRaised={props.variant === 'current'}
                    contentStyle={
                        props.variant === 'current'
                            ? undefined
                            : applyStyle(outlinedCardContentStyle)
                    }
                    testID={`@step-cards/${props.variant}`}
                >
                    <StepCardContent {...props} />
                </StepCardFrame>
            </PressableOpacity>
            {props.variant === 'finished' && <StepCardConnector isCompleted />}
        </>
    );
};

import { type ReactNode } from 'react';

import {
    AnimatedBox,
    AnimatedChevron,
    Box,
    Divider,
    HStack,
    PressableOpacity,
    Text,
} from '@suite-native/atoms';

import { useEvmTxSimulationExpandableSectionAnimation } from '../hooks/useEvmTxSimulationExpandableSectionAnimation';

type EvmTxSimulationInfoSectionProps = {
    children: ReactNode;
    isExpanded: boolean;
    onPress: () => void;
    title: ReactNode;
};

const expandableContentStyle = {
    position: 'absolute',
    left: 0,
    top: 0,
    width: '100%',
} as const;

export const EvmTxSimulationInfoSection = ({
    children,
    isExpanded,
    onPress,
    title,
}: EvmTxSimulationInfoSectionProps) => {
    const { animatedContentStyle, handleContentLayout } =
        useEvmTxSimulationExpandableSectionAnimation({ isExpanded });

    return (
        <>
            <Divider />
            <PressableOpacity onPress={onPress}>
                <HStack padding="sp16" justifyContent="space-between" alignItems="center">
                    <Text>{title}</Text>
                    <AnimatedChevron
                        isExpanded={isExpanded}
                        size="small"
                        color="contentSecondary"
                    />
                </HStack>
            </PressableOpacity>
            <AnimatedBox pointerEvents={isExpanded ? 'auto' : 'none'} style={animatedContentStyle}>
                <Box
                    onLayout={handleContentLayout}
                    style={expandableContentStyle}
                    collapsable={false}
                >
                    {children}
                </Box>
            </AnimatedBox>
        </>
    );
};

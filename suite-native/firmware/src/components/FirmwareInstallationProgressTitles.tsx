import { FadeInUp, FadeOutDown } from 'react-native-reanimated';

import { AnimatedView, Box, Text } from '@suite-native/atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

type FirmwareInstallationProgressTitlesProps = {
    title: string;
    subtitle?: string;
};

// Reserve the same space for progress titles and tips so the centered ring stays in place.
export const firmwareTitlesWrapperStyle = prepareNativeStyle(() => ({
    height: 134,
    width: '100%',
}));

export const FirmwareInstallationProgressTitles = ({
    title,
    subtitle,
}: FirmwareInstallationProgressTitlesProps) => {
    const { applyStyle } = useNativeStyles();

    return (
        <AnimatedView
            entering={FadeInUp}
            exiting={FadeOutDown}
            key={title}
            style={applyStyle(firmwareTitlesWrapperStyle)}
        >
            <Box marginTop="sp12" alignItems="center">
                <Text variant="headline-sm" textAlign="center">
                    {title}
                </Text>
            </Box>
            <Box marginTop="sp8" alignItems="center">
                <Text variant="body-md" color="contentSecondary" textAlign="center">
                    {subtitle}
                </Text>
            </Box>
        </AnimatedView>
    );
};

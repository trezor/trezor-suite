import { useEffect, useState } from 'react';
import { FadeIn, FadeInUp, FadeOut, FadeOutDown } from 'react-native-reanimated';

import { AnimatedView, Text, VStack } from '@suite-native/atoms';
import { Translation, type TxKeyPath } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const factsStyle = prepareNativeStyle(() => ({
    width: '100%',
    // Reserve three body lines to keep the progress ring steady as the tips change.
    minHeight: 134,
}));

const FACTS = [
    {
        title: 'firmware.firmwareUpdateProgress.goodToKnow.device.title',
        body: 'firmware.firmwareUpdateProgress.goodToKnow.device.body',
    },
    {
        title: 'firmware.firmwareUpdateProgress.goodToKnow.assets.title',
        body: 'firmware.firmwareUpdateProgress.goodToKnow.assets.body',
    },
    {
        title: 'firmware.firmwareUpdateProgress.goodToKnow.suite.title',
        body: 'firmware.firmwareUpdateProgress.goodToKnow.suite.body',
    },
    {
        title: 'firmware.firmwareUpdateProgress.goodToKnow.backup.title',
        body: 'firmware.firmwareUpdateProgress.goodToKnow.backup.body',
    },
    {
        title: 'firmware.firmwareUpdateProgress.goodToKnow.openSource.title',
        body: 'firmware.firmwareUpdateProgress.goodToKnow.openSource.body',
    },
    {
        title: 'firmware.firmwareUpdateProgress.goodToKnow.history.title',
        body: 'firmware.firmwareUpdateProgress.goodToKnow.history.body',
    },
    {
        title: 'firmware.firmwareUpdateProgress.goodToKnow.name.title',
        body: 'firmware.firmwareUpdateProgress.goodToKnow.name.body',
    },
    {
        title: 'firmware.firmwareUpdateProgress.goodToKnow.worldwide.title',
        body: 'firmware.firmwareUpdateProgress.goodToKnow.worldwide.body',
    },
] as const satisfies readonly { title: TxKeyPath; body: TxKeyPath }[];

export const TrezorFacts = () => {
    const { applyStyle } = useNativeStyles();
    const [factIndex, setFactIndex] = useState(0);
    const fact = FACTS[factIndex] ?? FACTS[0];

    useEffect(() => {
        const interval = setInterval(() => setFactIndex(prev => (prev + 1) % FACTS.length), 10_000);

        return () => clearInterval(interval);
    }, []);

    return (
        <AnimatedView entering={FadeInUp} exiting={FadeOutDown} style={applyStyle(factsStyle)}>
            <VStack spacing="sp8">
                <Text variant="body-sm" color="contentSecondary" textAlign="center">
                    <Translation id="firmware.firmwareUpdateProgress.goodToKnow.title" />
                </Text>
                <AnimatedView
                    key={fact.title}
                    entering={FadeIn.delay(200)}
                    exiting={FadeOut.duration(200)}
                >
                    <VStack spacing="sp2">
                        <Text variant="headline-sm" textAlign="center">
                            <Translation id={fact.title} />
                        </Text>
                        <Text variant="body-md" textAlign="center">
                            <Translation id={fact.body} />
                        </Text>
                    </VStack>
                </AnimatedView>
            </VStack>
        </AnimatedView>
    );
};

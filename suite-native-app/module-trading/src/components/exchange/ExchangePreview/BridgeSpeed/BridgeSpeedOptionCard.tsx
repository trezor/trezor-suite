import { memo } from 'react';
import { Pressable } from 'react-native';

import { type TradingBridgeSpeed } from '@suite-common/trading';
import { Card, HStack, Text, VStack } from '@suite-native/atoms';
import { Icon, type IconName } from '@suite-native/icons';

import { BridgeSpeedDescription, BridgeSpeedTitle } from './BridgeSpeedTexts';

const BRIDGE_SPEED_ICONS = {
    fast: 'lightning',
    standard: 'clockCountdown',
} as const satisfies Record<TradingBridgeSpeed, IconName>;

export type BridgeSpeedOptionCardProps = {
    speed: TradingBridgeSpeed;
    fee: string;
    coinSymbol: string | undefined;
    onChange: () => void;
    testID?: string;
};

export const BridgeSpeedOptionCard = memo(
    ({ speed, fee, coinSymbol, onChange, testID }: BridgeSpeedOptionCardProps) => (
        <Pressable onPress={onChange} accessibilityRole="button" testID={testID}>
            <Card>
                <HStack spacing="sp12">
                    <Icon
                        name={BRIDGE_SPEED_ICONS[speed]}
                        size="mediumLarge"
                        color="contentPrimary"
                    />
                    <VStack flex={1} spacing="sp8">
                        <HStack alignItems="center" justifyContent="space-between">
                            <Text variant="body-sm" color="contentPrimary">
                                <BridgeSpeedTitle speed={speed} />
                            </Text>
                            <Text variant="body-sm-strong" color="contentPrimary">
                                {fee}
                            </Text>
                        </HStack>
                        <Text variant="body-sm" color="contentSecondary">
                            <BridgeSpeedDescription speed={speed} coinSymbol={coinSymbol} />
                        </Text>
                    </VStack>
                </HStack>
            </Card>
        </Pressable>
    ),
);

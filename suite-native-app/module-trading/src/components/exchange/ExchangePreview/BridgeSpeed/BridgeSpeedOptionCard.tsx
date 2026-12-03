import { memo } from 'react';
import { Pressable } from 'react-native';

import { type TradingBridgeSpeed } from '@suite-common/trading';
import { Card, HStack, Radio, Text, VStack } from '@suite-native/atoms';
import { Icon, type IconName } from '@suite-native/icons';

import { BridgeSpeedDescription, BridgeSpeedTitle } from './BridgeSpeedTexts';

const BRIDGE_SPEED_ICONS = {
    fast: 'lightning',
    standard: 'timer',
} as const satisfies Record<TradingBridgeSpeed, IconName>;

export type BridgeSpeedOptionCardProps = {
    speed: TradingBridgeSpeed;
    fee: string;
    coinSymbol: string | undefined;
    isChecked: boolean;
    onChange: () => void;
    testID?: string;
};

export const BridgeSpeedOptionCard = memo(
    ({ speed, fee, coinSymbol, isChecked, onChange, testID }: BridgeSpeedOptionCardProps) => (
        <Pressable onPress={onChange} testID={testID}>
            <Card>
                <VStack spacing="sp8">
                    <HStack alignItems="center" justifyContent="space-between">
                        <HStack alignItems="center" spacing="sp12">
                            <Icon
                                name={BRIDGE_SPEED_ICONS[speed]}
                                size="mediumLarge"
                                color="contentPrimary"
                            />
                            <HStack alignItems="center" spacing="sp8">
                                <Text variant="body-md-strong" color="contentPrimary">
                                    <BridgeSpeedTitle speed={speed} />
                                </Text>
                                <Text variant="body-md" color="contentSecondary">
                                    {fee}
                                </Text>
                            </HStack>
                        </HStack>
                        <Radio value="option" isChecked={isChecked} onPress={onChange} />
                    </HStack>
                    <Text variant="body-sm" color="contentSecondary">
                        <BridgeSpeedDescription speed={speed} coinSymbol={coinSymbol} />
                    </Text>
                </VStack>
            </Card>
        </Pressable>
    ),
);

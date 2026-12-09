import { type PropsWithChildren, type ReactNode, memo } from 'react';
import { Pressable } from 'react-native';

import { Card, HStack, Text, VStack } from '@suite-native/atoms';
import { TokenIcon } from '@suite-native/icons';
import { type NetworkSymbol } from '@trezor/network-module-types';

export type ExchangeApprovalLimitCardProps = {
    title: ReactNode;
    description: ReactNode;
    symbol?: NetworkSymbol;
    contractAddress?: string;
    tokenSymbol?: string;
    onChange: () => void;
} & PropsWithChildren;

export const ExchangeApprovalLimitCard = memo(
    ({
        title,
        description,
        symbol,
        contractAddress,
        tokenSymbol,
        onChange,
        children,
    }: ExchangeApprovalLimitCardProps) => (
        <Pressable onPress={onChange}>
            <Card>
                <VStack>
                    <HStack alignItems="center">
                        {!!symbol && (
                            <TokenIcon
                                networkSymbol={symbol}
                                contractAddress={contractAddress}
                                tokenSymbol={tokenSymbol}
                                size="extraSmall"
                            />
                        )}
                        {title}
                    </HStack>
                    <Text variant="body-sm" color="contentSecondary">
                        {description}
                    </Text>
                    {children}
                </VStack>
            </Card>
        </Pressable>
    ),
);

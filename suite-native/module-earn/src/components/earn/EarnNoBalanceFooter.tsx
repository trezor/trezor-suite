import { type TokenAddress } from '@suite-common/tokens';
import { useAssetSymbolText } from '@suite-native/assets';
import { Button, HStack, VStack } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';

import { EarnScreenFooter } from './EarnScreenFooter';

type EarnNoBalanceFooterProps = {
    networkSymbol: NetworkSymbol;
    contractAddress?: TokenAddress;
    onBuyPress?: () => void;
    onReceivePress?: () => void;
    onSwapPress?: () => void;
};

export const EarnNoBalanceFooter = ({
    networkSymbol,
    contractAddress,
    onBuyPress,
    onReceivePress,
    onSwapPress,
}: EarnNoBalanceFooterProps) => {
    const displaySymbol = useAssetSymbolText(networkSymbol, contractAddress);

    if (!onBuyPress && !onReceivePress && !onSwapPress) {
        return null;
    }

    const buyButton = onBuyPress && (
        <Button iconLeft="creditCard" onPress={onBuyPress} testID="@earn/no-balance/buy-button">
            <Translation id="generic.buttons.buyAsset" values={{ displaySymbol }} />
        </Button>
    );

    const receiveButton = onReceivePress && (
        <Button
            flex={onSwapPress ? 1 : undefined}
            iconLeft="qrCode"
            intent="neutral"
            priority="secondary"
            onPress={onReceivePress}
            testID="@earn/no-balance/receive-button"
        >
            <Translation id="generic.buttons.receiveAsset" values={{ displaySymbol }} />
        </Button>
    );

    return (
        <EarnScreenFooter>
            <VStack spacing="sp12">
                {onSwapPress && (
                    <HStack spacing="sp12">
                        <Button
                            flex={onReceivePress ? undefined : 1}
                            iconLeft="arrowsLeftRight"
                            intent="neutral"
                            priority="secondary"
                            onPress={onSwapPress}
                            testID="@earn/no-balance/swap-button"
                        >
                            <Translation id="generic.buttons.swap" />
                        </Button>
                        {receiveButton}
                    </HStack>
                )}
                {buyButton}
                {!onSwapPress && receiveButton}
            </VStack>
        </EarnScreenFooter>
    );
};

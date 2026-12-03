import { useSelector } from 'react-redux';

import {
    type TradingBridgeSpeed,
    getTradeBridgeSpeedOptions,
    selectTradingExchangeBridgeSpeed,
    selectTradingExchangeSelectedQuote,
} from '@suite-common/trading';
import { HStack, Text, useBottomSheetControls } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { OverviewValueSkeleton, TradeInfoRow } from '@suite-native/trading-atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { BridgeSpeedBottomSheet } from './BridgeSpeedBottomSheet';
import { BridgeSpeedTitle } from './BridgeSpeedTexts';

export const BRIDGE_SPEED_PICKER_TEST_ID = '@trading/exchange/bridge-speed-picker';

type BridgeSpeedPickerProps = {
    onBridgeSpeedChange: (bridgeSpeed: TradingBridgeSpeed) => void;
    isLoading: boolean;
};

const bridgeSpeedPickerStyle = prepareNativeStyle(({ spacings }) => ({
    height: spacings.sp56,
}));

export const BridgeSpeedPicker = ({ onBridgeSpeedChange, isLoading }: BridgeSpeedPickerProps) => {
    const { isSheetVisible, showSheet, hideSheet } = useBottomSheetControls();
    const bridgeSpeed = useSelector(selectTradingExchangeBridgeSpeed);
    const quote = useSelector(selectTradingExchangeSelectedQuote);
    const { applyStyle } = useNativeStyles();

    const bridgeSpeedOptions = getTradeBridgeSpeedOptions(quote);
    const selectedOption = bridgeSpeedOptions.find(({ speed }) => speed === bridgeSpeed);

    if (!selectedOption || bridgeSpeedOptions.length <= 1) {
        return null;
    }

    return (
        <>
            <TradeInfoRow
                onPress={isLoading ? undefined : showSheet}
                testID={BRIDGE_SPEED_PICKER_TEST_ID}
                style={applyStyle(bridgeSpeedPickerStyle)}
            >
                <Text variant="body-sm" color="contentSecondary">
                    <Translation id="moduleTrading.bridgeSpeed.label" />
                </Text>
                {isLoading ? (
                    <OverviewValueSkeleton />
                ) : (
                    <HStack alignItems="center" spacing="sp4">
                        <Text variant="body-sm" color="contentPrimary">
                            <BridgeSpeedTitle speed={selectedOption.speed} />
                        </Text>
                        <Icon name="caretDown" size="medium" color="contentSecondary" />
                    </HStack>
                )}
            </TradeInfoRow>
            <BridgeSpeedBottomSheet
                isVisible={isSheetVisible}
                selectedBridgeSpeed={selectedOption.speed}
                bridgeSpeedOptions={bridgeSpeedOptions}
                onClose={hideSheet}
                onSelect={onBridgeSpeedChange}
            />
        </>
    );
};

import { useSelector } from 'react-redux';

import {
    getTradeBridgeSpeedOptions,
    selectTradingExchangeBridgeSpeed,
    selectTradingExchangeSelectedQuote,
} from '@suite-common/trading';
import { HStack, Text, useBottomSheetControls } from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { Translation } from '@suite-native/intl';
import { TradeInfoRow } from '@suite-native/trading-atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { BridgeSpeedBottomSheet } from './BridgeSpeedBottomSheet';
import { BridgeSpeedTitle } from './BridgeSpeedTexts';
import { useFormatBridgeSpeedFee } from '../../../../hooks/exchange/useFormatBridgeSpeedFee';

export const BRIDGE_SPEED_PICKER_TEST_ID = '@trading/exchange/bridge-speed-picker';

type BridgeSpeedPickerProps = {
    onBridgeSpeedConfirmed: () => Promise<void>;
};

const bridgeSpeedPickerStyle = prepareNativeStyle(({ spacings }) => ({
    height: spacings.sp56,
}));

export const BridgeSpeedPicker = ({ onBridgeSpeedConfirmed }: BridgeSpeedPickerProps) => {
    const { isSheetVisible, showSheet, hideSheet } = useBottomSheetControls();
    const bridgeSpeed = useSelector(selectTradingExchangeBridgeSpeed);
    const quote = useSelector(selectTradingExchangeSelectedQuote);
    const formatBridgeSpeedFee = useFormatBridgeSpeedFee();
    const { applyStyle } = useNativeStyles();

    const bridgeSpeedOptions = getTradeBridgeSpeedOptions(quote);
    const selectedOption = bridgeSpeedOptions.find(({ speed }) => speed === bridgeSpeed);

    if (!selectedOption || bridgeSpeedOptions.length <= 1) {
        return null;
    }

    return (
        <>
            <TradeInfoRow
                onPress={showSheet}
                testID={BRIDGE_SPEED_PICKER_TEST_ID}
                style={applyStyle(bridgeSpeedPickerStyle)}
            >
                <Text variant="body-sm" color="contentSecondary">
                    <Translation id="moduleTrading.bridgeSpeed.label" />
                </Text>
                <HStack alignItems="center" spacing="sp4">
                    <Text variant="body-sm" color="contentPrimary">
                        <Translation
                            id="moduleTrading.bridgeSpeed.summary"
                            values={{
                                title: <BridgeSpeedTitle speed={selectedOption.speed} />,
                                fee: formatBridgeSpeedFee(selectedOption.feePercent),
                            }}
                        />
                    </Text>
                    <Icon name="caretDown" size="medium" color="contentSecondary" />
                </HStack>
            </TradeInfoRow>
            <BridgeSpeedBottomSheet
                isVisible={isSheetVisible}
                selectedBridgeSpeed={selectedOption.speed}
                bridgeSpeedOptions={bridgeSpeedOptions}
                onClose={hideSheet}
                onBridgeSpeedConfirmed={onBridgeSpeedConfirmed}
            />
        </>
    );
};

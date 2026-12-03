import { memo, useCallback, useEffect } from 'react';
import { useSelector } from 'react-redux';

import {
    type TradingBridgeSpeed,
    type TradingBridgeSpeedOption,
    type TradingRootState,
    TradingTokenMetadataProvider,
    selectTradingCoinSymbolByCryptoId,
    selectTradingExchangeSelectedQuote,
} from '@suite-common/trading';
import { BottomSheetModal, Text, VStack, useBottomSheetModal } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';

import { BridgeSpeedOptionCard } from './BridgeSpeedOptionCard';
import { useFormatBridgeSpeedFee } from '../../../../hooks/exchange/useFormatBridgeSpeedFee';
import { TradingCoinAmountFormatter } from '../../../general/TradingCoinAmountFormatter';

export type BridgeSpeedBottomSheetProps = {
    isVisible: boolean;
    selectedBridgeSpeed: TradingBridgeSpeed;
    bridgeSpeedOptions: TradingBridgeSpeedOption[];
    onClose: () => void;
    onSelect: (bridgeSpeed: TradingBridgeSpeed) => void;
};

export const BridgeSpeedBottomSheet = memo(
    ({
        isVisible,
        selectedBridgeSpeed,
        bridgeSpeedOptions,
        onClose,
        onSelect,
    }: BridgeSpeedBottomSheetProps) => {
        const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();
        const quote = useSelector(selectTradingExchangeSelectedQuote);
        const formatBridgeSpeedFee = useFormatBridgeSpeedFee();
        const coinSymbol = useSelector((state: TradingRootState) =>
            selectTradingCoinSymbolByCryptoId(state, quote?.send),
        );
        const selectedOption = bridgeSpeedOptions.find(
            ({ speed }) => speed === selectedBridgeSpeed,
        );

        useEffect(() => {
            if (isVisible) {
                openModal();
            }
        }, [isVisible, openModal]);

        const handleSelect = useCallback(
            (bridgeSpeed: TradingBridgeSpeed) => {
                closeModal();
                onClose();

                if (bridgeSpeed !== selectedBridgeSpeed) {
                    onSelect(bridgeSpeed);
                }
            },
            [closeModal, onClose, onSelect, selectedBridgeSpeed],
        );

        return (
            <BottomSheetModal
                ref={bottomSheetRef}
                title={<Translation id="moduleTrading.bridgeSpeed.title" />}
                onDismiss={onClose}
                isCloseDisplayed
                testID="@trading/exchange/bridge-speed-sheet"
            >
                <TradingTokenMetadataProvider>
                    <VStack spacing="sp12" paddingBottom="sp12">
                        {bridgeSpeedOptions.map(({ speed, feePercent }) => (
                            <BridgeSpeedOptionCard
                                key={speed}
                                speed={speed}
                                fee={formatBridgeSpeedFee(feePercent)}
                                coinSymbol={coinSymbol}
                                onChange={() => handleSelect(speed)}
                                testID={`@trading/exchange/bridge-speed-option-${speed}`}
                            />
                        ))}
                        {selectedOption && (
                            <Text variant="body-sm" color="contentSecondary" textAlign="center">
                                <Translation
                                    id="moduleTrading.bridgeSpeed.forwardingFeeNote"
                                    values={{
                                        fee: (
                                            <TradingCoinAmountFormatter
                                                cryptoId={quote?.send}
                                                amount={selectedOption.forwardFee}
                                                variant="body-sm"
                                                color="contentSecondary"
                                            />
                                        ),
                                    }}
                                />
                            </Text>
                        )}
                    </VStack>
                </TradingTokenMetadataProvider>
            </BottomSheetModal>
        );
    },
);

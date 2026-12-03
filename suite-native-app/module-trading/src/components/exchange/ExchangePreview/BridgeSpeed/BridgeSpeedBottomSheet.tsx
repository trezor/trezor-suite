import { memo, useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import {
    type TradingBridgeSpeed,
    type TradingRootState,
    exchangeThunks,
    selectTradingCoinSymbolByCryptoId,
    selectTradingExchangeSelectedQuote,
} from '@suite-common/trading';
import { BottomSheetModal, VStack, useBottomSheetModal } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { BridgeSpeedOptionCard } from './BridgeSpeedOptionCard';

export type BridgeSpeedBottomSheetProps = {
    isVisible: boolean;
    selectedBridgeSpeed: TradingBridgeSpeed;
    onClose: () => void;
    onBridgeSpeedConfirmed: () => Promise<void>;
};

export const BridgeSpeedBottomSheet = memo(
    ({
        isVisible,
        selectedBridgeSpeed,
        onClose,
        onBridgeSpeedConfirmed,
    }: BridgeSpeedBottomSheetProps) => {
        const { dispatch } = useServices(injectDispatch);
        const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();
        const [pendingSpeed, setPendingSpeed] = useState(selectedBridgeSpeed);
        const [isSubmitting, setIsSubmitting] = useState(false);
        const quote = useSelector(selectTradingExchangeSelectedQuote);
        const coinSymbol = useSelector((state: TradingRootState) =>
            selectTradingCoinSymbolByCryptoId(state, quote?.send),
        );

        useEffect(() => {
            if (isVisible) {
                setPendingSpeed(selectedBridgeSpeed);
                openModal();
            }
        }, [isVisible, openModal, selectedBridgeSpeed]);

        const handleSelect = useCallback(
            async (bridgeSpeed: TradingBridgeSpeed) => {
                if (bridgeSpeed === selectedBridgeSpeed) {
                    closeModal();
                    onClose();

                    return;
                }

                setPendingSpeed(bridgeSpeed);
                setIsSubmitting(true);

                try {
                    await dispatch(exchangeThunks.setBridgeSpeedThunk({ bridgeSpeed })).unwrap();
                    await onBridgeSpeedConfirmed();
                    closeModal();
                    onClose();
                } catch {
                    setPendingSpeed(selectedBridgeSpeed);
                } finally {
                    setIsSubmitting(false);
                }
            },
            [closeModal, dispatch, onBridgeSpeedConfirmed, onClose, selectedBridgeSpeed],
        );

        return (
            <BottomSheetModal
                ref={bottomSheetRef}
                title={<Translation id="moduleTrading.bridgeSpeed.title" />}
                onDismiss={onClose}
                isCloseDisplayed
                testID="@trading/exchange/bridge-speed-sheet"
            >
                <VStack spacing="sp12" paddingBottom="sp12">
                    <BridgeSpeedOptionCard
                        icon="lightning"
                        titleId="moduleTrading.bridgeSpeed.fast.title"
                        feeId="moduleTrading.bridgeSpeed.fast.fee"
                        descriptionId="moduleTrading.bridgeSpeed.fast.description"
                        coinSymbol={coinSymbol}
                        isChecked={pendingSpeed === 'fast'}
                        onChange={() => {
                            if (!isSubmitting) {
                                handleSelect('fast');
                            }
                        }}
                        testID="@trading/exchange/bridge-speed-option-fast"
                    />
                    <BridgeSpeedOptionCard
                        icon="timer"
                        titleId="moduleTrading.bridgeSpeed.standard.title"
                        feeId="moduleTrading.bridgeSpeed.standard.fee"
                        descriptionId="moduleTrading.bridgeSpeed.standard.description"
                        coinSymbol={coinSymbol}
                        isChecked={pendingSpeed === 'standard'}
                        onChange={() => {
                            if (!isSubmitting) {
                                handleSelect('standard');
                            }
                        }}
                        testID="@trading/exchange/bridge-speed-option-standard"
                    />
                </VStack>
            </BottomSheetModal>
        );
    },
);

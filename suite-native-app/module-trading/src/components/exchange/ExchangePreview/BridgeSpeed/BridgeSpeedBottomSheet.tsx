import { memo, useCallback, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import {
    type TradingBridgeSpeed,
    type TradingBridgeSpeedOption,
    type TradingRootState,
    TradingTokenMetadataProvider,
    exchangeThunks,
    selectTradingCoinSymbolByCryptoId,
    selectTradingExchangeSelectedQuote,
} from '@suite-common/trading';
import { BottomSheetModal, Text, VStack, useBottomSheetModal } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { BridgeSpeedOptionCard } from './BridgeSpeedOptionCard';
import { BRIDGE_SPEED_OPTION_CONFIGS } from './bridgeSpeedOptionConfigs';
import { useFormatBridgeSpeedFee } from '../../../../hooks/exchange/useFormatBridgeSpeedFee';
import { TradingCoinAmountFormatter } from '../../../general/TradingCoinAmountFormatter';

export type BridgeSpeedBottomSheetProps = {
    isVisible: boolean;
    selectedBridgeSpeed: TradingBridgeSpeed;
    bridgeSpeedOptions: TradingBridgeSpeedOption[];
    onClose: () => void;
    onBridgeSpeedConfirmed: () => Promise<void>;
};

export const BridgeSpeedBottomSheet = memo(
    ({
        isVisible,
        selectedBridgeSpeed,
        bridgeSpeedOptions,
        onClose,
        onBridgeSpeedConfirmed,
    }: BridgeSpeedBottomSheetProps) => {
        const { dispatch } = useServices(injectDispatch);
        const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();
        const [pendingSpeed, setPendingSpeed] = useState(selectedBridgeSpeed);
        const [isSubmitting, setIsSubmitting] = useState(false);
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
                <TradingTokenMetadataProvider>
                    <VStack spacing="sp12" paddingBottom="sp12">
                        {bridgeSpeedOptions.map(({ speed, feePercent }) => {
                            const { icon, titleId, descriptionId } =
                                BRIDGE_SPEED_OPTION_CONFIGS[speed];

                            return (
                                <BridgeSpeedOptionCard
                                    key={speed}
                                    icon={icon}
                                    titleId={titleId}
                                    fee={formatBridgeSpeedFee(feePercent)}
                                    descriptionId={descriptionId}
                                    coinSymbol={coinSymbol}
                                    isChecked={pendingSpeed === speed}
                                    onChange={() => {
                                        if (!isSubmitting) {
                                            handleSelect(speed);
                                        }
                                    }}
                                    testID={`@trading/exchange/bridge-speed-option-${speed}`}
                                />
                            );
                        })}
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

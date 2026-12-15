import { type Ref, forwardRef, useEffect, useRef, useState } from 'react';
import { useSelector } from 'react-redux';

import { type BottomSheetModalMethods } from '@gorhom/bottom-sheet/lib/typescript/types';

import { type DeviceKey } from '@suite-common/suite-types';
import { getNetwork } from '@suite-common/wallet-config';
import {
    BottomSheetModal,
    Box,
    Button,
    Card,
    CheckBox,
    HStack,
    PressableOpacity,
    ScreenFooterGradient,
    Text,
    VStack,
} from '@suite-native/atoms';
import { NetworkIcon } from '@suite-native/icons';
import { Translation, useTranslate } from '@suite-native/intl';
import { type NetworkSymbol } from '@trezor/network-module-types';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { type NativeAccountsWithNetworksRootState, selectNetworkFilterOptions } from '../selectors';
import { type NetworkFilterType } from '../types';

type NetworkFilterBottomSheetProps = {
    deviceKey: DeviceKey | undefined;
    selectedNetworks: NetworkSymbol[];
    onApply: (selected: NetworkSymbol[]) => void;
    onClear: () => void;
    type: NetworkFilterType;
};

const textContentStyle = prepareNativeStyle(_ => ({
    flex: 1,
    minHeight: 44, // ensures same height of network cards with no accounts
    justifyContent: 'center',
}));

export const NetworkFilterBottomSheet = forwardRef(
    (
        { deviceKey, selectedNetworks, onApply, onClear, type }: NetworkFilterBottomSheetProps,
        ref: Ref<BottomSheetModalMethods>,
    ) => {
        const { translate } = useTranslate();
        const { applyStyle } = useNativeStyles();

        const [pendingSelection, setPendingSelection] = useState<NetworkSymbol[]>(selectedNetworks);
        const selectedNetworksRef = useRef(selectedNetworks);
        selectedNetworksRef.current = selectedNetworks;

        const options = useSelector((state: NativeAccountsWithNetworksRootState) =>
            selectNetworkFilterOptions(state, type, deviceKey),
        );

        useEffect(() => {
            setPendingSelection(selectedNetworks);
        }, [selectedNetworks]);

        const handleDismiss = () => {
            setPendingSelection(selectedNetworksRef.current);
        };

        const handleSelectNetwork = (symbol: NetworkSymbol) => {
            setPendingSelection(prev =>
                prev.includes(symbol) ? prev.filter(s => s !== symbol) : [...prev, symbol],
            );
        };

        const dismissBottomSheet = () => {
            if (ref && 'current' in ref) {
                ref.current?.dismiss();
            }
        };

        const handleConfirmSelection = () => {
            onApply(pendingSelection);
            dismissBottomSheet();
        };

        const handleClear = () => {
            onClear();
            dismissBottomSheet();
        };

        return (
            <BottomSheetModal
                ref={ref}
                title={translate('moduleAccountManagement.accountsScreen.networkFilter.title')}
                isCloseDisplayed
                onDismiss={handleDismiss}
                footer={
                    <>
                        <ScreenFooterGradient />
                        <VStack spacing="sp12" paddingHorizontal="sp16" paddingBottom="sp16">
                            <Button onPress={handleConfirmSelection}>
                                <Translation id="moduleAccountManagement.accountsScreen.networkFilter.applyButton" />
                            </Button>
                            <Button intent="neutral" priority="secondary" onPress={handleClear}>
                                <Translation id="moduleAccountManagement.accountsScreen.networkFilter.clearButton" />
                            </Button>
                        </VStack>
                    </>
                }
            >
                <VStack spacing="sp12" paddingBottom="sp16">
                    {options.map(({ symbol, accountCount }) => (
                        <PressableOpacity key={symbol} onPress={() => handleSelectNetwork(symbol)}>
                            <Card noPadding noShadow>
                                <HStack
                                    marginHorizontal="sp16"
                                    marginVertical="sp12"
                                    alignItems="center"
                                    spacing="sp16"
                                >
                                    <NetworkIcon symbol={symbol} size={32} />
                                    <Box style={applyStyle(textContentStyle)}>
                                        <Text variant="body-md-strong">
                                            {getNetwork(symbol).name}
                                        </Text>
                                        {accountCount && (
                                            <Text variant="body-sm" color="contentSecondary">
                                                <Translation
                                                    id="moduleAccountManagement.accountsScreen.networkFilter.accountCount"
                                                    values={{ count: accountCount }}
                                                />
                                            </Text>
                                        )}
                                    </Box>
                                    <CheckBox
                                        isChecked={pendingSelection.includes(symbol)}
                                        onChange={() => handleSelectNetwork(symbol)}
                                    />
                                </HStack>
                            </Card>
                        </PressableOpacity>
                    ))}
                </VStack>
            </BottomSheetModal>
        );
    },
);

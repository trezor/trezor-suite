import { useSelector } from 'react-redux';

import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import {
    cancelDiscoveryForRestartThunk,
    runDiscoveryThunk,
    startDiscoveryThunk,
} from '@suite-common/wallet-core';
import { events, injectNativeAnalytics } from '@suite-native/analytics';
import {
    Box,
    Button,
    Card,
    Text,
    TextDivider,
    VStack,
    useBottomSheetModal,
} from '@suite-native/atoms';
import { EmptyWalletSvg } from '@suite-native/device';
import { Translation } from '@suite-native/intl';
import { EmptyWalletInfoSheet, PassphraseContentScreenWrapper } from '@suite-native/passphrase';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

const cardStyle = prepareNativeStyle(utils => ({
    borderColor: utils.colors.borderNeutral,
    borderWidth: utils.borders.widths.small,
    gap: utils.spacings.sp16,
}));

export const PassphraseEmptyWalletScreen = () => {
    const { applyStyle } = useNativeStyles();
    const { bottomSheetRef, openModal, closeModal } = useBottomSheetModal();
    const { analytics, dispatch } = useServices(injectNativeAnalytics, injectDispatch);

    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );

    const handleTryAgain = () => {
        if (device) {
            dispatch(cancelDiscoveryForRestartThunk(device));
            dispatch(
                startDiscoveryThunk({
                    device,
                    trigger: 'add-wallet',
                    isAddingHiddenWallet: true,
                    isAddingExistingWallet: false,
                }),
            );
            dispatch(runDiscoveryThunk({ device }));
        }
        analytics.report({ type: events.passphraseTryAgainEvent.name });
    };

    return (
        <PassphraseContentScreenWrapper
            deviceKey={selectedDeviceKey}
            title={<Translation id="modulePassphrase.emptyPassphraseWallet.title" />}
        >
            <Card style={applyStyle(cardStyle)}>
                <VStack alignItems="center" spacing={0}>
                    <EmptyWalletSvg />
                    <Text variant="body-md-strong" textAlign="center">
                        <Translation id="modulePassphrase.emptyPassphraseWallet.confirmCard.description" />
                    </Text>
                </VStack>
                <Button
                    onPress={openModal}
                    testID="@passphrase/emptyPassphraseWallet/confirmButton"
                >
                    <Translation id="modulePassphrase.emptyPassphraseWallet.confirmCard.button" />
                </Button>
            </Card>
            <TextDivider
                title="generic.orSeparator"
                lineColor="borderNeutral"
                textColor="contentSecondary"
            />
            <VStack marginHorizontal="sp16" spacing="sp16">
                <VStack alignItems="center" spacing="sp4">
                    <Text textAlign="center" variant="body-md-strong">
                        <Translation id="modulePassphrase.emptyPassphraseWallet.expectingPassphraseWallet.title" />
                    </Text>
                    <Text textAlign="center" color="contentSecondary">
                        <Translation id="modulePassphrase.emptyPassphraseWallet.expectingPassphraseWallet.description" />
                    </Text>
                </VStack>
                <Box>
                    <Button intent="neutral" priority="secondary" onPress={handleTryAgain}>
                        <Translation id="modulePassphrase.emptyPassphraseWallet.expectingPassphraseWallet.button" />
                    </Button>
                </Box>
            </VStack>
            <EmptyWalletInfoSheet onCloseModal={closeModal} ref={bottomSheetRef} />
        </PassphraseContentScreenWrapper>
    );
};

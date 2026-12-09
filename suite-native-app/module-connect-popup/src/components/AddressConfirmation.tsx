import { useSelector } from 'react-redux';

import {
    connectPopupActions,
    connectPopupVerifyAddressThunk,
    getPermissionDeferred,
    selectConnectPopupCall,
    selectConnectPopupDisplayDevice,
} from '@suite-common/connect-popup';
import { getDeviceLabelOrName } from '@suite-common/device';
import { Button, Card, HStack, IconButton, Text, TitleHeader, VStack } from '@suite-native/atoms';
import { AddressFormatter } from '@suite-native/formatters';
import { Translation } from '@suite-native/intl';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

export const AddressConfirmation = () => {
    const { dispatch } = useServices(injectDispatch);
    const popupCall = useSelector(selectConnectPopupCall);
    // The wallet the addresses are exported from.
    const device = useSelector(selectConnectPopupDisplayDevice);
    const deviceLabel = getDeviceLabelOrName(device);
    // todo: only makes sense if device is already authorized (has state)
    const passphraseWalletLabel = device?.useEmptyPassphrase ? (
        <Translation id="deviceManager.wallet.standard" />
    ) : (
        <Translation
            id="deviceManager.wallet.defaultPassphrase"
            values={{ index: device?.walletNumber }}
        />
    );

    const onFinish = () => {
        dispatch(connectPopupActions.finishCall());
    };
    const onConfirm = () => {
        getPermissionDeferred()?.resolve();
    };
    const onVerify = (index: number) => {
        dispatch(connectPopupVerifyAddressThunk({ index }));
    };

    if (popupCall?.state !== 'address-confirmation') return null;

    const isVerifyingOnDevice = popupCall.addresses.some(({ loading }) => loading);

    return (
        <VStack testID="@popup/address-confirmation" spacing="sp16" flex={1}>
            {popupCall.exported ? (
                <TitleHeader
                    title={<Translation id="moduleConnectPopup.confirmAddress.title" />}
                    subtitle={<Translation id="moduleConnectPopup.confirmAddress.message" />}
                />
            ) : (
                <TitleHeader
                    title={<Translation id="moduleConnectPopup.exportAccounts.title" />}
                    subtitle={
                        <Translation
                            id="moduleConnectPopup.exportAccounts.message"
                            values={{
                                passphraseWalletLabel: (
                                    <Text variant="body-md">{passphraseWalletLabel}</Text>
                                ),
                                deviceLabel: <Text variant="body-md">{deviceLabel}</Text>,
                                thirdParty: (
                                    <Text variant="body-md">{popupCall.source.origin}</Text>
                                ),
                            }}
                        />
                    }
                />
            )}
            <Card>
                <VStack>
                    {popupCall.addresses.map((item, index) => (
                        <HStack
                            key={index}
                            alignItems="center"
                            justifyContent="space-between"
                            padding="sp8"
                        >
                            <AddressFormatter
                                value={item.address}
                                format="full"
                                variant="body-sm"
                                style={{ flex: 1 }}
                            />
                            <IconButton
                                size="medium"
                                intent={item.validated === 'valid' ? 'brand' : 'neutral'}
                                priority={item.validated === 'valid' ? 'primary' : 'secondary'}
                                iconName={
                                    item.validated === 'valid' ? 'checkCircle' : 'trezorDevices'
                                }
                                onPress={() => onVerify(index)}
                                isDisabled={isVerifyingOnDevice}
                            />
                        </HStack>
                    ))}
                </VStack>
            </Card>

            <Button
                testID="@popup/confirm-addresses"
                onPress={popupCall.exported ? onFinish : onConfirm}
                isDisabled={isVerifyingOnDevice}
            >
                <Translation id="moduleConnectPopup.confirm" />
            </Button>
        </VStack>
    );
};

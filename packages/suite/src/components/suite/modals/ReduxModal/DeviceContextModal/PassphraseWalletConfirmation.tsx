import { Translation } from '@suite/intl';
import {
    getPassphraseMaxLength,
    selectDeviceModel,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { selectDiscoveryByDevicePath } from '@suite-common/wallet-core';
import { Banner, Column, H3 } from '@trezor/components';
import { InfoIcon } from '@trezor/icons';

import { useSelector } from '#src/hooks/suite/useSelector';
import { CardWithDevice } from '#src/views/suite/SwitchDevice/CardWithDevice';
import { SwitchDeviceModal } from '#src/views/suite/SwitchDevice/SwitchDeviceModal';

import { PassphraseInputCard } from './PassphraseInputCard';

type PassphraseWalletConfirmationProps = {
    onSubmit: (value: string, passphraseOnDevice?: boolean) => void;
    offerPassphraseOnDevice: boolean;
    onCancel: () => void;
    onBack?: () => void;
    device: TrezorDevice;
    isExistingWallet?: boolean;
};

export const PassphraseWalletConfirmation = ({
    onCancel,
    onBack,
    onSubmit,
    offerPassphraseOnDevice,
    device,
    isExistingWallet,
}: PassphraseWalletConfirmationProps) => {
    // TODO(device-key): Use the `device` prop, which the rest of this modal uses; the passphrase
    // flow can run on a device other than the selected one.
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceModel = useSelector(state => selectDeviceModel(state, selectedDeviceKey));
    const discovery = useSelector(state => selectDiscoveryByDevicePath(state, device.path));

    // Scoped add-wallet flow: REQUEST_PASSPHRASE is kept out of the global modal, so the device is
    // ready for the passphrase once the discovery stores the request.
    const isDeviceLoading = !discovery?.passphraseRequestId;

    return (
        <SwitchDeviceModal onCancel={onCancel}>
            <CardWithDevice onCancel={onCancel} device={device} onBackButtonClick={onBack}>
                <Column gap={12}>
                    <H3>
                        <Translation id="TR_PASSPHRASE_WALLET_CONFIRMATION_STEP3_TITLE" />
                    </H3>
                    <Banner
                        icon={InfoIcon}
                        description={
                            <Translation id="TR_PASSPHRASE_WALLET_CONFIRMATION_STEP3_WARNING" />
                        }
                    />
                    <PassphraseInputCard
                        isDeviceLoading={isDeviceLoading}
                        deviceModel={deviceModel ?? undefined}
                        onSubmit={onSubmit}
                        offerPassphraseOnDevice={offerPassphraseOnDevice}
                        passphraseMaxLength={getPassphraseMaxLength(device)}
                        allowNonAsciiCharacters={isExistingWallet}
                    />
                </Column>
            </CardWithDevice>
        </SwitchDeviceModal>
    );
};

import { useCallback } from 'react';
import { useIntl } from 'react-intl';
import { useSelector } from 'react-redux';

import { Translation, messages } from '@suite/intl';
import { selectDeviceContextWindowType, selectModalRequestId } from '@suite/modal';
import { selectConnectPopupPromptDevice } from '@suite-common/connect-popup';
import { getPassphraseMaxLength } from '@suite-common/device';
import { getDeviceInternalModel } from '@suite-common/suite-utils';
import { Column, H3, Paragraph } from '@trezor/components';
import TrezorConnect, { UI_REQUESTS, UI_RESPONSE } from '@trezor/connect';

import { CardWithDevice } from '#src/views/suite/SwitchDevice/CardWithDevice';
import { SwitchDeviceModal } from '#src/views/suite/SwitchDevice/SwitchDeviceModal';

import { PassphraseInputCard } from './PassphraseInputCard';

export const ConfirmPassphraseBeforeAction = () => {
    // The wallet the passphrase is asked for.
    const device = useSelector(selectConnectPopupPromptDevice);
    const requestId = useSelector(selectModalRequestId);
    const windowType = useSelector(selectDeviceContextWindowType);

    // Global passphrase modal: the device is ready once Connect raises REQUEST_PASSPHRASE.
    const isDeviceLoading = !(windowType === UI_REQUESTS.REQUEST_PASSPHRASE);

    const intl = useIntl();

    const onEnterPassphraseDialogCancel = () =>
        TrezorConnect.cancel({ reason: intl.formatMessage(messages.TR_CANCELLED) });

    const onSubmit = useCallback(
        (value: string, passphraseOnDevice?: boolean) => {
            TrezorConnect.uiResponse({
                type: UI_RESPONSE.RECEIVE_PASSPHRASE,
                payload: {
                    value,
                    save: true,
                    passphraseOnDevice: !!passphraseOnDevice,
                },
                requestId,
            });
        },
        [requestId],
    );

    if (!device) {
        return null;
    }

    const offerPassphraseOnDevice = !!device.features?.capabilities?.includes(
        'Capability_PassphraseEntry',
    );

    return (
        <SwitchDeviceModal onCancel={onEnterPassphraseDialogCancel}>
            <CardWithDevice
                onCancel={onEnterPassphraseDialogCancel}
                device={device}
                forceConnectionInfo={!device.state?.staticSessionId}
            >
                <Column gap={8} padding={{ horizontal: 8 }} margin={{ bottom: 16 }}>
                    <H3>
                        <Translation id="TR_CONFIRM_PASSPHRASE" />
                    </H3>
                    <Paragraph>
                        <Translation id="TR_CONFIRM_PASSPHRASE_WITHOUT_ADVICE_DESCRIPTION" />
                    </Paragraph>
                </Column>
                <PassphraseInputCard
                    isDeviceLoading={isDeviceLoading}
                    deviceModel={getDeviceInternalModel(device)}
                    onSubmit={onSubmit}
                    offerPassphraseOnDevice={offerPassphraseOnDevice}
                    passphraseMaxLength={getPassphraseMaxLength(device)}
                    allowNonAsciiCharacters
                />
            </CardWithDevice>
        </SwitchDeviceModal>
    );
};

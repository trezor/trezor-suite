import { type ReactNode, useRef } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { type DeviceRootState, selectIsDeviceConnected } from '@suite-common/device';
import { selectThpStep } from '@suite-common/thp';
import { selectSelectedFirstThpDevice } from '@suite-common/wallet-core';
import { Column, Image, Modal } from '@trezor/components';

import { ThpCodeEntryStep } from './ThpCodeEntryStep';
import { ThpCodeInvalidStep } from './ThpCodeInvalidStep';
import { ThpPairingConfirmStep } from './ThpPairingConfirmStep';
import { ThpPairingStartStep } from './ThpPairingStartStep';

type ThpPairingStepProps = { heading: ReactNode };

// reflection of packages/suite/src/components/onboarding/ThpPairingStep/ThpPairingStep.tsx
export const ThpPairingStep = ({ heading }: ThpPairingStepProps) => {
    // THP pairing can run on a device that is not selected, so check the device being paired.
    const isDeviceConnected = useSelector((state: DeviceRootState) =>
        selectIsDeviceConnected(state, selectSelectedFirstThpDevice(state)?.key),
    );
    const thpStep = useSelector(selectThpStep);
    const prevStepRef = useRef(thpStep);
    if (thpStep) {
        prevStepRef.current = thpStep;
    }

    if (!isDeviceConnected) {
        return (
            <Modal
                heading={<Translation id="TR_RECONNECT_HEADER" />}
                onCancel={undefined}
                data-testid="@firmware-modal/no-device"
            >
                <Column alignItems="center">
                    <Image image="CONNECT_DEVICE" />
                </Column>
            </Modal>
        );
    }

    // render thpState if set or last known step. fallback to ThpPairingStartStep with loader
    const step = thpStep ?? prevStepRef.current;
    switch (step) {
        case 'BeforeConnectionInfo':
            return <ThpPairingStartStep modalHeading={heading} />;
        case 'ConfirmOnlyConnection':
        case 'ConfirmConnectionBeforePairing':
            return <ThpPairingConfirmStep modalHeading={heading} />;
        case 'CodeEntry':
            return <ThpCodeEntryStep modalHeading={heading} />;
        case 'CodeInvalid':
            return <ThpCodeInvalidStep modalHeading={heading} />;

        default:
            return <ThpPairingStartStep modalHeading={heading} isLoading />;
    }
};

import { Translation } from '@suite/intl';
import { selectModalRequestId } from '@suite/modal';
import { selectDeviceButtonRequestsByPath, usePin } from '@suite-common/device';
import { type TrezorDevice } from '@suite-common/suite-types';
import { Modal } from '@trezor/components';
import { ConfirmOnDevicePill } from '@trezor/product-components';

import { PinMatrix } from '#src/components/suite/PinMatrix/PinMatrix';
import { useSelector } from '#src/hooks/suite/useSelector';

type PinModalProps = {
    device: TrezorDevice;
};

export const PinModal = ({ device }: PinModalProps) => {
    const requestId = useSelector(selectModalRequestId);
    const buttonRequests = useSelector(state =>
        selectDeviceButtonRequestsByPath(state, device.path),
    );
    const {
        isSettingNewPin,
        isSettingNewWipeCode,
        hasInvalidAttempts,
        onCancel,
        handlePinSubmit,
        setPin,
        pin,
        submitted,
    } = usePin(buttonRequests, requestId);
    if (!device.features) return null;

    const getHeading = () => {
        const pinRequestType = buttonRequests[buttonRequests.length - 1];

        switch (pinRequestType?.code) {
            case 'PinMatrixRequestType_NewFirst':
                return 'TR_ENTER_NEW_PIN';
            case 'PinMatrixRequestType_NewSecond':
                return 'TR_RE_ENTER_NEW_PIN';
            case 'PinMatrixRequestType_WipeCodeFirst':
                return 'TR_ENTER_WIPECODE';
            case 'PinMatrixRequestType_WipeCodeSecond':
                return 'TR_RE_ENTER_WIPECODE';
            default:
                return 'TR_ENTER_PIN';
        }
    };

    const getExplanation = () => {
        if (hasInvalidAttempts) {
            return 'TR_PIN_MISMATCH_HEADING';
        }

        if (isSettingNewPin || isSettingNewWipeCode) {
            return 'TR_MAXIMUM_PIN_LENGTH';
        }

        return undefined;
    };

    return (
        <Modal.Backdrop>
            <ConfirmOnDevicePill
                title={<Translation id="TR_CONFIRM_ON_TREZOR" />}
                deviceModelInternal={device.features?.internal_model}
                deviceUnitColor={device?.features?.unit_color}
                onCancel={onCancel}
            />
            <Modal.ModalBase
                heading={<Translation id={getHeading()} />}
                data-testid="@modal/pin"
                width={400}
                bottomContent={
                    <>
                        <Modal.Button
                            onClick={handlePinSubmit}
                            data-testid="@pin/submit-button"
                            isDisabled={submitted}
                            flex="1"
                        >
                            <Translation id="TR_CONFIRM" />
                        </Modal.Button>
                        <Modal.Button
                            onClick={onCancel}
                            intent="neutral"
                            priority="secondary"
                            flex="1"
                        >
                            <Translation id="TR_CANCEL" />
                        </Modal.Button>
                    </>
                }
            >
                <PinMatrix
                    pin={pin}
                    setPin={setPin}
                    onSubmit={handlePinSubmit}
                    // show explanation when either setting a new pin or wipe code or entering existing pin but has at least one invalid attempt
                    explanation={getExplanation()}
                    isDisabled={submitted}
                />
            </Modal.ModalBase>
        </Modal.Backdrop>
    );
};

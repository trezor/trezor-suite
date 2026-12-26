import { Translation } from '@suite/intl';
import { getDeviceLabelOrName } from '@suite-common/device';
import { Modal } from '@trezor/components';
import { type Device } from '@trezor/connect';

type PinInvalidModalProps = {
    /** The device which has asked for the PIN, which may not be the selected one. */
    device: Device;
    onCancel: () => void;
};

export const PinInvalidModal = ({ device, onCancel }: PinInvalidModalProps) => {
    const deviceLabel = getDeviceLabelOrName(device);

    return (
        <Modal.Backdrop>
            <Modal.ModalBase
                heading={<Translation id="TR_ENTERED_PIN_NOT_CORRECT" values={{ deviceLabel }} />}
                onCancel={onCancel}
                data-testid="@modal/pin"
                width={400}
                bottomContent={
                    <>
                        <Modal.Button onClick={onCancel} intent="neutral" priority="secondary">
                            <Translation id="TR_CANCEL" />
                        </Modal.Button>
                    </>
                }
            >
                Looks like you do not remember your PIN. Step away, take a deep breath and try again
                later. You may have noticed that pin processing time doubles after each invalid
                attempt.
            </Modal.ModalBase>
        </Modal.Backdrop>
    );
};

import { useState } from 'react';

import { Translation } from '@suite/intl';
import { Banner, Card, Column, H3, Modal, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { QuestionFilledIcon, ShieldWarningIcon, WarningFilledIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import {
    toggleDeviceAuthenticityCheck,
    toggleFirmwareAuthenticityChecks,
} from '#src/actions/suite/suiteActions';
import { CheckItem } from '#src/components/suite/CheckItem';

const SECURITY_CHECK_OPT_OUTS = {
    'device-authenticity-check-opt-out': {
        toggleCheck: toggleDeviceAuthenticityCheck,
        title: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_TITLE',
        description: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_DESCRIPTION_3',
        questionBanner: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_DESCRIPTION_1',
        warningBanner: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_DESCRIPTION_2',
        button: 'TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_BUTTON',
        buttonTestId: '@device-authenticity/opt-out-button',
        checkboxTestId: '@device-authenticity/checkbox',
    },
    'firmware-authenticity-checks-opt-out': {
        toggleCheck: toggleFirmwareAuthenticityChecks,
        title: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_TITLE',
        description: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_DESCRIPTION_3',
        questionBanner: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_DESCRIPTION_1',
        warningBanner: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_DESCRIPTION_2',
        button: 'TR_DEVICE_FIRMWARE_REVISION_CHECK_MODAL_BUTTON',
        buttonTestId: '@device-firmware-revision/opt-out-button',
        checkboxTestId: '@device-firmware-revision/checkbox',
    },
} as const;

type SecurityCheckOptOutModalProps = {
    type: keyof typeof SECURITY_CHECK_OPT_OUTS;
    onCancel: () => void;
};

export const SecurityCheckOptOutModal = ({ type, onCancel }: SecurityCheckOptOutModalProps) => {
    const [isConfirmed, setIsConfirmed] = useState(false);
    const { dispatch } = useServices(injectDispatch);

    const optOut = SECURITY_CHECK_OPT_OUTS[type];

    const handleTurningOffCheck = () => {
        dispatch(optOut.toggleCheck(false));
        onCancel();
    };

    return (
        <Modal
            onCancel={onCancel}
            icon={ShieldWarningIcon}
            width={600}
            bottomContent={
                <>
                    <Modal.Button
                        onClick={handleTurningOffCheck}
                        isDisabled={!isConfirmed}
                        data-testid={optOut.buttonTestId}
                    >
                        <Translation id={optOut.button} />
                    </Modal.Button>
                    <Modal.Button intent="neutral" priority="secondary" onClick={onCancel}>
                        <Translation id="TR_CANCEL" />
                    </Modal.Button>
                </>
            }
            intent="warning"
        >
            <H3>
                <Translation id={optOut.title} />
            </H3>
            <Paragraph intent="neutral" priority="secondary" typographyStyle="body-sm">
                <Translation id={optOut.description} />
            </Paragraph>
            <Column gap={12} margin={{ top: 24 }} alignItems="center">
                <Banner
                    icon={QuestionFilledIcon}
                    description={<Translation id={optOut.questionBanner} />}
                />
                <Banner
                    icon={WarningFilledIcon}
                    description={<Translation id={optOut.warningBanner} />}
                />
            </Column>
            <Card margin={{ top: 20 }}>
                <CheckItem
                    title={<Translation id="TR_DEVICE_AUTHENTICITY_OPT_OUT_MODAL_CHECKBOX_TITLE" />}
                    isChecked={isConfirmed}
                    onClick={() => setIsConfirmed(!isConfirmed)}
                    data-testid={optOut.checkboxTestId}
                />
            </Card>
        </Modal>
    );
};

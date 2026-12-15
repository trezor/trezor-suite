import { type ReactNode } from 'react';

import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDeviceLabelOrName,
    selectIsDeviceBackedUp,
} from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { Banner, Card, Checkbox, Column, H4, Modal, Paragraph } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { WarningIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { PrerequisitesGuide } from '#src/components/suite/PrerequisitesGuide/PrerequisitesGuide';
import { useSelector } from '#src/hooks/suite/useSelector';

type StepCheckSeedProps = {
    deviceWillBeWiped: boolean;
    setIsChecked: (isChecked: boolean) => void;
    isChecked: boolean;
    onClose: () => void;
    resetReducer: () => void;
    install: () => void;
    modalHeading: ReactNode;
    deviceKey: DeviceKey | undefined;
};

export const StepCheckSeed = ({
    deviceWillBeWiped,
    setIsChecked,
    isChecked,
    onClose,
    resetReducer,
    install,
    modalHeading,
    deviceKey,
}: StepCheckSeedProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const deviceLabel = useSelector(state => selectDeviceLabelOrName(state, device?.key));
    const isDeviceBackedUp = useSelector(state => selectIsDeviceBackedUp(state, device?.key));

    const { dispatch } = useServices(injectDispatch);

    if (!device?.connected || !device?.features) {
        return <PrerequisitesGuide deviceKey={device?.key} />;
    }

    const getContent = () => {
        if (deviceWillBeWiped) {
            return {
                heading: isDeviceBackedUp ? (
                    <Translation id="TR_CONTINUE_ONLY_WITH_SEED" />
                ) : (
                    <Translation id="TR_DEVICE_LABEL_IS_NOT_BACKED_UP" values={{ deviceLabel }} />
                ),
                description: (
                    <>
                        <Paragraph intent="neutral" priority="secondary">
                            <Translation
                                id={
                                    isDeviceBackedUp
                                        ? 'TR_CONTINUE_ONLY_WITH_SEED_DESCRIPTION'
                                        : 'TR_SWITCH_FIRMWARE_NO_BACKUP'
                                }
                            />
                        </Paragraph>
                        <Paragraph intent="neutral" priority="secondary">
                            <Translation
                                id={
                                    isDeviceBackedUp
                                        ? 'TR_CONTINUE_ONLY_WITH_SEED_DESCRIPTION_2'
                                        : 'TR_SWITCH_FIRMWARE_NO_BACKUP_2'
                                }
                            />
                        </Paragraph>
                    </>
                ),
                checkbox: <Translation id="TR_READ_AND_UNDERSTOOD" />,
            };
        }

        return isDeviceBackedUp
            ? {
                  heading: <Translation id="TR_SECURITY_CHECKPOINT_GOT_SEED" />,
                  description: (
                      <Paragraph intent="neutral" priority="secondary">
                          <Translation id="TR_BEFORE_ANY_FURTHER_ACTIONS" />
                      </Paragraph>
                  ),
                  checkbox: <Translation id="FIRMWARE_USER_HAS_SEED_CHECKBOX_DESC" />,
              }
            : {
                  heading: (
                      <Translation id="TR_DEVICE_LABEL_IS_NOT_BACKED_UP" values={{ deviceLabel }} />
                  ),
                  description: (
                      <Paragraph intent="neutral" priority="secondary">
                          <Translation id="TR_FIRMWARE_IS_POTENTIALLY_RISKY" />
                      </Paragraph>
                  ),
                  checkbox: <Translation id="FIRMWARE_USER_TAKES_RESPONSIBILITY_CHECKBOX_DESC" />,
              };
    };

    const { heading, description, checkbox } = getContent();

    return (
        <Modal.ModalBase
            onCancel={onClose}
            data-testid="@firmware-modal"
            heading={modalHeading}
            bottomContent={
                <>
                    <Modal.Button
                        onClick={install}
                        data-testid="@firmware/confirm-seed-button"
                        isDisabled={!device?.connected || !isChecked}
                        intent={deviceWillBeWiped ? 'critical' : 'brand'}
                    >
                        <Translation
                            id={deviceWillBeWiped ? 'TR_WIPE_AND_REINSTALL' : 'TR_INSTALL'}
                        />
                    </Modal.Button>
                    <Modal.Button
                        intent="neutral"
                        priority="secondary"
                        onClick={() => {
                            resetReducer();
                            dispatch(
                                gotoThunk({
                                    routeName: isDeviceBackedUp ? 'recovery-index' : 'backup-index',
                                }),
                            );
                        }}
                    >
                        <Translation id={isDeviceBackedUp ? 'TR_CHECK_SEED' : 'TR_CREATE_BACKUP'} />
                    </Modal.Button>
                </>
            }
        >
            <Column gap={16}>
                <Column gap={8} margin={{ bottom: 8 }}>
                    <H4>{heading}</H4>
                    {description}
                </Column>
                {deviceWillBeWiped && (
                    <Banner
                        intent="critical"
                        icon={WarningIcon}
                        description={<Translation id="TR_FIRMWARE_SWITCH_WARNING_3" />}
                    />
                )}
                <Card>
                    <Checkbox
                        isChecked={isChecked}
                        onChange={() => setIsChecked(!isChecked)}
                        data-testid="@firmware/confirm-seed-checkbox"
                    >
                        {checkbox}
                    </Checkbox>
                </Card>
            </Column>
        </Modal.ModalBase>
    );
};

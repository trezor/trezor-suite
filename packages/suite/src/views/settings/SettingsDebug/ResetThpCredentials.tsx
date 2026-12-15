import { useState } from 'react';

import { deviceActions, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { removeThpCredentialsThunk } from '@suite-common/thp';
import { notificationsActions } from '@suite-common/toast-notifications';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { useSelector } from '#src/hooks/suite/useSelector';

type ResetThpCredentialsProps = {
    deviceKey: DeviceKey | undefined;
};

export const ResetThpCredentials = ({ deviceKey }: ResetThpCredentialsProps) => {
    const [isLoading, setIsLoading] = useState(false);
    const { dispatch } = useServices(injectDispatch);
    const device = useSelector(state => selectDeviceByKey(state, deviceKey));

    const onClick = async () => {
        if (!device) {
            return null;
        }

        setIsLoading(true);

        await dispatch(removeThpCredentialsThunk({ device })).unwrap();

        // This is a bit of a hack, to force use to reconnect the device. Device still has
        // the session, but Suite discarded all THP credentials.
        dispatch(deviceActions.deviceDisconnect(device));

        dispatch(notificationsActions.addToast({ type: 'thp-credentials-reset' }));

        setTimeout(() => setIsLoading(false), 300);
    };

    return (
        <SectionItem
            data-testid="@settings/debug/reset-thp-credentials"
            title="Reset THP credentials"
            description="Delete all THP credentials stored in the Suite for the connected device."
            actions={
                <SectionItem.Button
                    tooltip={{
                        isActive: !device,
                        content: 'Connect device to reset THP credentials',
                    }}
                    isDisabled={!device}
                    onClick={onClick}
                    isLoading={isLoading}
                >
                    Reset
                </SectionItem.Button>
            }
        />
    );
};

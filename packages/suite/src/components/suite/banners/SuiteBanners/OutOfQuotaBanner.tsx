import { useExternalLink } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import {
    noQuotaLeftWarningDismissed,
    selectShouldDisplayOutOfQuotaAlert,
} from '@suite-common/suite-sync-quota-manager';
import { type DeviceKey } from '@suite-common/suite-types';
import { Banner, Button, IconButton } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { InfoIcon, XIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { TREZOR_SUPPORT_URL } from '@trezor/urls';

import { useSelector } from '#src/hooks/suite/useSelector';

type OutOfQuotaBannerProps = {
    deviceKey: DeviceKey | undefined;
};

export const OutOfQuotaBanner = ({ deviceKey }: OutOfQuotaBannerProps) => {
    const { dispatch } = useServices(injectDispatch);

    const href = useExternalLink(TREZOR_SUPPORT_URL);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    const shouldDisplay = useSelector(selectShouldDisplayOutOfQuotaAlert);

    if (shouldDisplay === false) return null;

    const handleDismiss = () => {
        if (!device?.id) return false;

        dispatch(noQuotaLeftWarningDismissed({ deviceId: device.id }));
    };

    return (
        <Banner
            intent="info"
            icon={InfoIcon}
            data-testid="@notification/suite-sync-out-of-quota"
            description={<Translation id="TR_SUITE_SYNC_OUT_OF_QUOTA_BANNER_DESCRIPTION" />}
            rightContent={
                <>
                    <Button intent="info" href={href}>
                        <Translation id="TR_CONTACT_SUPPORT" />
                    </Button>
                    <IconButton
                        icon={XIcon}
                        intent="info"
                        priority="secondary"
                        data-testid="@notification/suite-sync-out-of-quota/dismiss"
                        onClick={handleDismiss}
                        tooltip={{ content: <Translation id="TR_DISMISS" /> }}
                    />
                </>
            }
        />
    );
};

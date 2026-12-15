import { useSelector } from 'react-redux';

import { events, injectDesktopAnalytics } from '@suite/analytics';
import { LearnMoreButton } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { selectIsN4w1BackupEnabled } from '@suite/settings';
import { doesSupportMultiShare } from '@suite-common/backup';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { HELP_CENTER_MULTI_SHARE_BACKUP_URL } from '@trezor/urls';

type MultiShareBackupProps = { deviceKey: DeviceKey | undefined; isDeviceLocked: boolean };

export const MultiShareBackup = ({ deviceKey, isDeviceLocked }: MultiShareBackupProps) => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isN4w1BackupEnabled = useSelector(selectIsN4w1BackupEnabled);
    const isBackupRequired = device?.features?.backup_availability === 'Required';

    // When N4W1 backup is enabled, multi-share backup is replaced by the NFC-based
    // additional backup flow (CreateWalletBackup), which uses a different backup method.
    if (
        isN4w1BackupEnabled ||
        !device?.features ||
        !doesSupportMultiShare(device.features) ||
        isBackupRequired
    ) {
        return;
    }

    const handleClick = () => {
        analytics.report({
            type: events.settingsDeviceMultiShareBackupEvent.name,
            payload: { action: 'start' },
        });

        dispatch(gotoThunk({ routeName: 'create-multi-share-backup' }));
    };

    return (
        <SectionItem
            title={<Translation id="TR_MULTI_SHARE_BACKUP" />}
            description={<Translation id="TR_MULTI_SHARE_BACKUP_DESCRIPTION" />}
            bottomContent={<LearnMoreButton url={HELP_CENTER_MULTI_SHARE_BACKUP_URL} />}
            actions={
                <SectionItem.Button
                    intent="brand"
                    data-testid="@settings/device/create-multi-share-backup-button"
                    onClick={handleClick}
                    isDisabled={isDeviceLocked}
                    tooltip={{
                        isActive: isDeviceLocked,
                        content: <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />,
                    }}
                >
                    <Translation id="TR_CREATE_MULTI_SHARE_BACKUP" />
                </SectionItem.Button>
            }
        />
    );
};

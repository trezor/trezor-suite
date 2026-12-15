import { useSelector } from 'react-redux';

import { LearnMoreButton } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor, gotoThunk } from '@suite/router';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { HELP_CENTER_RECOVERY_SEED_URL } from '@trezor/urls';

interface BackupRecoverySeedProps {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
}

export const BackupRecoverySeed = ({ deviceKey, isDeviceLocked }: BackupRecoverySeedProps) => {
    const { dispatch } = useServices(injectDispatch);
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));

    const needsBackup = device?.features?.backup_availability === 'Required';

    const handleClick = () =>
        dispatch(gotoThunk({ routeName: 'backup-index', params: { cancelable: true } }));

    if (!needsBackup) return null;

    return (
        <Anchor anchorId={SettingsAnchor.BackupRecoverySeed}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_BACKUP_RECOVERY_SEED" />}
                    description={<Translation id="TR_BACKUP_SUBHEADING_1" />}
                    bottomContent={<LearnMoreButton url={HELP_CENTER_RECOVERY_SEED_URL} />}
                    actions={
                        <SectionItem.Button
                            data-testid="@settings/device/create-backup-button"
                            onClick={handleClick}
                            isDisabled={isDeviceLocked}
                            tooltip={{
                                isActive: isDeviceLocked,
                                content: (
                                    <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                                ),
                            }}
                        >
                            <Translation id="TR_CREATE_BACKUP" />
                        </SectionItem.Button>
                    }
                />
            )}
        </Anchor>
    );
};

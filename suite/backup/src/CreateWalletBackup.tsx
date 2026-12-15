import { useSelector } from 'react-redux';

import styled from 'styled-components';

import { LearnMoreButton } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { selectIsN4w1BackupEnabled } from '@suite/settings';
import { hasSlip39Backup, isBackupComplete } from '@suite-common/backup';
import { type DeviceRootState, selectDeviceByKey } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import { HELP_CENTER_MULTI_SHARE_BACKUP_URL } from '@trezor/urls';

const DisabledWrapper = styled.div<{ $isDisabled: boolean }>`
    ${({ $isDisabled }) => $isDisabled && 'opacity: 0.5;'}
`;

type CreateWalletBackupProps = {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
};

export const CreateWalletBackup = ({ deviceKey, isDeviceLocked }: CreateWalletBackupProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const { dispatch } = useServices(injectDispatch);
    const isN4w1BackupEnabled = useSelector(selectIsN4w1BackupEnabled);

    const features = device?.features;
    const isBackupDone = features !== undefined && isBackupComplete(features);
    const canExtendBackup = features !== undefined && hasSlip39Backup(features);

    if (!isN4w1BackupEnabled || !canExtendBackup) {
        return null;
    }

    const isActionDisabled = isDeviceLocked || !isBackupDone;

    const handleClick = () => {
        dispatch(gotoThunk({ routeName: 'create-wallet-backup' }));
    };

    return (
        <DisabledWrapper $isDisabled={!isBackupDone}>
            <SectionItem
                title={<Translation id="TR_CREATE_NEW_WALLET_BACKUP" />}
                description={<Translation id="TR_CREATE_NEW_WALLET_BACKUP_DESCRIPTION" />}
                bottomContent={<LearnMoreButton url={HELP_CENTER_MULTI_SHARE_BACKUP_URL} />}
                actions={
                    <SectionItem.Button
                        intent="brand"
                        onClick={handleClick}
                        isDisabled={isActionDisabled}
                        tooltip={{
                            isActive: isDeviceLocked,
                            content: (
                                <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                            ),
                        }}
                    >
                        <Translation id="TR_CREATE_NEW_WALLET_BACKUP" />
                    </SectionItem.Button>
                }
            />
        </DisabledWrapper>
    );
};

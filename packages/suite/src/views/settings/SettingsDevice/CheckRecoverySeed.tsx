import { useDevice } from '@suite/device';
import { LearnMoreButton } from '@suite/external-links';
import { Translation } from '@suite/intl';
import { Anchor, SettingsAnchor, gotoThunk } from '@suite/router';
import { type DeviceKey } from '@suite-common/suite-types';
import { getCheckBackupUrl } from '@suite-common/suite-utils';
import { useServices } from '@trezor/dependency-injection';
import { SectionItem } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';

import { preloadForegroundApp } from '#src/components/suite/modals/ModalSwitcher/lazyForegroundApps';

interface CheckRecoverySeedProps {
    deviceKey: DeviceKey | undefined;
    isDeviceLocked: boolean;
}

export const CheckRecoverySeed = ({ deviceKey, isDeviceLocked }: CheckRecoverySeedProps) => {
    const { dispatch } = useServices(injectDispatch);
    const { device } = useDevice(deviceKey);

    const needsBackup = device?.features?.backup_availability === 'Required';
    const learnMoreUrl = getCheckBackupUrl(device);

    const handleClick = () =>
        dispatch(gotoThunk({ routeName: 'recovery-index', params: { cancelable: true } }));
    const handlePreload = () => preloadForegroundApp('recovery');

    if (needsBackup) return null;

    return (
        <Anchor anchorId={SettingsAnchor.CheckRecoverySeed}>
            {({ anchorId, anchorRef, shouldHighlight }) => (
                <SectionItem
                    data-testid={anchorId}
                    ref={anchorRef}
                    shouldHighlight={shouldHighlight}
                    title={<Translation id="TR_CHECK_RECOVERY_SEED" />}
                    description={<Translation id="TR_CHECK_RECOVERY_SEED_DESCRIPTION" />}
                    bottomContent={
                        learnMoreUrl ? <LearnMoreButton url={learnMoreUrl} /> : undefined
                    }
                    actions={
                        <SectionItem.Button
                            data-testid="@settings/device/check-seed-button"
                            onClick={handleClick}
                            onMouseEnter={handlePreload}
                            onFocus={handlePreload}
                            isDisabled={isDeviceLocked}
                            intent="brand"
                            tooltip={{
                                isActive: isDeviceLocked,
                                content: (
                                    <Translation id="TR_SETTINGS_DEVICE_BANNER_TITLE_REMEMBERED" />
                                ),
                            }}
                        >
                            <Translation id="TR_CHECK_SEED" />
                        </SectionItem.Button>
                    }
                />
            )}
        </Anchor>
    );
};

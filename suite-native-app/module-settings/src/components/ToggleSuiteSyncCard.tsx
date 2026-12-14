import { useContext } from 'react';
import { useSelector } from 'react-redux';

import { events } from '@suite-common/analytics';
import { type DeviceRootState, selectDeviceStaticSessionId } from '@suite-common/device';
import { selectIsSuiteSyncEnabled } from '@suite-common/suite-sync';
import { injectTurnOffSuiteSync, injectTurnOnSuiteSync } from '@suite-common/suite-sync-types';
import { type DeviceKey } from '@suite-common/suite-types';
import { useAlert } from '@suite-native/alerts';
import { injectNativeAnalytics, events as nativeEvents } from '@suite-native/analytics';
import { TouchableSwitchRow } from '@suite-native/atoms';
import { Translation } from '@suite-native/intl';
import { StorageContext } from '@suite-native/storage';
import { useShowSuiteSyncEnabledToast, useSuiteSyncErrorHandler } from '@suite-native/suite-sync';
import { useServices } from '@trezor/dependency-injection';

type ToggleSuiteSyncCardProps = {
    deviceKey: DeviceKey | undefined;
};

export const ToggleSuiteSyncCard = ({ deviceKey }: ToggleSuiteSyncCardProps) => {
    const { analytics } = useServices(injectNativeAnalytics);
    const storageContext = useContext(StorageContext);
    const { showAlert } = useAlert();
    const { showSuiteSyncEnabledToast } = useShowSuiteSyncEnabledToast();

    const { turnOffSuiteSync, turnOnSuiteSync } = useServices(
        injectTurnOffSuiteSync,
        injectTurnOnSuiteSync,
    );

    const { handleSuiteSyncError } = useSuiteSyncErrorHandler();
    const isSuiteSyncEnabled = useSelector(selectIsSuiteSyncEnabled);
    const deviceStaticSessionId = useSelector((state: DeviceRootState) =>
        selectDeviceStaticSessionId(state, deviceKey),
    );

    const showSuiteSyncDisableConfirmationAlert = () => {
        showAlert({
            title: <Translation id="suiteSync.disableAlert.title" />,
            description: <Translation id="suiteSync.disableAlert.description" />,
            primaryButtonTitle: <Translation id="suiteSync.disableAlert.cta" />,
            onPressPrimaryButton: () => {
                turnOffSuiteSync({
                    ensureSettingsPersisted: () => storageContext?.flush(),
                });

                analytics.report({
                    type: events.settingsGeneralLabelingEvent.name,
                    payload: {
                        value: 'off',
                    },
                });
            },
            secondaryButtonTitle: <Translation id="generic.buttons.cancel" />,
        });
    };

    const toggleSuiteSync = async (value: boolean) => {
        if (isSuiteSyncEnabled) {
            showSuiteSyncDisableConfirmationAlert();
        } else {
            const result = await turnOnSuiteSync({
                deviceStaticSessionId: deviceStaticSessionId ?? undefined,
            });

            analytics.report({
                type: events.settingsGeneralLabelingEvent.name,
                payload: {
                    value: 'suite-sync',
                },
            });

            if (result.success) {
                showSuiteSyncEnabledToast();
            } else {
                handleSuiteSyncError(result.error);
            }
        }

        analytics.report({
            type: nativeEvents.settingsToggleExperimentalFeatureEvent.name,
            payload: { feature: 'suite-sync', value },
        });
    };

    return (
        <>
            <TouchableSwitchRow
                icon="arrowsClockwise"
                isChecked={isSuiteSyncEnabled}
                onChange={toggleSuiteSync}
                text={<Translation id="moduleSettings.items.features.suiteSync.title" />}
                description={
                    <Translation id="moduleSettings.items.features.suiteSync.toggleDescription" />
                }
                accessibilityLabel="Secure sync toggle"
                testID="settings/suite-sync-touchable-row"
            />
        </>
    );
};

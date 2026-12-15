import { useCallback, useState } from 'react';
import { useSelector } from 'react-redux';

import { canContinue, selectBackup } from '@suite/backup';
import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { CreateNfcBackup, NoNfcTags } from '@suite/nfc';
import { OnboardingCard } from '@suite/onboarding-components';
import { gotoThunk } from '@suite/router';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectIsDeviceBackupRequired,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Badge, Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { CheckIcon, TrezorBackupIcon, WalletIcon, WarningIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { exhaustive } from '@trezor/type-utils';

import { setSecurityStepStatus } from '#src/actions/onboarding/onboardingActions';
import { resetDeviceThunk } from '#src/actions/settings/deviceSettingsActions';
import { BackupSeedCards } from '#src/components/backup/BackupSeedCards';
import { SkipStepConfirmation } from '#src/components/onboarding/SkipStepConfirmation';
import { ConfirmActionModal } from '#src/components/suite/modals/ReduxModal/DeviceContextModal/ConfirmActionModal';
import { useOnboarding } from '#src/hooks/suite/useOnboarding';

type ResetDeviceParams = Omit<Parameters<typeof resetDeviceThunk>[0], 'deviceKey'>;

export const CreateWalletAndBackupStep = () => {
    const [showSkipConfirmation, setShowSkipConfirmation] = useState(false);
    const {
        goToNextStep,
        goToPreviousStep,
        updateAnalytics,
        updateBackupMedium,
        securityStepStatus: status,
        backupType,
        backupMedium,
    } = useOnboarding();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const { isLocked } = useDevice(selectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const { dispatch } = useServices(injectDispatch);
    const backup = useSelector(selectBackup);
    const isDeviceLocked = isLocked();
    const isBackupRequired = useSelector((state: DeviceRootState) =>
        selectIsDeviceBackupRequired(state, device?.key),
    );
    const isNfcBackup = backupMedium === 'nfc';

    const getResetDeviceParams = useCallback(
        (skipBackup: boolean = false): ResetDeviceParams => {
            // All types use skip_backup: false — wallet creation + backup is atomic,
            // matching native device onboarding. If backup fails, device wipes itself.
            const params = (() => {
                switch (backupType) {
                    case 'shamir-single':
                        // Slip39_Single_Extendable — firmware handles single-share Shamir natively,
                        // shows "20 words" without asking for shares/threshold.
                        return { backup_type: 3 as const, skip_backup: skipBackup };
                    case 'shamir-advanced':
                        return { backup_type: 1 as const, skip_backup: skipBackup };
                    case '12-words':
                        return { backup_type: 0 as const, strength: 128, skip_backup: skipBackup };
                    case '24-words':
                        return { backup_type: 0 as const, strength: 256, skip_backup: skipBackup };
                    default:
                        return exhaustive(backupType);
                }
            })();

            if (isNfcBackup) {
                // obviously NFC backup works only for SLIP39
                return {
                    ...params,
                    backup_method: 1,
                    backup_type: 4 as const,
                };
            }

            return params;
        },
        [backupType, isNfcBackup],
    );

    const handleStart = useCallback(async () => {
        updateAnalytics({ backup: 'create' });
        dispatch(setSecurityStepStatus('in-progress'));

        // Wallet creation + backup in one atomic call, same as native device onboarding.
        // If backup fails, the device wipes itself (skip_backup: false).
        const result = await dispatch(
            resetDeviceThunk({ ...getResetDeviceParams(), deviceKey: selectedDeviceKey }),
        );

        if (result?.success) {
            dispatch(setSecurityStepStatus('finished'));
        } else {
            // TODO: why should we go to the default dashboard when there is an error??
            dispatch(gotoThunk({ routeName: 'suite-index' }));
        }
    }, [dispatch, getResetDeviceParams, selectedDeviceKey, updateAnalytics]);

    type HandleSkipBackupParams = { showFinishedScreen?: boolean };

    const handleSkipBackup = useCallback(
        async ({ showFinishedScreen = false }: HandleSkipBackupParams = {}) => {
            updateAnalytics({ backup: 'skip' });
            setShowSkipConfirmation(false);
            dispatch(setSecurityStepStatus('skipping-backup'));
            const result = await dispatch(
                resetDeviceThunk({ ...getResetDeviceParams(true), deviceKey: selectedDeviceKey }),
            );
            if (result?.success) {
                if (showFinishedScreen) {
                    dispatch(setSecurityStepStatus('finished'));
                } else {
                    goToNextStep('set-pin');
                }
            } else {
                dispatch(gotoThunk({ routeName: 'suite-index' }));
            }
        },
        [dispatch, getResetDeviceParams, goToNextStep, selectedDeviceKey, updateAnalytics],
    );

    if (status === 'initial') {
        if (isNfcBackup) {
            return (
                <CreateNfcBackup onBack={() => goToPreviousStep()} onCreateBackup={handleStart} />
            );
        }

        if (backupMedium === null) {
            return (
                <NoNfcTags
                    onBack={() => goToPreviousStep()}
                    onFinishSetup={() => handleSkipBackup({ showFinishedScreen: true })}
                    onCreateWordlistBackup={() => {
                        updateBackupMedium('wordlist');
                        goToPreviousStep();
                    }}
                />
            );
        }

        return (
            <>
                {showSkipConfirmation && (
                    <SkipStepConfirmation
                        onCancel={() => setShowSkipConfirmation(false)}
                        onConfirm={handleSkipBackup}
                    />
                )}
                <OnboardingCard
                    icon={TrezorBackupIcon}
                    heading={
                        <Column gap={8} alignItems="center" justifyContent="center">
                            <Badge intent="neutral" size="medium">
                                <Translation id="TR_NEW_WALLET" />
                            </Badge>
                            <Translation id="TR_CREATE_BACKUP" />
                        </Column>
                    }
                    description={<Translation id="TR_ONBOARDING_BACKUP_SUBHEADING" />}
                    innerActions={
                        <OnboardingCard.Button
                            data-testid="@onboarding/create-backup-button"
                            onClick={handleStart}
                            isDisabled={!canContinue(backup.userConfirmed, isDeviceLocked)}
                        >
                            <Translation id="TR_START_BACKUP" />
                        </OnboardingCard.Button>
                    }
                    outerActions={
                        <OnboardingCard.SecondaryButton
                            onClick={() => setShowSkipConfirmation(true)}
                            data-testid="@onboarding/skip-backup"
                        >
                            <Translation id="TR_SKIP_BACKUP" />
                        </OnboardingCard.SecondaryButton>
                    }
                >
                    <BackupSeedCards />
                </OnboardingCard>
            </>
        );
    }

    if (status === 'finished') {
        if (isBackupRequired) {
            return (
                <OnboardingCard
                    icon={WarningIcon}
                    heading={<Translation id="TR_WALLET_CREATED_NOT_SECURED" />}
                    description={<Translation id="TR_WALLET_CREATED_NOT_SECURED_DESCRIPTION" />}
                    intent="warning"
                    innerActions={
                        <OnboardingCard.Button
                            data-testid="@onboarding/continue-button"
                            onClick={() => goToNextStep()}
                        >
                            <Translation id="TR_CONTINUE_TO_PIN" />
                        </OnboardingCard.Button>
                    }
                />
            );
        }

        return (
            <OnboardingCard
                icon={CheckIcon}
                heading={<Translation id="TR_BACKUP_CREATED" />}
                description={<Translation id="TR_BACKUP_FINISHED_TEXT" />}
                innerActions={
                    <OnboardingCard.Button
                        data-testid="@onboarding/continue-button"
                        onClick={() => goToNextStep()}
                    >
                        <Translation id="TR_BACKUP_FINISHED_BUTTON" />
                    </OnboardingCard.Button>
                }
            />
        );
    }

    // In-progress: wallet creation or backup running on device
    if (status === 'skipping-backup') {
        if (backupMedium === null && device) {
            return (
                <>
                    <NoNfcTags
                        onBack={() => goToPreviousStep()}
                        onFinishSetup={() => handleSkipBackup({ showFinishedScreen: true })}
                        onCreateWordlistBackup={() => updateBackupMedium('wordlist')}
                    />
                    <ConfirmActionModal device={device} enableBackdropClick={false} />
                </>
            );
        }

        return (
            <OnboardingCard
                icon={WalletIcon}
                heading={<Translation id="TR_CREATE_WALLET" />}
                description={
                    <Translation
                        id="TR_ONBOARDING_WILL_CREATE_BACKUP_TYPE"
                        values={{ br: () => <br /> }}
                    />
                }
                device={device}
                isConfirmedOnDevice
                isActionAbortable
            />
        );
    }

    if (isNfcBackup && device) {
        return (
            <>
                <CreateNfcBackup onBack={() => goToPreviousStep()} onCreateBackup={handleStart} />
                <ConfirmActionModal device={device} enableBackdropClick={false} />
            </>
        );
    }

    return (
        <OnboardingCard
            icon={TrezorBackupIcon}
            heading={<Translation id="TR_CREATE_BACKUP" />}
            description={<Translation id="TR_ONBOARDING_TREZOR_WILL_DISPLAY_BACKUP" />}
            device={device}
            isConfirmedOnDevice
            isActionAbortable
        />
    );
};

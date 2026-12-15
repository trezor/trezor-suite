import { TrezorLink } from '@suite/external-links';
import { Translation, type TranslationKey } from '@suite/intl';
import { selectRecoveryWordRequestInputType } from '@suite/modal';
import { OnboardingCard } from '@suite/onboarding-components';
import {
    type RecoveryInputType,
    isRecoveryInputTypeDisabled,
    recoverDeviceThunk,
    recoveryActions,
    selectRecoveryError,
    selectRecoveryStatus,
    selectWordsCount,
} from '@suite/recovery';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { isDeviceWithButtonOnlyNoTouchscreen } from '@suite-common/suite-utils';
import { Badge, Banner, Column } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { DeviceModelInternal } from '@trezor/device-utils';
import { injectDispatch } from '@trezor/redux-utils';
import { HELP_CENTER_ADVANCED_RECOVERY_URL } from '@trezor/urls';

import { goToNextStepThunk, updateAnalytics } from '#src/actions/onboarding/onboardingActions';
import { SelectRecoveryType } from '#src/components/recovery/SelectRecoveryType';
import { SelectRecoveryWord } from '#src/components/recovery/SelectRecoveryWord';
import { SelectWordCount } from '#src/components/recovery/SelectWordCount';
import { useSelector } from '#src/hooks/suite/useSelector';

import RecoveryStepBox from './RecoveryStepBox';

export const RecoveryStep = () => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const status = useSelector(selectRecoveryStatus);
    const error = useSelector(selectRecoveryError);
    const wordsCount = useSelector(selectWordsCount);
    const recoveryWordRequestInputType = useSelector(selectRecoveryWordRequestInputType);
    const { dispatch } = useServices(injectDispatch);

    if (!device?.features) {
        return null;
    }

    const deviceModelInternal = device.features.internal_model;
    const subheadingKey: TranslationKey = isDeviceWithButtonOnlyNoTouchscreen(deviceModelInternal)
        ? 'TR_RECOVER_SUBHEADING_BUTTONS'
        : 'TR_RECOVER_SUBHEADING_TOUCH';

    if (status === 'initial') {
        // 1. step where users chooses number of words in case of T1B1.
        // Other devices show CTA button to start the process.
        if (deviceModelInternal === DeviceModelInternal.T1B1) {
            return (
                <RecoveryStepBox
                    deviceKey={device.key}
                    heading={
                        <Column gap={8} alignItems="center" justifyContent="center">
                            <Badge intent="neutral" size="medium">
                                <Translation id="TR_RECOVER_WALLET" />
                            </Badge>
                            <Translation id="TR_RECOVER_YOUR_WALLET_FROM" />
                        </Column>
                    }
                    description={<Translation id="TR_RECOVER_SUBHEADING_COMPUTER" />}
                >
                    <SelectWordCount
                        onSelect={number => {
                            dispatch(recoveryActions.setWordsCount(number));
                            // For T1B1 with 12 or 18 words, skip recovery type selection and use Advanced recovery
                            // For 24 words, show the recovery type selection
                            const shouldSkipSelection = isRecoveryInputTypeDisabled(
                                deviceModelInternal,
                                number,
                                'standard',
                            );

                            if (shouldSkipSelection) {
                                dispatch(recoveryActions.setRecoveryInputType('advanced'));
                                dispatch(updateAnalytics({ recoveryType: 'advanced' }));
                                dispatch(recoverDeviceThunk());
                            } else {
                                dispatch(recoveryActions.setStatus('select-recovery-type'));
                            }
                        }}
                    />
                </RecoveryStepBox>
            );
        }

        return (
            <RecoveryStepBox
                deviceKey={device.key}
                heading={
                    <Column gap={8} alignItems="center" justifyContent="center">
                        <Badge intent="neutral" size="medium">
                            <Translation id="TR_RECOVER_WALLET" />
                        </Badge>
                        <Translation id="TR_RECOVER_YOUR_WALLET_FROM" />
                    </Column>
                }
                description={<Translation id={subheadingKey} />}
                innerActions={
                    <OnboardingCard.Button
                        data-testid="@onboarding/recovery/start-button"
                        onClick={() => dispatch(recoverDeviceThunk())}
                    >
                        <Translation id="TR_START_RECOVERY" />
                    </OnboardingCard.Button>
                }
            >
                <Banner
                    intent="neutral"
                    icon
                    title={<Translation id="TR_RECOVERY_SOURCE_WARNING_TITLE" />}
                    description={<Translation id="TR_RECOVERY_SOURCE_WARNING_DESCRIPTION" />}
                />
            </RecoveryStepBox>
        );
    }

    if (status === 'select-recovery-type') {
        // 2. step: Standard recovery (user enters recovery seed word by word on host) or Advanced recovery (user types words on a device)
        const handleSelect = (type: RecoveryInputType) => {
            dispatch(recoveryActions.setRecoveryInputType(type));
            dispatch(updateAnalytics({ recoveryType: type }));
            dispatch(recoverDeviceThunk());
        };

        return (
            <RecoveryStepBox
                deviceKey={device.key}
                heading={
                    <Column gap={8} alignItems="center" justifyContent="center">
                        <Badge intent="neutral" size="medium">
                            <Translation id="TR_RECOVER_WALLET" />
                        </Badge>
                        <Translation id="TR_SELECT_RECOVERY_METHOD" />
                    </Column>
                }
                description={
                    deviceModelInternal === DeviceModelInternal.T1B1 && wordsCount === 24 ? (
                        <Translation
                            id="TR_RECOVERY_TYPES_DESCRIPTION_24_T1B1_ONLY"
                            values={{
                                a: chunks => (
                                    <TrezorLink href={HELP_CENTER_ADVANCED_RECOVERY_URL}>
                                        {chunks}
                                    </TrezorLink>
                                ),
                            }}
                        />
                    ) : (
                        <Translation id="TR_RECOVERY_TYPES_DESCRIPTION" />
                    )
                }
            >
                <SelectRecoveryType onSelect={handleSelect} />
            </RecoveryStepBox>
        );
    }

    if (status === 'waiting-for-confirmation') {
        // On T1B1 we show confirm bubble only while we wait for confirmation that users wants to start the process
        return (
            <RecoveryStepBox
                deviceKey={device.key}
                heading={
                    <Column gap={8} alignItems="center" justifyContent="center">
                        <Badge intent="neutral" size="medium">
                            <Translation id="TR_RECOVER_WALLET" />
                        </Badge>
                        <Translation id="TR_RECOVER_YOUR_WALLET_FROM" />
                    </Column>
                }
                description={
                    deviceModelInternal === DeviceModelInternal.T1B1 ? null : (
                        <Translation id={subheadingKey} />
                    )
                }
                device={device}
                isActionAbortable
                isConfirmedOnDevice
            />
        );
    }

    if (status === 'in-progress') {
        const getModel1Description = () => {
            if (recoveryWordRequestInputType === 'plain') {
                return (
                    <>
                        <Translation id="TR_ENTER_SEED_WORDS_INSTRUCTION" />{' '}
                        <Translation id="TR_RANDOM_SEED_WORDS_DISCLAIMER" />
                    </>
                );
            }

            if (recoveryWordRequestInputType === 6 || recoveryWordRequestInputType === 9) {
                return <Translation id="TR_ADVANCED_RECOVERY_TEXT" />;
            }
        };

        return (
            <RecoveryStepBox
                deviceKey={device.key}
                heading={
                    <Column gap={8} alignItems="center" justifyContent="center">
                        <Badge intent="neutral" size="medium">
                            <Translation id="TR_RECOVER_WALLET" />
                        </Badge>
                        <Translation id="TR_RECOVER_YOUR_WALLET_FROM" />
                    </Column>
                }
                device={device}
                description={
                    deviceModelInternal === DeviceModelInternal.T1B1 ? (
                        getModel1Description()
                    ) : (
                        <Translation id={subheadingKey} />
                    )
                }
                isActionAbortable
                isConfirmedOnDevice
            >
                {deviceModelInternal === DeviceModelInternal.T1B1 && (
                    <Column alignItems="center">
                        <SelectRecoveryWord />
                    </Column>
                )}
            </RecoveryStepBox>
        );
    }

    if (device?.mode === 'normal') {
        // Ready to continue to the next step
        const handleClick = () => dispatch(goToNextStepThunk('set-pin'));

        return (
            <RecoveryStepBox
                deviceKey={device.key}
                heading={
                    <Column gap={8} alignItems="center" justifyContent="center">
                        <Badge intent="neutral" size="medium">
                            <Translation id="TR_RECOVER_WALLET" />
                        </Badge>
                        <Translation id="TR_WALLET_RECOVERED_FROM_SEED" />
                    </Column>
                }
                innerActions={
                    <OnboardingCard.Button
                        data-testid="@onboarding/recovery/continue-button"
                        onClick={handleClick}
                    >
                        <Translation id="TR_CONTINUE" />
                    </OnboardingCard.Button>
                }
            />
        );
    }
    if (status === 'finished' && error) {
        return (
            <RecoveryStepBox
                deviceKey={device.key}
                heading={
                    <Column gap={8} alignItems="center" justifyContent="center">
                        <Badge intent="neutral" size="medium">
                            <Translation id="TR_RECOVER_WALLET" />
                        </Badge>
                        <Translation id="TR_RECOVERY_FAILED" />
                    </Column>
                }
                description={<Translation id="TR_RECOVERY_ERROR" values={{ error }} />}
                intent="critical"
                innerActions={
                    <OnboardingCard.Button
                        data-testid="@onboarding/recovery/retry-button"
                        onClick={
                            deviceModelInternal === DeviceModelInternal.T1B1
                                ? () => dispatch(recoveryActions.resetReducer())
                                : () => dispatch(recoverDeviceThunk())
                        }
                        intent="critical"
                    >
                        <Translation id="TR_RETRY" />
                    </OnboardingCard.Button>
                }
            />
        );
    }

    // We shouldn't get there, but to keep typescript sane let's return null
    return null;
};

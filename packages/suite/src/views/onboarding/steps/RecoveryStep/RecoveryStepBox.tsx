import { Translation } from '@suite/intl';
import { OnboardingCard, type OnboardingCardProps } from '@suite/onboarding-components';
import { recoveryActions, selectRecoveryError, selectRecoveryStatus } from '@suite/recovery';
import { selectDeviceInternalModel } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { useServices } from '@trezor/dependency-injection';
import { DeviceModelInternal } from '@trezor/device-utils';
import { TrezorBackupIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';

import { goToPreviousStepThunk } from '#src/actions/onboarding/onboardingActions';
import { useSelector } from '#src/hooks/suite/useSelector';

type RecoveryStepBoxProps = OnboardingCardProps & {
    deviceKey: DeviceKey | undefined;
};

const RecoveryStepBox = ({ deviceKey, ...props }: RecoveryStepBoxProps) => {
    const recoveryStatus = useSelector(selectRecoveryStatus);
    const recoveryError = useSelector(selectRecoveryError);
    const deviceModelInternal = useSelector(state => selectDeviceInternalModel(state, deviceKey));
    const { dispatch } = useServices(injectDispatch);

    if (!deviceModelInternal) {
        return null;
    }

    const handleBack = () => {
        if (recoveryStatus === 'select-recovery-type') {
            return dispatch(recoveryActions.setStatus('initial'));
        }
        // allow to change recovery settings for T1B1 in case of error
        if (
            recoveryStatus === 'finished' &&
            recoveryError &&
            deviceModelInternal === DeviceModelInternal.T1B1
        ) {
            return dispatch(recoveryActions.setStatus('initial'));
        }

        return dispatch(goToPreviousStepThunk());
    };

    const isBackButtonVisible = () => {
        if (recoveryStatus === 'finished' && recoveryError) {
            return true;
        }
        if (!['finished', 'in-progress', 'waiting-for-confirmation'].includes(recoveryStatus)) {
            return true;
        }

        return false;
    };

    return (
        <OnboardingCard
            icon={TrezorBackupIcon}
            outerActions={
                isBackButtonVisible() ? (
                    <OnboardingCard.SecondaryButton
                        onClick={() => handleBack()}
                        data-testid="@onboarding/recovery/back-button"
                    >
                        <Translation id="TR_BACK" />
                    </OnboardingCard.SecondaryButton>
                ) : undefined
            }
            {...props}
        />
    );
};

export default RecoveryStepBox;

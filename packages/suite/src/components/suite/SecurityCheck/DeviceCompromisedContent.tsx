import {
    selectFirmwareHashCheckErrorIfEnabled,
    selectFirmwareRevisionCheckErrorIfEnabled,
    selectIsDeviceIdCheckEnabledAndFailed,
    selectIsDeviceInvariabilityEnabledAndFailed,
    selectIsDiscoveryEntropyCheckEnabledAndUndismissedFailed,
    selectIsEntropyCheckEnabledAndFailed,
} from '@suite/authenticity-checks';
import type { TranslationKey } from '@suite/intl';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectIsFirmwareAuthenticityCheckDismissed,
    selectWasFwHashCheckOtherErrorLastTime,
} from '@suite-common/device';
import type { SkippedHashCheckError } from '@suite-common/firmware-authenticity';
import type { DeviceKey } from '@suite-common/suite-types';
import type { FirmwareHashCheckError } from '@trezor/connect';

import { useSelector } from '#src/hooks/suite/useSelector';

import { SecurityCheckFail } from './components/SecurityCheckFail';
import { hardFailureChecklistItems, softFailureChecklistItems } from './components/checklistItems';
import {
    DiscoveryEntropyCheckCtas,
    DismissFwAuthenticityCheckButton,
    EntropyCheckSupportButton,
    FwAuthenticityCheckSupportButton,
    FwAuthenticityChecksCtas,
} from './components/ctas';

const hashCheckSubtitleMap: Record<
    // map only for active cases, and except 'other-error' because it has complex handling
    Exclude<FirmwareHashCheckError, SkippedHashCheckError | 'other-error'>,
    TranslationKey
> = {
    'hash-mismatch': 'TR_DEVICE_COMPROMISED_FW_HASH_CHECK_TEXT',
    'takes-too-long': 'TR_DEVICE_COMPROMISED_FW_HASH_CHECK_TAKES_TOO_LONG_TEXT',
};

type DeviceCompromisedContentProps = {
    deviceKey: DeviceKey | undefined;
};

export const DeviceCompromisedContent = ({ deviceKey }: DeviceCompromisedContentProps) => {
    const device = useSelector((state: DeviceRootState) => selectDeviceByKey(state, deviceKey));
    const isFirmwareAuthenticityCheckDismissed = useSelector(state =>
        selectIsFirmwareAuthenticityCheckDismissed(state, device?.id),
    );
    const isIdCheckFailure = useSelector(state =>
        selectIsDeviceIdCheckEnabledAndFailed(state, device?.key),
    );
    const isInvariabilityCheckFailure = useSelector(state =>
        selectIsDeviceInvariabilityEnabledAndFailed(state, device?.key),
    );
    const revisionCheckError = useSelector(state =>
        selectFirmwareRevisionCheckErrorIfEnabled(state, device?.key),
    );
    const hashCheckError = useSelector(state =>
        selectFirmwareHashCheckErrorIfEnabled(state, device?.key),
    );
    const isEntropyCheckFailed = useSelector(state =>
        selectIsEntropyCheckEnabledAndFailed(state, device?.key),
    );
    const isDiscoveryEntropyCheckFailed = useSelector(state =>
        selectIsDiscoveryEntropyCheckEnabledAndUndismissedFailed(state, device?.key),
    );
    const wasHashCheckOtherErrorLastTime = useSelector(state =>
        selectWasFwHashCheckOtherErrorLastTime(state, device?.key),
    );

    // TODO this ifs are crazy, difficult to ensure the same logic that drives rendering of DeviceCompromisedScreen is reflected in this branching.
    // → instead, pass parameter from Preloader, like it is on mobile.

    // this check is only a precaution, not expected to be seen often. This one cannot be dismissed (need id to register dismissal)
    if (isIdCheckFailure) {
        return (
            <SecurityCheckFail
                ctaSection={<FwAuthenticityCheckSupportButton />}
                heading="TR_DEVICE_COMPROMISED_HEADING"
                text="TR_DEVICE_COMPROMISED_INVALID_ID_TEXT"
                checklistItems={hardFailureChecklistItems}
            />
        );
    }
    if (isEntropyCheckFailed) {
        return (
            <SecurityCheckFail
                ctaSection={<EntropyCheckSupportButton />}
                heading="TR_DEVICE_COMPROMISED_HEADING"
                text="TR_DEVICE_COMPROMISED_ENTROPY_CHECK_TEXT"
                checklistItems={hardFailureChecklistItems}
            />
        );
    }
    if (isDiscoveryEntropyCheckFailed) {
        return (
            <SecurityCheckFail
                ctaSection={<DiscoveryEntropyCheckCtas deviceKey={deviceKey} />}
                heading="TR_DEVICE_COMPROMISED_HEADING"
                text="TR_DEVICE_COMPROMISED_ENTROPY_CHECK_TEXT"
                checklistItems={hardFailureChecklistItems}
            />
        );
    }
    if (!isFirmwareAuthenticityCheckDismissed) {
        // this check is only a precaution, not expected to be seen often
        if (isInvariabilityCheckFailure) {
            return (
                <SecurityCheckFail
                    ctaSection={<FwAuthenticityChecksCtas deviceKey={deviceKey} />}
                    heading="TR_DEVICE_COMPROMISED_HEADING"
                    text="TR_DEVICE_COMPROMISED_INVARIABILITY_CHECK_FAILED_TEXT"
                    checklistItems={hardFailureChecklistItems}
                />
            );
        }

        // revision check has precedence over hash check, because it does not have the ambiguous other-error state
        if (revisionCheckError !== null) {
            return (
                <SecurityCheckFail
                    ctaSection={<FwAuthenticityChecksCtas deviceKey={deviceKey} />}
                    heading="TR_DEVICE_COMPROMISED_HEADING"
                    text="TR_DEVICE_COMPROMISED_FW_REVISION_CHECK_TEXT"
                    checklistItems={hardFailureChecklistItems}
                />
            );
        }
        if (hashCheckError === 'other-error') {
            // display harsh modal only if there was an other-error for the second time
            if (wasHashCheckOtherErrorLastTime) {
                return (
                    <SecurityCheckFail
                        ctaSection={<FwAuthenticityChecksCtas deviceKey={deviceKey} />}
                        heading="TR_FAILED_VERIFY_DEVICE_HEADING"
                        text="TR_FAILED_VERIFY_DEVICE_AGAIN_TEXT"
                        checklistItems={hardFailureChecklistItems}
                    />
                );
            }

            // for the first time, display a softer version without a CTA to contact support
            return (
                <SecurityCheckFail
                    ctaSection={<DismissFwAuthenticityCheckButton deviceKey={deviceKey} />}
                    heading="TR_FAILED_VERIFY_DEVICE_HEADING"
                    text="TR_FAILED_VERIFY_DEVICE_TEXT"
                    checklistItems={softFailureChecklistItems}
                    useCompromisedImage={false}
                />
            );
        }
        if (hashCheckError !== null) {
            return (
                <SecurityCheckFail
                    ctaSection={<FwAuthenticityChecksCtas deviceKey={deviceKey} />}
                    heading="TR_DEVICE_COMPROMISED_HEADING"
                    text={hashCheckSubtitleMap[hashCheckError]}
                    checklistItems={hardFailureChecklistItems}
                />
            );
        }
    }

    // should not happen, but default props will be used with no problem
    return <SecurityCheckFail ctaSection={<FwAuthenticityChecksCtas deviceKey={deviceKey} />} />;
};

import { useDevice } from '@suite/device';
import { Translation } from '@suite/intl';
import { deviceActions } from '@suite-common/device';
import { type DeviceKey } from '@suite-common/suite-types';
import { ejectAllWalletsThunk } from '@suite-common/wallet-core';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';
import {
    HELP_CENTER_ENTROPY_CHECK_URL,
    TREZOR_SUPPORT_DEVICE_AUTHENTICATION_FAILED_URL,
    TREZOR_SUPPORT_FW_REVISION_CHECK_FAILED_URL,
    type Url,
} from '@trezor/urls';

import { SecurityCheckButton } from './SecurityCheckButton';

type ContactSupportProps = {
    supportUrl: Url;
};
export const ContactSupport = ({ supportUrl }: ContactSupportProps) => {
    const chatUrl = `${supportUrl}#open-chat`;

    return (
        <SecurityCheckButton href={chatUrl}>
            <Translation id="TR_CONTACT_TREZOR_SUPPORT" />
        </SecurityCheckButton>
    );
};

export const EntropyCheckSupportButton = () => (
    <ContactSupport supportUrl={HELP_CENTER_ENTROPY_CHECK_URL} />
);

export const AuthenticateDeviceSupportButton = () => (
    <ContactSupport supportUrl={TREZOR_SUPPORT_DEVICE_AUTHENTICATION_FAILED_URL} />
);

export const FwAuthenticityCheckSupportButton = () => (
    <ContactSupport supportUrl={TREZOR_SUPPORT_FW_REVISION_CHECK_FAILED_URL} />
);

type DismissButtonProps = {
    onClick: () => void;
};
const DismissButton = ({ onClick }: DismissButtonProps) => (
    <SecurityCheckButton
        intent="neutral"
        priority="secondary"
        onClick={onClick}
        data-testid="@device-compromised/dismiss-button"
    >
        <Translation id="TR_DISMISS" />
    </SecurityCheckButton>
);
export const RetryButton = ({ onClick }: DismissButtonProps) => (
    <SecurityCheckButton
        intent="neutral"
        priority="secondary"
        onClick={onClick}
        data-testid="@device-compromised/retry-button"
    >
        <Translation id="TR_RETRY" />
    </SecurityCheckButton>
);

type DeviceCtaProps = {
    deviceKey: DeviceKey | undefined;
};

export const DismissFwAuthenticityCheckButton = ({ deviceKey }: DeviceCtaProps) => {
    const { device } = useDevice(deviceKey);
    const { dispatch } = useServices(injectDispatch);

    // device.id should always defined at this point, but if it weren't, fail-close by disabling dismissing.
    const deviceId = device?.id;
    if (typeof deviceId !== 'string') return null;

    const goToSuite = () => {
        dispatch(deviceActions.dismissFirmwareAuthenticityCheck(deviceId));
    };

    return <DismissButton onClick={goToSuite} />;
};

const DismissDiscoveryEntropyCheckButton = ({ deviceKey }: DeviceCtaProps) => {
    const { device } = useDevice(deviceKey);
    const { dispatch } = useServices(injectDispatch);

    // device incl. its id should always defined at this point, but if it weren't, fail-close by disabling dismissing.
    const deviceId = device?.id;
    if (!device || typeof deviceId !== 'string') return null;

    const goToSuite = () => {
        dispatch(deviceActions.dismissDiscoveryEntropyCheck(deviceId));
        // The device returned a wrong xpub, so nothing it has ever returned can be trusted. See the thunk description.
        dispatch(ejectAllWalletsThunk({ device }));
    };

    return <DismissButton onClick={goToSuite} />;
};

export const DiscoveryEntropyCheckCtas = ({ deviceKey }: DeviceCtaProps) => (
    <>
        <DismissDiscoveryEntropyCheckButton deviceKey={deviceKey} />
        <EntropyCheckSupportButton />
    </>
);

export const FwAuthenticityChecksCtas = ({ deviceKey }: DeviceCtaProps) => (
    <>
        <DismissFwAuthenticityCheckButton deviceKey={deviceKey} />
        <FwAuthenticityCheckSupportButton />
    </>
);

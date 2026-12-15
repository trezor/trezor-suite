import { useEffect, useState } from 'react';

import styled from 'styled-components';

import {
    selectFirmwareHashCheckErrorIfEnabled,
    selectFirmwareRevisionCheckErrorIfEnabled,
} from '@suite/authenticity-checks';
import { MessageSystemBanner } from '@suite/message-system';
import { selectIsSuiteOnline } from '@suite/suite-lifecycle';
import { SuiteSyncBanner, selectIsSuiteSyncBannerVisible } from '@suite/suite-sync';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectDeviceStaticSessionId,
    selectIsDeviceBackupRequired,
    selectIsDeviceBackupUnfinished,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { selectBannerMessage } from '@suite-common/message-system';
import { isWeb } from '@trezor/env-utils';

import { MAX_CONTENT_WIDTH } from '#src/constants/suite/layout';
import { useLocalNetworkAccessPermission } from '#src/hooks/suite/useLocalNetworkAccessPermission';
import { useSelector } from '#src/hooks/suite/useSelector';
import { selectSuiteTransport } from '#src/selectors/suite/suiteSelectors';

import { BridgeDeprecated, useLegacyBridgeDetection } from './BridgeDeprecatedBanner';
import { CardanoOutdatedStakingBanner } from './CardanoOutdatedStakingBanner';
import { FailedBackup } from './FailedBackupBanner';
import { FirmwareAuthenticityCheckBanner } from './FirmwareAuthenticityCheckBanner';
import { LocalNetworkAccessPermission } from './LocalNetworkAccessPermission';
import { NoBackup } from './NoBackupBanner';
import { NoConnectionBanner } from './NoConnectionBanner';
import { SafetyChecksBanner } from './SafetyChecksBanner';
import { selectIsCardanoOutdatedStakingBannerShown } from './cardanoOutdatedStakingBannerSelectors';

const Container = styled.div<{ $fill?: boolean }>`
    width: 100%;
    max-width: ${({ $fill }) => ($fill ? 'none' : MAX_CONTENT_WIDTH)};
    padding: 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
    position: relative; /* because it must be on the top of the draggable area on Mac */
`;

type SuiteBannersProps = {
    isOnboarding?: boolean;
    fill?: boolean;
};

export const SuiteBanners = ({ isOnboarding, fill }: SuiteBannersProps) => {
    const legacyBridgeDetected = useLegacyBridgeDetection();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const device = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const isOnline = useSelector(selectIsSuiteOnline);
    const bannerMessage = useSelector(selectBannerMessage);
    const firmwareRevisionError = useSelector(state =>
        selectFirmwareRevisionCheckErrorIfEnabled(state, device?.key),
    );
    const firmwareHashError = useSelector(state =>
        selectFirmwareHashCheckErrorIfEnabled(state, device?.key),
    );
    const isDeviceBackupUnfinished = useSelector(state =>
        selectIsDeviceBackupUnfinished(state, device?.key),
    );
    const isDeviceBackupRequired = useSelector(state =>
        selectIsDeviceBackupRequired(state, device?.key),
    );
    const transport = useSelector(selectSuiteTransport);
    const isCardanoOutdatedStakingBannerShown = useSelector(state =>
        selectIsCardanoOutdatedStakingBannerShown(state, device?.key),
    );
    const { localNetworkAccessPermission } = useLocalNetworkAccessPermission();
    const deviceStaticSessionId = useSelector(state =>
        selectDeviceStaticSessionId(state, device?.key),
    );
    const isSuiteSyncBannerVisible = useSelector(state =>
        selectIsSuiteSyncBannerVisible(state, deviceStaticSessionId),
    );

    // The dismissal doesn't need to outlive the session. Use local state.
    const [safetyChecksDismissed, setSafetyChecksDismissed] = useState(false);
    useEffect(() => {
        setSafetyChecksDismissed(false);
    }, [device?.features?.safety_checks]);

    if (isOnboarding) {
        return bannerMessage || !isOnline ? (
            <Container $fill={fill}>
                {bannerMessage && <MessageSystemBanner message={bannerMessage} />}
                {!isOnline && <NoConnectionBanner />}
            </Container>
        ) : null;
    }

    let banner = null;
    let priority = 0;

    // firmware hash & revision check (performed when connecting a device), either of them may fail
    if (firmwareRevisionError || firmwareHashError) {
        banner = <FirmwareAuthenticityCheckBanner deviceKey={device?.key} />;
        priority = 91;
    } else if (isDeviceBackupUnfinished) {
        banner = <FailedBackup deviceKey={device?.key} />;
        priority = 90;
    } else if (isDeviceBackupRequired) {
        banner = <NoBackup />;
        priority = 70;
    } else if (device?.connected && device?.features?.safety_checks === 'PromptAlways') {
        // PromptAlways could only be set via trezorctl. Warn user unconditionally.
        banner = <SafetyChecksBanner />;
        priority = 50;
    } else if (
        !safetyChecksDismissed &&
        device?.connected &&
        device?.features?.safety_checks === 'PromptTemporarily'
    ) {
        // PromptTemporarily was probably set intentionally via Suite and will change back to Strict when Trezor reboots.
        // Let the user dismiss the warning.
        banner = <SafetyChecksBanner onDismiss={() => setSafetyChecksDismissed(true)} />;
        priority = 50;
    } else if (
        isWeb() &&
        window.location.hostname !== 'localhost' && // localhost is not cross-origin so it is not needed there
        // transport error is unfortunately not very specific but we don't have anything better
        transport?.error === 'Network request failed' &&
        localNetworkAccessPermission === 'denied'
    ) {
        banner = <LocalNetworkAccessPermission />;
        priority = 40;
    } else if (legacyBridgeDetected) {
        banner = <BridgeDeprecated />;
        priority = 30;
    } else if (isCardanoOutdatedStakingBannerShown) {
        banner = <CardanoOutdatedStakingBanner />;
        priority = 20;
    } else if (deviceStaticSessionId !== null && isSuiteSyncBannerVisible) {
        banner = <SuiteSyncBanner deviceStaticSessionId={deviceStaticSessionId} />;
        priority = 10;
    }

    // message system banners should always be visible in the app even if app body is blurred
    const isMessageSystemBannerVisible = bannerMessage && bannerMessage.priority >= priority;

    const isBannerVisible =
        isMessageSystemBannerVisible ||
        !isOnline ||
        (!isMessageSystemBannerVisible && banner !== null);
    if (!isBannerVisible) return null;

    return (
        <Container $fill={fill}>
            {isMessageSystemBannerVisible && <MessageSystemBanner message={bannerMessage} />}
            {!isOnline && <NoConnectionBanner />}
            {!isMessageSystemBannerVisible && banner}
            {/* TODO: add Pin not set */}
        </Container>
    );
};

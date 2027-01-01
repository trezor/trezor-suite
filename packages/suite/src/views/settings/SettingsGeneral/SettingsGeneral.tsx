import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { selectDesktopUpdateEnabled } from '@suite/desktop-update';
import { selectIsSettingsDesktopAppPromoBannerShown } from '@suite/flags';
import { Translation } from '@suite/intl';
import { LabelingSettings } from '@suite/labeling';
import { ContextMessage } from '@suite/message-system';
import { selectIsLegacyLabelingVisible, selectSelectedProviderForLabels } from '@suite/metadata';
import { selectHasExperimentalFeature } from '@suite/settings';
import { Context } from '@suite-common/message-system';
import { selectIsMevProtectionSettingsVisible } from '@suite-common/mev';
import { selectDeviceHasTradingTrades } from '@suite-common/trading';
import { getNetwork } from '@suite-common/wallet-config';
import {
    selectEnabledNetworks,
    selectIsNetworkReserveSettingsVisible,
} from '@suite-common/wallet-core';
import { isDesktop, isLinux, isWeb } from '@trezor/env-utils';
import {
    AppWindowIcon,
    ArrowsLeftRightIcon,
    AtomIcon,
    FlagIcon,
    LockIcon,
    PlugsIcon,
    ShieldIcon,
    ShieldWarningIcon,
    TagIcon,
} from '@trezor/icons';
import { SettingsSection } from '@trezor/product-components';
import { breakpoints } from '@trezor/theme';

import { SettingsLayout } from '#src/components/settings/SettingsLayout';
import { selectIsOnboardingSettingsRestricted } from '#src/selectors/onboarding/onboardingSelectors';
import { useIsContentBelowBreakpoint } from '#src/support/suite/ContentFlex';

import { AddressDisplay } from './AddressDisplay';
import { Analytics } from './Analytics';
import { AutoEject } from './AutoEject';
import { AutoStart } from './AutoStart';
import { AutomaticUpdate } from './AutomaticUpdate';
import { BaseCurrency } from './BaseCurrency';
import { BioAuthSettings } from './BioAuthSettings';
import { BitcoinAmountUnit } from './BitcoinAmountUnit';
import { ClearStorage } from './ClearStorage';
import { ConnectLabelingProvider } from './ConnectLabelingProvider';
import { DesktopSuiteBanner } from './DesktopSuiteBanner';
import { DisconnectLabelingProvider } from './DisconnectLabelingProvider';
import { DustPhishing } from './DustPhishing';
import { EarlyAccess } from './EarlyAccess';
import { Experimental } from './Experimental';
import { Language } from './Language';
import { LegacyLabelingMigration } from './LegacyLabelingMigration';
import { McpServer } from './McpServer';
import { MevProtection } from './MevProtection';
import { NetworkReserve } from './NetworkReserve';
import { NftSection } from './NftSection';
import { OnboardingSettingsGeneral } from './OnboardingSettingsGeneral';
import { ShowApplicationLog } from './ShowApplicationLog';
import { ShowOnTray } from './ShowOnTray';
import { TestnetNetworks } from './TestnetNetworks';
import { Theme } from './Theme';
import { TorOnionLinks } from './TorOnionLinks';
import { TradeHistory } from './TradeHistory';
import { VersionWithUpdate } from './VersionWithUpdate';
import { WatchOnlyAccounts } from './WatchOnlyAccounts';

type SettingsGeneralProps = {
    torSettings?: ReactNode;
};

export const SettingsGeneral = ({ torSettings }: SettingsGeneralProps) => {
    const isRestricted = useSelector(selectIsOnboardingSettingsRestricted);
    const shouldShowSettingsDesktopAppPromoBanner = useSelector(
        selectIsSettingsDesktopAppPromoBannerShown,
    );

    const enabledNetworks = useSelector(selectEnabledNetworks);
    const isDesktopUpdateEnabled = useSelector(selectDesktopUpdateEnabled);
    const isLegacyLabelingVisible = useSelector(selectIsLegacyLabelingVisible);
    const hasContentBelowTabletWidth = useIsContentBelowBreakpoint(breakpoints.tablet);
    const hasContentBelowMobileWidth = useIsContentBelowBreakpoint(breakpoints.mobile);

    const hasBitcoinNetworks = enabledNetworks.some(symbol => {
        const networkFeatures = getNetwork(symbol).features;

        return networkFeatures.includes('amount-unit');
    });

    const mcpServerEnabled = useSelector(selectHasExperimentalFeature('mcp-server'));

    const isProviderConnected = useSelector(selectSelectedProviderForLabels);
    const isMevProtectionSettingsVisible = useSelector(selectIsMevProtectionSettingsVisible);
    const isNetworkReserveSettingsVisible = useSelector(selectIsNetworkReserveSettingsVisible);
    const hasTradingTrades = useSelector(selectDeviceHasTradingTrades);

    if (isRestricted) {
        return <OnboardingSettingsGeneral torSettings={torSettings} />;
    }

    return (
        <SettingsLayout data-testid="@settings/index">
            <ContextMessage context={Context.getSettings('general')} />

            <div>
                {isWeb() &&
                    !hasContentBelowMobileWidth &&
                    shouldShowSettingsDesktopAppPromoBanner && <DesktopSuiteBanner />}

                <SettingsSection
                    hasVerticalLayout={hasContentBelowTabletWidth}
                    title={<Translation id="TR_PRIVACY" />}
                    icon={LockIcon}
                >
                    <AutoEject />
                    {isDesktop() && !isLinux() && <BioAuthSettings />}
                    {torSettings}
                    <TorOnionLinks />
                </SettingsSection>
            </div>

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_LOCALIZATION" />}
                icon={FlagIcon}
            >
                <Language />
                <BaseCurrency />
                {hasBitcoinNetworks && <BitcoinAmountUnit />}
            </SettingsSection>

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_LABELING" />}
                icon={TagIcon}
            >
                <LabelingSettings />
                {isLegacyLabelingVisible &&
                    (isProviderConnected ? (
                        <DisconnectLabelingProvider />
                    ) : (
                        <ConnectLabelingProvider />
                    ))}
                <LegacyLabelingMigration />
            </SettingsSection>

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_APPLICATION" />}
                icon={AppWindowIcon}
            >
                <Theme />
                <Analytics />
                <ShowApplicationLog />
                <ClearStorage />
                <AutomaticUpdate />
                <VersionWithUpdate />
            </SettingsSection>

            <SettingsSection
                title={<Translation id="TR_SECURITY" />}
                icon={ShieldIcon}
                hasVerticalLayout={hasContentBelowTabletWidth}
            >
                {isMevProtectionSettingsVisible && <MevProtection />}
                <DustPhishing />
            </SettingsSection>

            {hasTradingTrades && (
                <SettingsSection
                    hasVerticalLayout={hasContentBelowTabletWidth}
                    title={<Translation id="TR_SETTINGS_TRADING" />}
                    icon={ArrowsLeftRightIcon}
                >
                    <TradeHistory />
                </SettingsSection>
            )}

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_SETTINGS_ADVANCED" />}
                icon={ShieldWarningIcon}
            >
                {isDesktopUpdateEnabled && <EarlyAccess />}
                <AddressDisplay />
                {isNetworkReserveSettingsVisible && <NetworkReserve />}
                <TestnetNetworks />
                <WatchOnlyAccounts />
                <NftSection />
            </SettingsSection>

            {isDesktop() && (
                <SettingsSection
                    hasVerticalLayout={hasContentBelowTabletWidth}
                    title={<Translation id="TR_TREZOR_CONNECT" />}
                    icon={PlugsIcon}
                >
                    <AutoStart />
                    <ShowOnTray />
                </SettingsSection>
            )}

            <SettingsSection
                hasVerticalLayout={hasContentBelowTabletWidth}
                title={<Translation id="TR_EXPERIMENTAL_FEATURES" />}
                icon={AtomIcon}
            >
                <Experimental />
            </SettingsSection>

            {mcpServerEnabled && isDesktop() && (
                <SettingsSection
                    hasVerticalLayout={hasContentBelowTabletWidth}
                    title={<Translation id="TR_EXPERIMENTAL_MCP_SERVER" />}
                    icon={PlugsIcon}
                >
                    <McpServer />
                </SettingsSection>
            )}
        </SettingsLayout>
    );
};

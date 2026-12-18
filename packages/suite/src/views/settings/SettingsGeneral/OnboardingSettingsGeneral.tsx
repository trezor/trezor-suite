import { type ReactNode } from 'react';
import { useSelector } from 'react-redux';

import { Translation } from '@suite/intl';
import { selectIsTorEnabled, selectIsTorEnabling } from '@suite/tor';
import { isDesktop } from '@trezor/env-utils';
import { AppWindowIcon, FlagIcon, LockIcon } from '@trezor/icons';
import { SettingsSection } from '@trezor/product-components';
import { breakpoints } from '@trezor/theme';

import { SettingsLayout } from '#src/components/settings/SettingsLayout';
import { useIsContentBelowBreakpoint } from '#src/support/suite/ContentFlex';

import { Analytics } from './Analytics';
import { Language } from './Language';
import { ShowApplicationLog } from './ShowApplicationLog';
import { Theme } from './Theme';
import { TorOnionLinks } from './TorOnionLinks';

type OnboardingSettingsGeneralProps = {
    torSettings?: ReactNode;
};

// Keep reset and update controls out of onboarding because restarting Suite
// could interrupt firmware installation.
export const OnboardingSettingsGeneral = ({ torSettings }: OnboardingSettingsGeneralProps) => {
    const isTorEnabled = useSelector(selectIsTorEnabled);
    const isTorEnabling = useSelector(selectIsTorEnabling);
    const hasVerticalLayout = useIsContentBelowBreakpoint(breakpoints.tablet);

    return (
        <SettingsLayout data-testid="@settings/index">
            <SettingsSection
                hasVerticalLayout={hasVerticalLayout}
                title={<Translation id="TR_LOCALIZATION" />}
                icon={FlagIcon}
            >
                <Language />
            </SettingsSection>
            {(isDesktop() || isTorEnabled || isTorEnabling) && (
                <SettingsSection
                    hasVerticalLayout={hasVerticalLayout}
                    title={<Translation id="TR_PRIVACY" />}
                    icon={LockIcon}
                >
                    {torSettings}
                    <TorOnionLinks />
                </SettingsSection>
            )}
            <SettingsSection
                hasVerticalLayout={hasVerticalLayout}
                title={<Translation id="TR_APPLICATION" />}
                icon={AppWindowIcon}
            >
                <Theme />
                <Analytics />
                <ShowApplicationLog />
            </SettingsSection>
        </SettingsLayout>
    );
};

import { type ReactNode, useMemo } from 'react';
import { useSelector } from 'react-redux';

import { AnimatePresence, motion } from 'framer-motion';

import { selectIsDebugModeActive } from '@suite/debug';
import { Translation } from '@suite/intl';
import { gotoThunk } from '@suite/router';
import { Box, Column, motionEasing } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { injectDispatch } from '@trezor/redux-utils';

import { PageHeader } from '#src/components/suite/layouts/SuiteLayout/PageHeader/PageHeader';
import {
    type NavigationItem,
    SubpageNavigation,
} from '#src/components/suite/layouts/SuiteLayout/SubpageNavigation';
import { useDiscovery } from '#src/hooks/suite/useDiscovery';
import { useLayout } from '#src/hooks/suite/useLayout';
import { selectIsOnboardingSettingsRestricted } from '#src/selectors/onboarding/onboardingSelectors';
import { AccountHeaderProvider } from '#src/support/suite/AccountHeaderProvider';
import { SettingsLoading } from '#src/views/settings/SettingsLoader';

type SettingsLayoutProps = {
    title?: string;
    children?: ReactNode;
    ['data-testid']?: string;
};

const SettingsHeader = () => {
    const isDebugModeActive = useSelector(selectIsDebugModeActive);
    const isRestricted = useSelector(selectIsOnboardingSettingsRestricted);

    const { dispatch } = useServices(injectDispatch);

    const settingsSubpages = useMemo<Array<NavigationItem>>(
        () => [
            {
                id: 'settings-index',
                title: <Translation id="TR_GENERAL" />,
                position: 'primary',
                'data-testid': '@settings/menu/general',
                callback: () =>
                    dispatch(gotoThunk({ routeName: 'settings-index', preserveParams: true })),
            },
            {
                id: 'settings-device',
                isHidden: isRestricted,
                title: <Translation id="TR_DEVICE" />,
                position: 'primary',
                'data-testid': '@settings/menu/device',
                callback: () =>
                    dispatch(gotoThunk({ routeName: 'settings-device', preserveParams: true })),
            },
            {
                id: 'settings-coins',
                title: <Translation id="TR_COINS" />,
                position: 'primary',
                'data-testid': '@settings/menu/wallet',
                callback: () =>
                    dispatch(gotoThunk({ routeName: 'settings-coins', preserveParams: true })),
            },
            {
                id: 'settings-connected-apps',
                isHidden: isRestricted,
                title: <Translation id="TR_CONNECTED_APPS" />,
                position: 'primary',
                'data-testid': '@settings/menu/connected-apps',
                callback: () =>
                    dispatch(
                        gotoThunk({ routeName: 'settings-connected-apps', preserveParams: true }),
                    ),
            },
            {
                id: 'settings-debug',
                title: <Translation id="TR_DEBUG_SETTINGS" />,
                position: 'primary',
                isHidden: !isDebugModeActive,
                'data-testid': '@settings/menu/debug',
                callback: () =>
                    dispatch(gotoThunk({ routeName: 'settings-debug', preserveParams: true })),
            },
        ],
        [dispatch, isDebugModeActive, isRestricted],
    );

    return (
        <AccountHeaderProvider>
            <PageHeader />
            <SubpageNavigation data-testid="@settings/menu" items={settingsSubpages} />
        </AccountHeaderProvider>
    );
};

export const SettingsLayout = ({
    title,
    children,
    'data-testid': dataTest,
}: SettingsLayoutProps) => {
    useLayout(title || 'Settings', <SettingsHeader />);

    const { isDiscoveryRunning } = useDiscovery();

    return (
        <div data-testid={dataTest}>
            <AnimatePresence>
                {isDiscoveryRunning && (
                    <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.3, ease: motionEasing.transition }}
                    >
                        <Box padding={{ bottom: 32 }}>
                            <SettingsLoading />
                        </Box>
                    </motion.div>
                )}
            </AnimatePresence>
            <Column gap={48}>{children}</Column>
        </div>
    );
};

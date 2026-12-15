import { type ReactNode } from 'react';

import { AnimatePresence, motion } from 'framer-motion';
import { ThemeProvider, useTheme } from 'styled-components';

import { injectDesktopAnalytics } from '@suite/analytics';
import { useExternalLink } from '@suite/external-links';
import { setFlag } from '@suite/flags';
import { Translation } from '@suite/intl';
import { events } from '@suite-common/analytics';
import { selectDeviceInternalModel, selectSelectedDeviceKey } from '@suite-common/device';
import {
    Box,
    Button,
    Column,
    IconButton,
    Image,
    Paragraph,
    Row,
    intermediaryTheme,
} from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { getSuiteVersion, isDesktop } from '@trezor/env-utils';
import { XIcon } from '@trezor/icons';
import { injectDispatch } from '@trezor/redux-utils';
import { getOnboardingSurveyUrl } from '@trezor/urls';

import { useLayoutSize } from '#src/hooks/suite/useLayoutSize';
import { useSelector } from '#src/hooks/suite/useSelector';
import { ContentFlex, useIsContentBelowBreakpoint } from '#src/support/suite/ContentFlex';

import { selectShouldShowOnboardingFeedbackBanner } from './onboardingFeedbackBannerSelectors';
import { bannerAnimationConfig } from '../banner-animations';

type TitleProps = { isVerticalLayout: boolean };

const Title = ({ isVerticalLayout }: TitleProps) => {
    const { isBelowLaptop } = useLayoutSize();
    const { variant } = useTheme();
    const isDarkMode = variant === 'dark';

    return (
        <Paragraph
            typographyStyle={isBelowLaptop ? 'headline-sm' : 'headline-md'}
            flex="1"
            margin={{ right: isVerticalLayout ? 32 : 0 }}
            color={isBelowLaptop && !isDarkMode ? 'contentPrimaryInverse' : 'contentPrimary'}
        >
            <Translation id="TR_ONBOARDING_FEEDBACK_BANNER_TITLE" />
        </Paragraph>
    );
};

const Description = () => {
    const { isBelowDesktop, isBelowLaptop } = useLayoutSize();
    const { variant } = useTheme();
    const isDarkMode = variant === 'dark';

    return (
        <Paragraph
            typographyStyle={isBelowDesktop ? 'body-sm-strong' : 'headline-sm'}
            color={isBelowLaptop && !isDarkMode ? 'contentPrimaryInverse' : 'contentPrimary'}
        >
            <Translation id="TR_ONBOARDING_FEEDBACK_BANNER_DESCRIPTION" />
        </Paragraph>
    );
};

type ForceDarkThemeProps = {
    children: ReactNode;
    isActive: boolean;
};

export const ForceDarkTheme = ({ children, isActive }: ForceDarkThemeProps) =>
    isActive ? (
        <ThemeProvider theme={{ variant: 'dark', ...intermediaryTheme.dark }}>
            {children}
        </ThemeProvider>
    ) : (
        children
    );

type CTAButtonProps = { onClick: () => void };

const CTAButton = ({ onClick }: CTAButtonProps) => {
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const deviceModel = useSelector(state => selectDeviceInternalModel(state, selectedDeviceKey));
    const href = useExternalLink(
        getOnboardingSurveyUrl({
            platform: isDesktop() ? 'desktop' : 'web',
            appVersion: getSuiteVersion(),
            deviceModel,
        }),
    );

    return (
        <Button
            intent="neutral"
            onClick={onClick}
            size="medium"
            href={href}
            data-testid="@dashboard/onboarding-feedback-banner/button"
        >
            <Translation id="TR_ONBOARDING_FEEDBACK_BANNER_BUTTON" />
        </Button>
    );
};

export const OnboardingFeedbackBanner = () => {
    const { analytics, dispatch } = useServices(injectDesktopAnalytics, injectDispatch);
    const { isBelowLaptop, isBelowDesktop } = useLayoutSize();
    const isVerticalLayout = useIsContentBelowBreakpoint();

    const isEligible = useSelector(state =>
        selectShouldShowOnboardingFeedbackBanner(state, selectSelectedDeviceKey(state)),
    );

    const handleBannerAction = (action: 'open' | 'close') => {
        analytics.report({
            type: events.onboardingSurveyBannerEvent.name,
            payload: { action, origin: 'postOnboardingDashboard' },
        });
        dispatch(setFlag({ key: 'showOnboardingFeedbackBanner', value: false }));
    };

    return (
        <ForceDarkTheme isActive={isBelowLaptop}>
            <AnimatePresence>
                {isEligible && (
                    <motion.div key="onboarding-feedback-banner" {...bannerAnimationConfig}>
                        <Box
                            height={isVerticalLayout ? undefined : 213}
                            backgroundColor="elementFillNeutralSofter"
                            borderRadius={12}
                            overflow="hidden"
                            data-testid="@dashboard/onboarding-feedback-banner"
                        >
                            <ContentFlex
                                height="100%"
                                margin={{ right: isBelowDesktop ? undefined : 48 }}
                                justifyContent="space-between"
                                gap={24}
                            >
                                <Column
                                    gap={isBelowDesktop ? 16 : 24}
                                    margin={{ horizontal: 24, vertical: isVerticalLayout ? 16 : 0 }}
                                    zIndex={1}
                                >
                                    <Column>
                                        <Title isVerticalLayout={isVerticalLayout} />
                                        <Description />
                                    </Column>

                                    <CTAButton onClick={() => handleBannerAction('open')} />
                                </Column>

                                <Row
                                    height="100%"
                                    alignItems="flex-end"
                                    padding={isBelowLaptop ? 0 : 12}
                                    margin={{ right: isBelowLaptop ? 0 : 64 }}
                                    position={
                                        isBelowLaptop
                                            ? { type: 'absolute', top: 0, left: 0 }
                                            : undefined
                                    }
                                    width={isBelowLaptop ? '100%' : undefined}
                                >
                                    <Image
                                        image="DASHBOARD_FEEDBACK_BANNER"
                                        height="100%"
                                        objectFit="cover"
                                        objectPosition="left"
                                        borderRadius={12}
                                        width={isBelowLaptop ? '100%' : undefined}
                                    />
                                </Row>
                            </ContentFlex>
                            <Box position={{ type: 'absolute', top: 12, right: 12 }}>
                                <IconButton
                                    icon={XIcon}
                                    intent="neutral"
                                    priority="secondary"
                                    onClick={() => handleBannerAction('close')}
                                    tooltip={{ content: <Translation id="TR_CLOSE" /> }}
                                />
                            </Box>
                        </Box>
                    </motion.div>
                )}
            </AnimatePresence>
        </ForceDarkTheme>
    );
};

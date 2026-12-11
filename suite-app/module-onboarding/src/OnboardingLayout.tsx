import { type ReactNode, useRef } from 'react';
import { useSelector } from 'react-redux';

import { TRAFFIC_LIGHT_DEFAULT_OFFSET } from '@suite/macos';
import { MODAL_CONTEXT_USER, closeModal } from '@suite/modal';
import { ReduxModal } from '@suite-app/app-modal';
import { Box, Column, ModalLoader, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { isDesktop, isMacOs } from '@trezor/env-utils';
import { injectDispatch } from '@trezor/redux-utils';
import {
    AboveTabletOnly,
    ConnectionGlobalModalManager,
    GuideButton,
    GuideRouter,
    MAX_CONTENT_WIDTH_NUMERIC,
    SuiteBanners,
    reportToSentryThunk,
    selectIsOnboardingDeviceDisconnected,
    useFilteredModal,
    useResponsiveContextOnChange,
} from '@trezor/suite';

type OnboardingLayoutProps = {
    children: ReactNode;
    sidebar: ReactNode;
};

export const OnboardingLayout = ({ children, sidebar }: OnboardingLayoutProps) => {
    const contentRef = useRef<HTMLDivElement>(null);
    const isDeviceDisconnected = useSelector(selectIsOnboardingDeviceDisconnected);
    const isMac = isMacOs();
    const isDesktopApp = isDesktop();
    const { dispatch } = useServices(injectDispatch);
    useResponsiveContextOnChange(contentRef);

    const allowedModal = useFilteredModal(
        [MODAL_CONTEXT_USER],
        ['advanced-coin-settings', 'disable-tor'],
    );

    /** A failed chunk cannot be retried until the page reloads, so close the modal. */
    const handleModalError = (error: Error) => {
        dispatch(reportToSentryThunk(error));
        dispatch(closeModal());
    };

    return (
        <>
            <ConnectionGlobalModalManager />
            {allowedModal !== null ? (
                <ModalLoader name={allowedModal.context} onError={handleModalError}>
                    <ReduxModal {...allowedModal} />
                </ModalLoader>
            ) : null}
            <Row width="100%" height="100%" alignItems="stretch">
                {sidebar}
                <Column
                    ref={contentRef}
                    flex="1"
                    minWidth={0}
                    height="100%"
                    overflow="auto"
                    alignItems="center"
                >
                    {isMac && isDesktopApp && (
                        <Box height={TRAFFIC_LIGHT_DEFAULT_OFFSET} width="100%" />
                    )}
                    <Column
                        data-testid="@onboarding-layout/body"
                        gap={20}
                        width="100%"
                        maxWidth={MAX_CONTENT_WIDTH_NUMERIC}
                        alignItems="center"
                        height="100%"
                        padding={{ horizontal: 20, vertical: 32 }}
                    >
                        <SuiteBanners isOnboarding />
                        <Box width="100%" margin={{ vertical: 'auto' }}>
                            {children}
                        </Box>
                    </Column>
                </Column>
                <GuideRouter />
            </Row>
            {isDeviceDisconnected && (
                <AboveTabletOnly>
                    <GuideButton />
                </AboveTabletOnly>
            )}
        </>
    );
};

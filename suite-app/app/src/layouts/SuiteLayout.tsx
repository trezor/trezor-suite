import { type ReactNode, memo, useRef } from 'react';
import { useSelector } from 'react-redux';

import { Modal } from '@trezor/components';
import {
    AboveTabletOnly,
    AddPassphraseWalletFlow,
    AnchorHighlightHandler,
    AppScrollArea,
    Body,
    CoinjoinBars,
    Columns,
    DiscoveryProgress,
    GuideButton,
    GuideRouter,
    LayoutMetadata,
    LayoutPayloadProvider,
    MainContent,
    NorthStarShell,
    PageWrapper,
    PowerMonitorManager,
    ScrollProvider,
    SuiteBanners,
    SwitchDeviceLayer,
    Wrapper,
    selectIsNorthStarEnabled,
    selectIsSidePanelOpen,
} from '@trezor/suite';

import { ModalSwitcher } from '../ModalSwitcher/ModalSwitcher';
import { NorthStarSidebar } from './Sidebar/NorthStarSidebar';

interface SuiteLayoutProps {
    children: ReactNode;
    sidebar: ReactNode;
    hideGuideButton?: boolean;
    /** Onboarding keeps today's frame even while the North Star flag is on. */
    isNorthStarAllowed?: boolean;
    ['data-testid']?: string;
}

/**
 * Memoised because it is the app root of every page: `Preloader` re-renders on a long list of
 * store subscriptions, and without this every one of those re-renders would walk the whole
 * layout — sidebar, banners, page. `children` comes from `Preloader`'s own props, so it stays
 * referentially stable and React can bail out here.
 */
export const SuiteLayout = memo((props: SuiteLayoutProps) => {
    const {
        children,
        sidebar,
        hideGuideButton,
        isNorthStarAllowed = true,
        'data-testid': dataTest,
    } = props;
    const isNorthStarEnabled = useSelector(selectIsNorthStarEnabled);
    const isNorthStarLayout = isNorthStarEnabled && isNorthStarAllowed;
    // The Guide button floats over the bottom right corner, which is where the side panel is.
    const isSidePanelOpen = useSelector(selectIsSidePanelOpen);
    const wrapperRef = useRef<HTMLDivElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);

    return (
        <ScrollProvider scrollRef={scrollRef}>
            <Wrapper ref={wrapperRef} data-testid="@suite-layout">
                <AnchorHighlightHandler elementRef={wrapperRef} />
                <PageWrapper>
                    <Modal.Provider>
                        <LayoutPayloadProvider>
                            <LayoutMetadata />

                            <ModalSwitcher />
                            <SwitchDeviceLayer />
                            <AddPassphraseWalletFlow />

                            <PowerMonitorManager />

                            <DiscoveryProgress />

                            {isNorthStarLayout ? (
                                <NorthStarShell
                                    sidebar={<NorthStarSidebar />}
                                    banners={
                                        <>
                                            <CoinjoinBars />
                                            <SuiteBanners />
                                        </>
                                    }
                                    scrollRef={scrollRef}
                                    data-testid={dataTest ? `${dataTest}/content` : '@app/content'}
                                >
                                    {children}
                                </NorthStarShell>
                            ) : (
                                <Body data-testid="@suite-layout/body">
                                    <Columns>
                                        {sidebar}
                                        <MainContent>
                                            <CoinjoinBars />
                                            <SuiteBanners />
                                            <AppScrollArea
                                                scrollRef={scrollRef}
                                                data-testid={
                                                    dataTest
                                                        ? `${dataTest}/content`
                                                        : '@app/content'
                                                }
                                            >
                                                {children}
                                            </AppScrollArea>
                                        </MainContent>
                                    </Columns>
                                </Body>
                            )}
                            {!hideGuideButton && !(isNorthStarLayout && isSidePanelOpen) && (
                                <AboveTabletOnly>
                                    <GuideButton />
                                </AboveTabletOnly>
                            )}
                        </LayoutPayloadProvider>
                    </Modal.Provider>
                </PageWrapper>

                <GuideRouter />
            </Wrapper>
        </ScrollProvider>
    );
});

SuiteLayout.displayName = 'SuiteLayout';

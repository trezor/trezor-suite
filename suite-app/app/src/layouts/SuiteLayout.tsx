import { type ReactNode, memo, useRef } from 'react';

import { Column, Modal } from '@trezor/components';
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
    PageWrapper,
    PowerMonitorManager,
    ScrollProvider,
    SuiteBanners,
    SwitchDeviceLayer,
    Wrapper,
} from '@trezor/suite';

import { ModalSwitcher } from '../ModalSwitcher/ModalSwitcher';
import { TopBar } from './TopBar/TopBar';
import { useIsTopBarEnabled } from './TopBar/useIsTopBarEnabled';

interface SuiteLayoutProps {
    children: ReactNode;
    sidebar: ReactNode;
    hideGuideButton?: boolean;
    ['data-testid']?: string;
}

/**
 * Memoised because it is the app root of every page: `Preloader` re-renders on a long list of
 * store subscriptions, and without this every one of those re-renders would walk the whole
 * layout — sidebar, banners, page. `children` comes from `Preloader`'s own props, so it stays
 * referentially stable and React can bail out here.
 */
export const SuiteLayout = memo((props: SuiteLayoutProps) => {
    const { children, sidebar, hideGuideButton, 'data-testid': dataTest } = props;
    const wrapperRef = useRef<HTMLDivElement>(null);
    const scrollRef = useRef<HTMLDivElement>(null);
    const isTopBarEnabled = useIsTopBarEnabled();

    const columns = (
        <Columns>
            {sidebar}
            <MainContent>
                <CoinjoinBars />
                <SuiteBanners />
                <AppScrollArea
                    scrollRef={scrollRef}
                    data-testid={dataTest ? `${dataTest}/content` : '@app/content'}
                >
                    {children}
                </AppScrollArea>
            </MainContent>
        </Columns>
    );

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

                            <Body data-testid="@suite-layout/body">
                                {isTopBarEnabled ? (
                                    <>
                                        <TopBar />
                                        {/* The columns claim the full height of their parent, so
                                        they get one that is only as tall as what the bar leaves. */}
                                        <Column flex="1" minHeight={0} alignItems="stretch">
                                            {columns}
                                        </Column>
                                    </>
                                ) : (
                                    columns
                                )}
                            </Body>
                            {!hideGuideButton && (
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

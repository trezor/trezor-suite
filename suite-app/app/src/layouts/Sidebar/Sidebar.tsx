import { type ReactNode, useEffect, useState } from 'react';
import { useSelector } from 'react-redux';

import styled from 'styled-components';

import {
    type AuthenticityChecksRootState,
    selectShouldDisplayDeviceCompromised,
} from '@suite/authenticity-checks';
import { TrafficLightOffset } from '@suite/macos';
import { suiteSettingsActions } from '@suite/settings';
import {
    type DeviceRootState,
    selectDeviceByKey,
    selectIsAnyDeviceSelected,
    selectSelectedDeviceKey,
} from '@suite-common/device';
import { Icon, ResizableBox, Row } from '@trezor/components';
import { useServices } from '@trezor/dependency-injection';
import { TrezorLogoIcon } from '@trezor/icons';
import { TrezorLogo } from '@trezor/product-components';
import { injectDispatch } from '@trezor/redux-utils';
import {
    AccountsMenu,
    DEVICE_SELECTOR_HEIGHT,
    DeviceSelector,
    MIN_CONTENT_WIDTH,
    QuickActions,
    SIDEBAR_AUTO_COLLAPSE_BREAKPOINT,
    SIDEBAR_COLLAPSED_WIDTH,
    SIDEBAR_MAX_WIDTH,
    SIDEBAR_MIN_WIDTH,
    SidebarBanners,
    useResponsiveContext,
} from '@trezor/suite';
import { zIndices } from '@trezor/theme';

import { BottomNavigation } from './BottomNavigation';
import { Navigation } from './Navigation';

const Container = styled.nav`
    display: flex;
    flex-direction: column;
    flex: 0 0 auto;
    height: 100%;
    background: ${({ theme }) => theme.surfaceFillSunken};
    border-right: 1px solid ${({ theme }) => theme.surfaceBorderSunken};
`;

const Wrapper = styled.div`
    display: flex;
    flex-direction: column;
`;

const Content = styled.div`
    height: 100%;
    display: flex;
    flex-direction: column;
`;

const HorizontalSpacer = styled.div`
    display: flex;
    flex-direction: column;
    flex: 1;
    z-index: ${zIndices.expandableNavigationHeader};
    overflow: auto;
    gap: 12px;
`;

type WalletSwitcherProps = {
    isCollapsed: boolean;
    isInteractive: boolean;
};

const WalletSwitcher = ({ isCollapsed, isInteractive }: WalletSwitcherProps) => {
    const isAnyDeviceSelected = useSelector(selectIsAnyDeviceSelected);

    if (isAnyDeviceSelected) {
        return <DeviceSelector isInteractive={isInteractive} />;
    }

    return isCollapsed ? (
        <Row height={DEVICE_SELECTOR_HEIGHT} justifyContent="center">
            <Icon as={TrezorLogoIcon} size={24} pointerEvents="none" />
        </Row>
    ) : (
        <Row height={DEVICE_SELECTOR_HEIGHT} padding={{ horizontal: 20 }}>
            <TrezorLogo width="107px" type="horizontal" />
        </Row>
    );
};

type SidebarProps = {
    children: ReactNode;
    isDeviceSelectorInteractive?: boolean;
};

export const Sidebar = ({ children, isDeviceSelectorInteractive = true }: SidebarProps) => {
    const {
        isSidebarCollapsed,
        setSidebarWidth,
        sidebarWidth,
        contentWidth,
        forcedSidebarWidth,
        setForcedSidebarWidth,
        lastManualSidebarWidth,
        autoCollapsed,
        setAutoCollapsed,
        userResizingSidebar,
        setUserResizingSidebar,
        autoCollapseSuppressed,
        setAutoCollapseSuppressed,
    } = useResponsiveContext();
    const { dispatch } = useServices(injectDispatch);

    const [maxResizableSidebarWidth, setMaxResizableSidebarWidth] =
        useState<number>(SIDEBAR_MAX_WIDTH);

    const handleSidebarWidthChanged = (width: number) => {
        setSidebarWidth(width);
        dispatch(suiteSettingsActions.setSidebarWidth(width));
    };
    const handleSidebarWidthUpdate = (width: number) => {
        if (userResizingSidebar && typeof forcedSidebarWidth === 'number') {
            setForcedSidebarWidth(undefined);
            setAutoCollapsed(false);
            setSidebarWidth(width);

            return;
        }
        if (typeof forcedSidebarWidth !== 'number') setSidebarWidth(width);
    };

    useEffect(() => {
        const onResize = () => setAutoCollapseSuppressed(false);
        window.addEventListener('resize', onResize);

        return () => window.removeEventListener('resize', onResize);
    }, [setAutoCollapseSuppressed]);

    useEffect(() => {
        if (contentWidth == null) return;
        if (userResizingSidebar || autoCollapseSuppressed) return;

        if (!autoCollapsed && contentWidth < SIDEBAR_AUTO_COLLAPSE_BREAKPOINT) {
            setAutoCollapsed(true);
            if (forcedSidebarWidth !== SIDEBAR_MIN_WIDTH) {
                setForcedSidebarWidth(SIDEBAR_MIN_WIDTH);
            }

            return;
        }

        if (autoCollapsed) {
            const delta = Math.max(0, lastManualSidebarWidth - SIDEBAR_MIN_WIDTH);
            const expandThreshold = SIDEBAR_AUTO_COLLAPSE_BREAKPOINT + delta;

            if (contentWidth > expandThreshold) {
                setAutoCollapsed(false);
                if (typeof forcedSidebarWidth === 'number') {
                    setForcedSidebarWidth(undefined);
                }
            }
        }
    }, [
        contentWidth,
        autoCollapsed,
        setAutoCollapsed,
        forcedSidebarWidth,
        setForcedSidebarWidth,
        lastManualSidebarWidth,
        userResizingSidebar,
        autoCollapseSuppressed,
    ]);

    return (
        <Wrapper>
            <ResizableBox
                directions={['right']}
                width={sidebarWidth}
                minWidth={SIDEBAR_MIN_WIDTH}
                maxWidth={maxResizableSidebarWidth}
                zIndex={zIndices.draggableComponent}
                onWidthResizeEnd={handleSidebarWidthChanged}
                onWidthResizeMove={handleSidebarWidthUpdate}
                onResizeStart={direction => {
                    if (direction === 'left' || direction === 'right') {
                        setUserResizingSidebar(true);
                        setAutoCollapseSuppressed(true);
                        // Cap growth so contentWidth can't shrink below MIN_CONTENT_WIDTH.
                        // Captured at gesture start to stay stable despite ResizeObserver debounce lag.
                        const limit =
                            contentWidth != null
                                ? sidebarWidth + contentWidth - MIN_CONTENT_WIDTH
                                : SIDEBAR_MAX_WIDTH;
                        setMaxResizableSidebarWidth(
                            Math.min(SIDEBAR_MAX_WIDTH, Math.max(sidebarWidth, limit)),
                        );
                    }
                }}
                onResizeStop={() => {
                    setUserResizingSidebar(false);
                    setMaxResizableSidebarWidth(SIDEBAR_MAX_WIDTH);
                }}
                disabledWidthInterval={[SIDEBAR_MIN_WIDTH, SIDEBAR_COLLAPSED_WIDTH]}
                flex="1"
                forcedWidth={forcedSidebarWidth}
            >
                <Container>
                    <TrafficLightOffset>
                        <Content>
                            <WalletSwitcher
                                isCollapsed={isSidebarCollapsed}
                                isInteractive={isDeviceSelectorInteractive}
                            />
                            {children}
                        </Content>
                    </TrafficLightOffset>
                </Container>
            </ResizableBox>
        </Wrapper>
    );
};

type DefaultSidebarProps = { showAccounts?: boolean };

export const DefaultSidebar = ({ showAccounts = true }: DefaultSidebarProps) => {
    const { isSidebarCollapsed } = useResponsiveContext();
    const selectedDeviceKey = useSelector(selectSelectedDeviceKey);
    const selectedDevice = useSelector((state: DeviceRootState) =>
        selectDeviceByKey(state, selectedDeviceKey),
    );
    const shouldDisplayDeviceCompromised = useSelector((state: AuthenticityChecksRootState) =>
        selectShouldDisplayDeviceCompromised(state, selectedDevice?.key),
    );

    const showAccountsAndIsDeviceReady =
        !shouldDisplayDeviceCompromised && selectedDevice?.mode === 'normal' && showAccounts;

    return (
        <Sidebar>
            <Navigation deviceKey={selectedDevice?.key} />
            <HorizontalSpacer>
                {showAccountsAndIsDeviceReady && <AccountsMenu deviceKey={selectedDeviceKey} />}
            </HorizontalSpacer>
            {!isSidebarCollapsed && <SidebarBanners deviceKey={selectedDevice?.key} />}
            <BottomNavigation />
            <QuickActions deviceKey={selectedDeviceKey} isSidebarCollapsed={isSidebarCollapsed} />
        </Sidebar>
    );
};

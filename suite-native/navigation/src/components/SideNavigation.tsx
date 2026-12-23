import { type ReactNode, createContext, useContext, useId, useMemo, useState } from 'react';
import { Platform, useWindowDimensions } from 'react-native';
import { useKeyboardState } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Portal, PortalHost } from 'react-native-teleport';

import { type NavigationState } from '@react-navigation/native';

import {
    Box,
    GlassBackground,
    IconButton,
    IconButtonToolbarContext,
    PressableOpacity,
    isLiquidGlassAvailable,
} from '@suite-native/atoms';
import { Icon, type IconName } from '@suite-native/icons';
import { useTranslate } from '@suite-native/intl';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { type RootStackParamList } from '../navigators';
import { canShowSideTabs } from '../routeUtils';
import {
    ACTION_GAP,
    ACTION_STEP,
    MAX_SIDE_ACTIONS,
    SIDE_BUTTON_SIZE,
    TAB_BAR_HEIGHT,
    TAB_BOTTOM_MARGIN,
    TAB_GAP,
    getSideNavigationLayout,
} from '../utils/sideNavigationLayout';

// The tabs belong to AppTabs, while each screen owns its header actions during stack transitions.
const SIDE_TAB_BAR_HOST = 'side-tab-bar';
export const SideActionContext = createContext<string | null>(null);

const SIDE_BAR_WIDTH = SIDE_BUTTON_SIZE + 2 * TAB_GAP;
const SIDE_BAR_MARGIN = 20;
type SideBarEdge = 'left' | 'right';

const SideActionLayoutContext = createContext<
    ReturnType<typeof getSideNavigationLayout> | undefined
>(undefined);
const SideTabsEnabledContext = createContext(false);
const SideNavigationContext = createContext<SideBarEdge | undefined>(undefined);

export const useSideNavigation = () => useContext(SideNavigationContext);

const useSideBarEdge = () => {
    const { left, right } = useSafeAreaInsets();

    // Duo reserves one edge for the status bar and controls. A landscape iPhone
    // with a camera cutout has matching insets on both sides.
    if (
        Platform.OS !== 'ios' ||
        Platform.isPad ||
        Math.abs(right - left) < SIDE_BAR_WIDTH + SIDE_BAR_MARGIN
    ) {
        return undefined;
    }

    return right > left ? 'right' : 'left';
};

export const sideBarStyle = prepareNativeStyle(utils => ({
    position: 'absolute',
    bottom: 0,
    padding: TAB_GAP,
    gap: TAB_GAP,
    borderRadius: utils.borders.radii.round,
    extend: {
        condition: !isLiquidGlassAvailable,
        style: {
            backgroundColor: utils.colors.elementFillElevated,
            ...utils.boxShadows.medium,
        },
    },
}));

const actionHostStyle = prepareNativeStyle<{ edge: SideBarEdge; top: number }>(
    (_, { edge, top }) => ({
        position: 'absolute',
        [edge]: SIDE_BAR_MARGIN + TAB_GAP,
        top,
        width: SIDE_BUTTON_SIZE,
        height: MAX_SIDE_ACTIONS * ACTION_STEP - ACTION_GAP,
        pointerEvents: 'box-none',
    }),
);

type SideNavigationButtonProps = {
    iconName: IconName;
    title: string;
    onPress: () => void;
    testID?: string;
    isSelected?: boolean;
    isSecondary?: boolean;
};

const buttonStyle = prepareNativeStyle<
    Pick<SideNavigationButtonProps, 'isSelected' | 'isSecondary'>
>((utils, { isSelected, isSecondary }) => ({
    width: SIDE_BUTTON_SIZE,
    height: SIDE_BUTTON_SIZE,
    borderRadius: utils.borders.radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: isSecondary ? ACTION_STEP : 0,
    backgroundColor: isSelected ? utils.colors.elementFillBrandSofter : 'transparent',
    extend: [
        {
            condition: isSelected === undefined && !isLiquidGlassAvailable,
            style: {
                backgroundColor: utils.colors.elementFillElevated,
                ...utils.boxShadows.medium,
            },
        },
    ],
}));

export const SideNavigationButton = ({
    iconName,
    title,
    onPress,
    testID,
    isSelected,
    isSecondary,
}: SideNavigationButtonProps) => {
    const { applyStyle } = useNativeStyles();
    const isAction = isSelected === undefined;
    const actionIconSize = iconName === 'caretLeft' ? 28 : 26;
    const tabColor = isSelected ? 'contentBrand' : 'contentSecondary';

    return (
        <PressableOpacity
            accessibilityRole={isAction ? 'button' : 'tab'}
            accessibilityLabel={title}
            accessibilityState={{ selected: isSelected }}
            onPress={onPress}
            style={applyStyle(buttonStyle, { isSelected, isSecondary })}
            testID={testID}
        >
            {isAction && <GlassBackground shape="capsule" />}
            <Icon
                name={iconName}
                size={isAction ? actionIconSize : 'large'}
                color={isAction ? 'contentPrimary' : tabColor}
            />
        </PressableOpacity>
    );
};

const actionLabels = {
    caretLeft: 'generic.buttons.goBack',
    x: 'generic.buttons.close',
    magnifyingGlass: 'generic.buttons.search',
} as const;

type HeaderIconButtonProps = {
    iconName: keyof typeof actionLabels;
    onPress: () => void;
    testID?: string;
    isSecondary?: boolean;
};

export const HeaderIconButton = ({
    iconName,
    onPress,
    testID,
    isSecondary,
}: HeaderIconButtonProps) => {
    const host = useContext(SideActionContext);
    const isInSideGroup = useContext(IconButtonToolbarContext) === 'side';
    const { translate } = useTranslate();
    const label = translate(actionLabels[iconName]);

    if (isInSideGroup) {
        return (
            <SideNavigationButton
                iconName={iconName}
                title={label}
                onPress={onPress}
                testID={testID}
            />
        );
    }

    if (host) {
        return (
            <Portal hostName={host}>
                <SideNavigationButton
                    iconName={iconName}
                    title={label}
                    onPress={onPress}
                    testID={testID}
                    isSecondary={isSecondary}
                />
            </Portal>
        );
    }

    return (
        <IconButtonToolbarContext.Provider value="header">
            <IconButton
                iconName={iconName}
                intent="neutral"
                priority="secondary"
                size="medium"
                testID={testID}
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel={label}
            />
        </IconButtonToolbarContext.Provider>
    );
};

const actionGroupStyle = prepareNativeStyle<{ offset: number }>((_, { offset }) => ({
    width: SIDE_BUTTON_SIZE,
    alignItems: 'center',
    gap: ACTION_GAP,
    marginTop: offset * ACTION_STEP,
}));

const inlineToolsStyle = prepareNativeStyle(utils => ({
    flexDirection: 'row',
    gap: utils.spacings.sp8,
}));

// Keep the filter sheet mounted when a banner moves the tools back into the header.
export const SideActionGroup = ({
    children,
    offset = 1,
    isInlineWhenTight = false,
}: {
    children: ReactNode;
    offset?: 0 | 1 | 2;
    isInlineWhenTight?: boolean;
}) => {
    const host = useContext(SideActionContext);
    const layout = useContext(SideActionLayoutContext);
    const { applyStyle } = useNativeStyles();

    if (!layout)
        return (
            <IconButtonToolbarContext.Provider value="header">
                {children}
            </IconButtonToolbarContext.Provider>
        );

    const target = host && (!isInlineWhenTight || layout.hasRoomForTools) ? host : undefined;

    return (
        <Portal hostName={target}>
            <Box
                style={
                    target ? applyStyle(actionGroupStyle, { offset }) : applyStyle(inlineToolsStyle)
                }
            >
                <IconButtonToolbarContext.Provider value={target ? 'side' : 'header'}>
                    {children}
                </IconButtonToolbarContext.Provider>
            </Box>
        </Portal>
    );
};

export const SideActionProvider = ({ children }: { children: ReactNode }) => {
    const edge = useSideNavigation();
    const name = useId();

    return (
        <SideActionContext.Provider value={edge ? name : null}>
            {children}
        </SideActionContext.Provider>
    );
};

export const SideActionHost = () => {
    const { applyStyle } = useNativeStyles();
    const edge = useSideNavigation();
    const name = useContext(SideActionContext);
    const layout = useContext(SideActionLayoutContext);

    if (!name || !edge || !layout) return null;

    return (
        <PortalHost
            name={name}
            style={applyStyle(actionHostStyle, { edge, top: layout.actionTop })}
        />
    );
};

// Anchor the host itself so the bar follows the display edge while AppTabs is behind a detail.
const tabHostStyle = prepareNativeStyle<{ edge: SideBarEdge }>((_, { edge }) => ({
    position: 'absolute',
    [edge]: SIDE_BAR_MARGIN,
    bottom: TAB_BOTTOM_MARGIN,
    width: SIDE_BAR_WIDTH,
    height: TAB_BAR_HEIGHT,
    pointerEvents: 'box-none',
}));

const SideTabBarHost = ({ edge }: { edge: SideBarEdge }) => {
    const { applyStyle } = useNativeStyles();

    return <PortalHost name={SIDE_TAB_BAR_HOST} style={applyStyle(tabHostStyle, { edge })} />;
};

export const SideTabBarPortal = ({ children }: { children: ReactNode }) => {
    const isKeyboardVisible = useKeyboardState(state => state.isVisible);
    const isEnabled = useContext(SideTabsEnabledContext);

    // An unmounted or hidden host puts its portal children back at the source.
    if (!isEnabled || isKeyboardVisible) return null;

    return <Portal hostName={SIDE_TAB_BAR_HOST}>{children}</Portal>;
};

type SideNavigationLayoutProps = {
    children: ReactNode;
    state: NavigationState<RootStackParamList>;
};

export const SideNavigationLayout = ({ children, state }: SideNavigationLayoutProps) => {
    const edge = useSideBarEdge();
    const { width, height } = useWindowDimensions();
    const isLandscape = width > height;
    // Global banners can reduce the navigator height without resizing the window.
    const [availableHeight, setAvailableHeight] = useState(0);
    const layout = useMemo(
        () => (edge ? getSideNavigationLayout(isLandscape, availableHeight) : undefined),
        [edge, isLandscape, availableHeight],
    );
    const activeEdge = layout?.hasRoom ? edge : undefined;

    return (
        <Box flex={1} onLayout={event => setAvailableHeight(event.nativeEvent.layout.height)}>
            <SideNavigationContext.Provider value={activeEdge}>
                <SideTabsEnabledContext.Provider
                    value={!!activeEdge && canShowSideTabs(state.routes)}
                >
                    <SideActionLayoutContext.Provider value={layout}>
                        {children}
                    </SideActionLayoutContext.Provider>
                </SideTabsEnabledContext.Provider>
                {activeEdge && <SideTabBarHost edge={activeEdge} />}
            </SideNavigationContext.Provider>
        </Box>
    );
};

import { type ReactNode, useContext } from 'react';
import { type EdgeInsets, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Box } from '@suite-native/atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { type CloseActionType } from '../navigators';
import { GoBackIcon } from './GoBackIcon';
import { ScreenHeaderContent, type ScreenHeaderContentProps } from './ScreenHeaderContent';
import { SideActionGroup } from './SideBar/SideActionGroup';
import { SideActionHostNameContext } from './SideBar/sideBarContexts';
import { getHeaderLayout } from '../utils/headerLayout';

export type ScreenHeaderProps = ScreenHeaderContentProps &
    (
        | {
              leftIcon?: ReactNode;
              closeActionType?: never;
          }
        | {
              leftIcon?: never;
              closeActionType?: CloseActionType;
          }
    ) & {
        closeAction?: () => void;
        closeActionTestID?: string;
        rightIcon?: ReactNode;
        isRightIconInline?: boolean;
    };

// DynamicScreenHeader owns isCollapsible. Its callers only choose isCompactOnly.
type InternalScreenHeaderProps = ScreenHeaderProps & {
    isCollapsible?: boolean;
};

const ICON_SIZE = 40; // i.e. medium IconButton size

const headerStyle = prepareNativeStyle<{ insets: EdgeInsets; hasReservedIconSpace: boolean }>(
    (utils, { insets, hasReservedIconSpace }) => ({
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        // With `space-between` this only engages once the row is full, i.e. exactly when wide
        // content would otherwise butt against the side icons on a narrow screen.
        gap: hasReservedIconSpace ? utils.spacings.sp12 : 0,
        paddingTop: utils.spacings.sp8,
        paddingLeft: insets.left + utils.spacings.sp16,
        paddingRight: insets.right + utils.spacings.sp16,
        paddingBottom: utils.spacings.sp16,
        backgroundColor: utils.colors.surfaceFillPage,
        minHeight: ICON_SIZE,
    }),
);

const emptyHeaderStyle = prepareNativeStyle(() => ({
    minHeight: 0,
    paddingTop: 0,
    paddingBottom: 0,
}));

// Keep the scroll viewport fixed when the compact title appears over the list.
const floatingHeaderStyle = prepareNativeStyle(utils => ({
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
    borderBottomWidth: utils.borders.widths.small,
    borderBottomColor: utils.colors.borderNeutral,
}));

const iconWrapperStyle = prepareNativeStyle(() => ({
    minWidth: ICON_SIZE,
}));

export const ScreenHeader = ({
    customContent,
    rightIcon,
    leftIcon,
    title,
    closeActionType,
    closeAction,
    closeActionTestID = '@screen/sub-header/go-back-button',
    isRightIconInline = false,
    isCollapsible = false,
}: InternalScreenHeaderProps) => {
    const { applyStyle } = useNativeStyles();
    const insets = useSafeAreaInsets();
    const sideActionHostName = useContext(SideActionHostNameContext);
    const hasBackButton = leftIcon === undefined;
    const { isRightIconGrouped, isCollapsed, isFloating, hasReservedIconSpace } = getHeaderLayout({
        hasSideActionHost: !!sideActionHostName,
        hasLeftIcon: !!leftIcon,
        hasRightIcon: !!rightIcon,
        isRightIconInline,
        hasContent: !!title || !!customContent,
        isCollapsible,
    });

    const iconStyle = hasReservedIconSpace ? applyStyle(iconWrapperStyle) : undefined;

    return (
        <Box
            style={[
                applyStyle(headerStyle, { insets, hasReservedIconSpace }),
                isCollapsed ? applyStyle(emptyHeaderStyle) : undefined,
                isFloating && !isCollapsed ? applyStyle(floatingHeaderStyle) : undefined,
            ]}
        >
            <Box style={iconStyle} testID="@screen/sub-header/icon-left">
                {leftIcon !== undefined ? (
                    leftIcon
                ) : (
                    <GoBackIcon
                        closeActionType={closeActionType}
                        closeAction={closeAction}
                        testID={closeActionTestID}
                    />
                )}
            </Box>
            <ScreenHeaderContent title={title} customContent={customContent} />
            <Box style={iconStyle} testID="@screen/sub-header/icon-right">
                {isRightIconGrouped ? (
                    <SideActionGroup slot={hasBackButton ? 1 : 0}>{rightIcon}</SideActionGroup>
                ) : (
                    rightIcon
                )}
            </Box>
        </Box>
    );
};

import { type ReactNode, useContext } from 'react';
import { type EdgeInsets, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Box, IconButtonToolbarContext } from '@suite-native/atoms';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { type CloseActionType } from '../navigators';
import { GoBackIcon } from './GoBackIcon';
import { ScreenHeaderContent, type ScreenHeaderContentProps } from './ScreenHeaderContent';
import { SideActionContext, SideActionGroup } from './SideNavigation';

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
        rightIcon?: ReactNode;
        keepRightIconInline?: boolean;
    };

const ICON_SIZE = 40; // i.e. medium IconButton size

const headerStyle = prepareNativeStyle<{ insets: EdgeInsets }>((utils, { insets }) => ({
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    // With `space-between` this only engages once the row is full, i.e. exactly when wide
    // content would otherwise butt against the side icons on a narrow screen.
    gap: utils.spacings.sp12,
    paddingTop: utils.spacings.sp8,
    paddingLeft: insets.left + utils.spacings.sp16,
    paddingRight: insets.right + utils.spacings.sp16,
    paddingBottom: utils.spacings.sp16,
    backgroundColor: utils.colors.surfaceFillPage,
    minHeight: ICON_SIZE,
}));

const emptyHeaderStyle = prepareNativeStyle(() => ({
    minHeight: 0,
    paddingTop: 0,
    paddingBottom: 0,
}));

// Keep the scroll viewport fixed when the compact title appears over the list.
const floatingHeaderStyle = prepareNativeStyle(() => ({
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 1,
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
    keepRightIconInline = false,
    isCollapsible = false,
}: ScreenHeaderProps & { isCollapsible?: boolean }) => {
    const { applyStyle } = useNativeStyles();
    const insets = useSafeAreaInsets();
    const sideActionHost = useContext(SideActionContext);
    const hasBackButton = leftIcon === undefined;
    const hasOnlySideActions = sideActionHost && !leftIcon && !keepRightIconInline;
    const moveRightIcon = sideActionHost && rightIcon && !keepRightIconInline;

    return (
        <Box
            style={[
                applyStyle(headerStyle, { insets }),
                hasOnlySideActions && !title && !customContent
                    ? applyStyle(emptyHeaderStyle)
                    : undefined,
                hasOnlySideActions && isCollapsible ? applyStyle(floatingHeaderStyle) : undefined,
            ]}
        >
            <Box style={applyStyle(iconWrapperStyle)} testID="@screen/sub-header/icon-left">
                {leftIcon !== undefined ? (
                    leftIcon
                ) : (
                    <GoBackIcon
                        closeActionType={closeActionType}
                        closeAction={closeAction}
                        testID="@screen/sub-header/go-back-button"
                    />
                )}
            </Box>
            <ScreenHeaderContent title={title} customContent={customContent} />
            <Box style={applyStyle(iconWrapperStyle)} testID="@screen/sub-header/icon-right">
                {moveRightIcon ? (
                    <SideActionGroup offset={hasBackButton ? 1 : 0}>{rightIcon}</SideActionGroup>
                ) : (
                    <IconButtonToolbarContext.Provider value="header">
                        {rightIcon}
                    </IconButtonToolbarContext.Provider>
                )}
            </Box>
        </Box>
    );
};

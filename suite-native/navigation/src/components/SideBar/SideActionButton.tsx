import {
    GlassBackground,
    Loader,
    PressableOpacity,
    type ToolbarIconButtonProps,
    isLiquidGlassAvailable,
} from '@suite-native/atoms';
import { Icon } from '@suite-native/icons';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { SIDE_BUTTON_SIZE } from '../../utils/sideBarLayout';

const actionButtonStyle = prepareNativeStyle(utils => ({
    width: SIDE_BUTTON_SIZE,
    height: SIDE_BUTTON_SIZE,
    borderRadius: utils.borders.radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    extend: {
        condition: !isLiquidGlassAvailable,
        style: {
            backgroundColor: utils.colors.elementFillElevated,
            ...utils.boxShadows.medium,
        },
    },
}));

export const SideActionButton = ({
    iconName,
    accessibilityLabel,
    intent,
    isLoading,
    isDisabled,
    onPress,
    testID,
}: ToolbarIconButtonProps) => {
    const { applyStyle } = useNativeStyles();
    const hasDisabledState = isDisabled || isLoading;
    const color = intent === 'critical' ? 'contentCritical' : 'contentPrimary';

    return (
        <PressableOpacity
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={{ disabled: hasDisabledState }}
            disabled={hasDisabledState}
            onPress={onPress}
            style={applyStyle(actionButtonStyle)}
            testID={testID}
        >
            <GlassBackground isTinted />
            {isLoading ? (
                <Loader color="contentSecondary" />
            ) : (
                <Icon
                    name={iconName}
                    size="large"
                    color={hasDisabledState ? 'contentDisabled' : color}
                />
            )}
        </PressableOpacity>
    );
};

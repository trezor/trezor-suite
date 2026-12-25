import { PressableOpacity, isLiquidGlassAvailable } from '@suite-native/atoms';
import { Icon, type IconName } from '@suite-native/icons';
import { prepareNativeStyle, useNativeStyles } from '@trezor/styles-native';

import { SIDE_BUTTON_SIZE } from '../../utils/sideBarLayout';

type SideTabButtonProps = {
    iconName: IconName;
    accessibilityLabel: string;
    isSelected: boolean;
    onPress: () => void;
    testID: string;
};

const tabButtonStyle = prepareNativeStyle<{ isSelected: boolean }>((utils, { isSelected }) => ({
    width: SIDE_BUTTON_SIZE,
    height: SIDE_BUTTON_SIZE,
    borderRadius: utils.borders.radii.round,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: isSelected ? utils.colors.elementFillBrandSofter : 'transparent',
}));

export const SideTabButton = ({
    iconName,
    accessibilityLabel,
    isSelected,
    onPress,
    testID,
}: SideTabButtonProps) => {
    const { applyStyle } = useNativeStyles();
    // The disabled color is too faint over the glass of the side tab bar.
    const inactiveColor = isLiquidGlassAvailable ? 'contentSecondary' : 'contentDisabled';

    return (
        <PressableOpacity
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel}
            accessibilityState={isSelected ? { selected: true } : {}}
            onPress={onPress}
            style={applyStyle(tabButtonStyle, { isSelected })}
            testID={testID}
        >
            <Icon
                name={iconName}
                size="large"
                color={isSelected ? 'contentBrand' : inactiveColor}
            />
        </PressableOpacity>
    );
};

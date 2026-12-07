import { type ComponentType, createContext, useContext } from 'react';

import { IconButton, type IconButtonProps } from './IconButton';

export type ToolbarIconButtonProps = Pick<
    IconButtonProps,
    'iconName' | 'isLoading' | 'isDisabled' | 'testID' | 'priority'
> & {
    accessibilityLabel: string;
    intent?: 'neutral' | 'critical';
    onPress: () => void;
};

export const ToolbarIconButtonContext = createContext<
    ComponentType<ToolbarIconButtonProps> | undefined
>(undefined);

export const ToolbarIconButton = (props: ToolbarIconButtonProps) => {
    const CustomButton = useContext(ToolbarIconButtonContext);

    if (CustomButton) return <CustomButton {...props} />;

    return (
        <IconButton
            accessibilityRole="button"
            intent="neutral"
            priority="secondary"
            size="medium"
            {...props}
        />
    );
};

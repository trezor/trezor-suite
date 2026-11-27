import { type HTMLProps } from 'react';

import { type Color } from '@trezor/theme';

import {
    type FrameProps,
    type FramePropsKeys,
    pickAndPrepareFrameProps,
} from '../../utils/frameProps';
import { Box } from '../Box/Box';

export const allowedGhostContainerFrameProps = [
    'flex',
    'margin',
    'padding',
    'width',
    'height',
    'minWidth',
    'minHeight',
    'maxWidth',
    'maxHeight',
    'overflow',
    'position',
    'display',
    'zIndex',
    'cursor',
    'borderRadius',
] as const satisfies FramePropsKeys[];
type AllowedGhostContainerFrameProps = Pick<
    FrameProps,
    (typeof allowedGhostContainerFrameProps)[number]
>;

type GhostContainerProps = AllowedGhostContainerFrameProps &
    Pick<HTMLProps<HTMLElement>, 'onClick' | 'tabIndex'> & {
        children: React.ReactNode;
        isDisabled?: boolean;
        isActive?: boolean;
        backgroundColorOnHover?: Color;
        backgroundColorOnPress?: Color;
        as?: React.ElementType;
        'data-testid'?: string;
        'data-component'?: string;
    };

export const GhostContainer = ({
    isDisabled,
    isActive,
    backgroundColorOnHover = 'elementFillGhostHovered',
    backgroundColorOnPress = 'elementFillGhostPressed',
    onClick,
    children,
    'data-testid': dataTestId,
    'data-component': dataComponent = 'GhostContainer',
    tabIndex,
    as = 'button',
    borderRadius = 10,
    cursor,
    ...rest
}: GhostContainerProps) => {
    const frameProps = pickAndPrepareFrameProps(rest, allowedGhostContainerFrameProps, false);

    return (
        <Box
            onClick={isDisabled ? undefined : onClick}
            backgroundColor={isActive ? 'elementFillElevated' : 'transparent'}
            backgroundColorOnHover={isActive || isDisabled ? undefined : backgroundColorOnHover}
            backgroundColorOnPress={isActive || isDisabled ? undefined : backgroundColorOnPress}
            as={as}
            type={as === 'button' ? 'button' : undefined}
            disabled={as === 'button' ? isDisabled : undefined}
            data-testid={dataTestId}
            data-component={dataComponent}
            tabIndex={tabIndex}
            {...frameProps}
            borderRadius={borderRadius}
            cursor={cursor ?? (isDisabled ? 'default' : 'pointer')}
        >
            {children}
        </Box>
    );
};

export type { GhostContainerProps };

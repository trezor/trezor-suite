import styled, { css } from 'styled-components';

import { type Color } from '@trezor/theme';

import {
    type FrameProps,
    type FramePropsKeys,
    pickAndPrepareFrameProps,
    withFrameProps,
} from '../../utils/frameProps';
import { type TransientProps } from '../../utils/transientProps';

export const allowedDividerFrameProps = [
    'margin',
    'width',
    'overflow',
    'height',
] as const satisfies FramePropsKeys[];
type AllowedFrameProps = Pick<FrameProps, (typeof allowedDividerFrameProps)[number]>;
type DividerOrientation = 'horizontal' | 'vertical';

export type DividerProps = AllowedFrameProps & {
    orientation?: DividerOrientation;
    strokeWidth?: number;
    color?: Color;
};

const Line = styled.div<
    {
        $strokeWidth: DividerProps['strokeWidth'];
        $color: DividerProps['color'];
        $orientation: DividerOrientation;
    } & TransientProps<AllowedFrameProps>
>`
    ${({ $orientation, $strokeWidth }) =>
        $orientation === 'vertical'
            ? css`
                  height: 100%;
                  width: ${$strokeWidth}px;
                  min-width: ${$strokeWidth}px;
              `
            : css`
                  width: 100%;
                  height: ${$strokeWidth}px;
                  min-height: ${$strokeWidth}px;
              `}

    background: ${({ theme, $color }) => theme[$color ?? 'borderNeutral']};

    ${withFrameProps}
`;

export const Divider = ({
    strokeWidth = 1,
    color,
    orientation = 'horizontal',
    ...rest
}: DividerProps) => {
    const frameProps: AllowedFrameProps = {
        ...rest,
        margin: rest.margin ?? { top: 16, bottom: 16 },
    };

    const framePropsTransient = pickAndPrepareFrameProps(frameProps, allowedDividerFrameProps);

    return (
        <Line
            data-component="Divider"
            $color={color}
            $strokeWidth={strokeWidth}
            $orientation={orientation}
            {...framePropsTransient}
        />
    );
};

import { type HTMLProps } from 'react';

import styled, { css } from 'styled-components';

import { type BorderWidth, type BoxShadow, type Color } from '@trezor/theme';

import {
    type FrameProps,
    type FramePropsKeys,
    pickAndPrepareFrameProps,
    withFrameProps,
} from '../../utils/frameProps';
import { type TransientProps } from '../../utils/transientProps';
import { commonFocusStyles } from '../../utils/utils';

const getValueWithUnit = (value: string | number) =>
    typeof value === 'number' ? `${value}px` : value;

export const allowedBoxFrameProps = [
    'margin',
    'padding',
    'width',
    'overflow',
    'borderRadius',
    'minWidth',
    'maxWidth',
    'height',
    'minHeight',
    'maxHeight',
    'flex',
    'position',
    'cursor',
    'zIndex',
    'aspectRatio',
    'opacity',
    'userSelect',
    'pointerEvents',
    'display',
    'transition',
    'transform',
    'transformOrigin',
] as const satisfies FramePropsKeys[];
type AllowedFrameProps = Pick<FrameProps, (typeof allowedBoxFrameProps)[number]>;

const Container = styled.div<
    TransientProps<AllowedFrameProps> & {
        $borderWidth?: BorderWidth;
        $borderOffset?: number;
        $backgroundColor?: Color;
        $backgroundColorOnHover?: Color;
        $backgroundColorOnPress?: Color;
        $borderColor?: Color;
        $shadow?: BoxShadow;
    }
>`
    background: unset;
    box-shadow: unset;
    outline: ${({ $borderColor, theme }) => theme[$borderColor ?? 'borderNeutral']} solid 0;
    border: 0;
    transition:
        background 0.2s ease-in-out,
        outline 0.2s ease-in-out,
        outline-offset 0.2s ease-in-out,
        box-shadow 0.2s ease-in-out;

    ${({ $borderWidth }) =>
        $borderWidth &&
        css`
            outline-width: ${getValueWithUnit($borderWidth)};
        `}

    ${({ $borderOffset }) =>
        $borderOffset !== undefined &&
        css`
            outline-offset: ${getValueWithUnit($borderOffset)};
        `}

    ${({ $backgroundColor, theme }) =>
        $backgroundColor &&
        css`
            background: ${theme[$backgroundColor]};
        `}

    ${({ $backgroundColorOnHover, theme }) =>
        $backgroundColorOnHover &&
        css`
            &:hover {
                background: ${theme[$backgroundColorOnHover]};
            }
        `}

    ${({ $backgroundColorOnPress, theme }) =>
        $backgroundColorOnPress &&
        css`
            &:active:not(:disabled) {
                background: ${theme[$backgroundColorOnPress]};
            }
        `}

    ${({ $shadow }) =>
        $shadow &&
        css`
            box-shadow: ${({ theme }) => theme[$shadow]};
        `}

    &:focus-visible {
        ${commonFocusStyles}
    }

    ${withFrameProps};
`;

export type BoxProps = Pick<
    HTMLProps<HTMLElement>,
    | 'id'
    | 'onClick'
    | 'onMouseEnter'
    | 'onMouseLeave'
    | 'tabIndex'
    | 'type'
    | 'disabled'
    | 'aria-label'
    | 'aria-current'
> &
    AllowedFrameProps & {
        children?: React.ReactNode;
        borderWidth?: BorderWidth;
        borderOffset?: number;
        backgroundColor?: Color;
        backgroundColorOnHover?: Color;
        backgroundColorOnPress?: Color;
        borderColor?: Color;
        shadow?: BoxShadow;
        'data-testid'?: string;
        'data-component'?: string;
        'aria-hidden'?: boolean;
        as?: React.ElementType;
        ref?: React.RefObject<HTMLElement | null>;
    };

export const Box = ({
    children,
    id,
    borderWidth,
    borderOffset,
    backgroundColor,
    backgroundColorOnHover,
    backgroundColorOnPress,
    borderColor,
    shadow,
    'data-testid': dataTestId,
    'data-component': dataComponent = 'Box',
    'aria-hidden': ariaHidden,
    'aria-label': ariaLabel,
    'aria-current': ariaCurrent,
    as = 'div',
    onClick,
    onMouseEnter,
    onMouseLeave,
    tabIndex,
    ref,
    type,
    disabled,
    ...rest
}: BoxProps) => {
    const frameProps = pickAndPrepareFrameProps(rest, allowedBoxFrameProps);

    return (
        <Container
            as={as}
            id={id}
            data-testid={dataTestId}
            data-component={dataComponent}
            aria-hidden={ariaHidden}
            aria-label={ariaLabel}
            aria-current={ariaCurrent}
            $borderWidth={borderWidth}
            $borderOffset={borderOffset}
            $backgroundColor={backgroundColor}
            $backgroundColorOnHover={backgroundColorOnHover}
            $backgroundColorOnPress={backgroundColorOnPress}
            $borderColor={borderColor}
            onClick={onClick}
            onMouseEnter={onMouseEnter}
            onMouseLeave={onMouseLeave}
            $shadow={shadow}
            tabIndex={tabIndex}
            ref={ref}
            type={type}
            disabled={disabled}
            {...frameProps}
        >
            {children}
        </Container>
    );
};
